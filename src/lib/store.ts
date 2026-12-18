import { getShopReport } from './genrank/client';
import type { ShopReport } from './genrank/types';

export interface SharedReportRecord {
  id: string;
  entityId: string;
  entitySlug: string;
  categoryKey: string;
  report: ShopReport;
  createdAt: string;
}

/**
 * Persistence adapter interface for shared reports.
 * Automatically uses Supabase PostgREST when SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY
 * are set, and falls back to the in-memory store otherwise.
 */
export interface ShareStoreAdapter {
  save(input: {
    entityId: string;
    entitySlug: string;
    categoryKey: string;
    report: ShopReport;
  }): Promise<SharedReportRecord>;
  getById(id: string): Promise<SharedReportRecord | null>;
}

const globalStore = globalThis as typeof globalThis & {
  __myshopShareMap?: Map<string, SharedReportRecord>;
};

function getMemoryMap(): Map<string, SharedReportRecord> {
  if (!globalStore.__myshopShareMap) {
    globalStore.__myshopShareMap = new Map();
  }
  return globalStore.__myshopShareMap;
}

export function buildDeterministicShareId(
  entitySlug: string,
  categoryKey: string,
  isDefaultCategory: boolean
): string {
  const safeSlug = encodeURIComponent(entitySlug);
  if (isDefaultCategory || !categoryKey) {
    return safeSlug;
  }
  return `${safeSlug}--${encodeURIComponent(categoryKey)}`;
}

function getSupabaseConfig(): { url: string; serviceRoleKey: string } | null {
  const url = process.env.SUPABASE_URL?.trim();
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  if (!url || !serviceRoleKey) {
    return null;
  }
  return {
    url: url.replace(/\/+$/, ''),
    serviceRoleKey,
  };
}

interface SupabaseSharedReportRow {
  id: string;
  entity_id: string;
  category_key: string;
  week_start: string;
  payload: ShopReport;
  created_at: string;
}

class InMemoryShareStore implements ShareStoreAdapter {
  async save(input: {
    entityId: string;
    entitySlug: string;
    categoryKey: string;
    report: ShopReport;
  }): Promise<SharedReportRecord> {
    const isDefaultCategory =
      input.report.entity.categories[0]?.key === input.categoryKey;
    const id = buildDeterministicShareId(
      input.entitySlug,
      input.categoryKey,
      isDefaultCategory
    );

    const record: SharedReportRecord = {
      id,
      entityId: input.entityId,
      entitySlug: input.entitySlug,
      categoryKey: input.categoryKey,
      report: input.report,
      createdAt: new Date().toISOString(),
    };

    getMemoryMap().set(id, record);
    return record;
  }

  async getById(id: string): Promise<SharedReportRecord | null> {
    return getMemoryMap().get(id) ?? null;
  }
}

class SupabaseShareStore implements ShareStoreAdapter {
  constructor(
    private readonly url: string,
    private readonly serviceRoleKey: string
  ) {}

  private getHeaders(extra?: Record<string, string>): Record<string, string> {
    return {
      apikey: this.serviceRoleKey,
      Authorization: `Bearer ${this.serviceRoleKey}`,
      'Content-Type': 'application/json',
      ...extra,
    };
  }

  async save(input: {
    entityId: string;
    entitySlug: string;
    categoryKey: string;
    report: ShopReport;
  }): Promise<SharedReportRecord> {
    const isDefaultCategory =
      input.report.entity.categories[0]?.key === input.categoryKey;
    const id = buildDeterministicShareId(
      input.entitySlug,
      input.categoryKey,
      isDefaultCategory
    );

    const res = await fetch(
      `${this.url}/rest/v1/shared_reports?on_conflict=id`,
      {
        method: 'POST',
        headers: this.getHeaders({
          Prefer: 'resolution=merge-duplicates,return=representation',
        }),
        body: JSON.stringify({
          id,
          entity_id: input.entityId,
          category_key: input.categoryKey,
          week_start: input.report.meta.toWeek,
          payload: input.report,
        }),
        cache: 'no-store',
      }
    );

    if (!res.ok) {
      throw new Error(`Supabase shared_reports upsert failed (${res.status})`);
    }

    const rows = (await res.json()) as SupabaseSharedReportRow[];
    const saved = rows[0];
    return {
      id: saved?.id ?? id,
      entityId: saved?.entity_id ?? input.entityId,
      entitySlug: saved?.payload?.entity?.slug ?? input.entitySlug,
      categoryKey: saved?.category_key ?? input.categoryKey,
      report: saved?.payload ?? input.report,
      createdAt: saved?.created_at ?? new Date().toISOString(),
    };
  }

  async getById(id: string): Promise<SharedReportRecord | null> {
    const endpoint = `${this.url}/rest/v1/shared_reports?id=eq.${encodeURIComponent(
      id
    )}&select=id,entity_id,category_key,week_start,payload,created_at&limit=1`;

    const res = await fetch(endpoint, {
      method: 'GET',
      headers: this.getHeaders(),
      cache: 'no-store',
    });

    if (!res.ok) {
      return null;
    }

    const rows = (await res.json()) as SupabaseSharedReportRow[];
    const row = rows[0];
    if (!row) return null;

    return {
      id: row.id,
      entityId: row.entity_id,
      entitySlug: row.payload.entity.slug,
      categoryKey: row.category_key,
      report: row.payload,
      createdAt: row.created_at,
    };
  }
}

const memoryStore = new InMemoryShareStore();

export const shareStore: ShareStoreAdapter = {
  async save(input) {
    const cfg = getSupabaseConfig();
    if (cfg) {
      return new SupabaseShareStore(cfg.url, cfg.serviceRoleKey).save(input);
    }
    return memoryStore.save(input);
  },
  async getById(id) {
    const cfg = getSupabaseConfig();
    if (cfg) {
      return new SupabaseShareStore(cfg.url, cfg.serviceRoleKey).getById(id);
    }
    return memoryStore.getById(id);
  },
};

/**
 * Resolves a shared report by ID from the ShareStoreAdapter,
 * falling back to deterministic slug resolution (`{slug}` or `{slug}--{categoryKey}`)
 * so links remain valid across restarts or direct URL visits in Stage 1.
 */
export async function resolveSharedReport(
  rawId: string
): Promise<SharedReportRecord | null> {
  const decodedId = decodeURIComponent(rawId);
  const existing =
    (await shareStore.getById(rawId)) ?? (await shareStore.getById(decodedId));
  if (existing) {
    return existing;
  }

  const [entityKey, categoryKey] = decodedId.split('--');
  if (!entityKey) return null;

  try {
    const report = await getShopReport({
      entityId: entityKey,
      categoryKey: categoryKey ?? null,
    });
    return {
      id: decodedId,
      entityId: report.entity.id,
      entitySlug: report.entity.slug,
      categoryKey: report.entity.activeCategory.key,
      report,
      createdAt: report.meta.generatedAt,
    };
  } catch {
    return null;
  }
}
