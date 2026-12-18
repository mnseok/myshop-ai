import { neon } from '@neondatabase/serverless';
import { getShopReport } from './genrank/client';
import {
  needsReportHydration,
  normalizeLegacyReport,
} from './genrank/normalize-report';
import type { ShopReport } from './genrank/types';

export interface SharedReportRecord {
  id: string;
  entityId: string;
  entitySlug: string;
  categoryKey: string;
  report: ShopReport;
  createdAt: string;
}

export interface SaveSharedReportInput {
  entityId: string;
  entitySlug: string;
  categoryKey: string;
  report: ShopReport;
}

/**
 * Persistence adapter interface for shared reports.
 * Priority 1: Neon Postgres when DATABASE_URL is set.
 * Priority 2: Supabase PostgREST when SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are set.
 * Priority 3: In-memory store + deterministic slug fallback.
 */
export interface ShareStoreAdapter {
  save(input: SaveSharedReportInput): Promise<SharedReportRecord>;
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

function computeShareId(input: SaveSharedReportInput): string {
  const isDefaultCategory =
    input.report.entity.categories[0]?.key === input.categoryKey;
  return buildDeterministicShareId(
    input.entitySlug,
    input.categoryKey,
    isDefaultCategory
  );
}

function parsePayload(raw: unknown): ShopReport {
  if (typeof raw === 'string') {
    return JSON.parse(raw) as ShopReport;
  }
  return raw as ShopReport;
}

function getDatabaseUrl(): string | null {
  const url = process.env.DATABASE_URL?.trim();
  return url && url.length > 0 ? url : null;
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

class NeonShareStore implements ShareStoreAdapter {
  constructor(private readonly databaseUrl: string) {}

  async save(input: SaveSharedReportInput): Promise<SharedReportRecord> {
    const sql = neon(this.databaseUrl);
    const id = computeShareId(input);
    const weekStart = input.report.meta.toWeek;
    const payloadJson = JSON.stringify(input.report);

    const rows = (await sql`
      INSERT INTO public.shared_reports (id, entity_id, category_key, week_start, payload)
      VALUES (${id}, ${input.entityId}, ${input.categoryKey}, ${weekStart}, ${payloadJson}::jsonb)
      ON CONFLICT (id) DO UPDATE SET
        entity_id = EXCLUDED.entity_id,
        category_key = EXCLUDED.category_key,
        week_start = EXCLUDED.week_start,
        payload = EXCLUDED.payload
      RETURNING created_at
    `) as Array<{ created_at?: string | Date }>;

    const createdAtRaw = rows[0]?.created_at;
    const createdAt =
      createdAtRaw instanceof Date
        ? createdAtRaw.toISOString()
        : createdAtRaw
          ? String(createdAtRaw)
          : new Date().toISOString();

    return {
      id,
      entityId: input.entityId,
      entitySlug: input.entitySlug,
      categoryKey: input.categoryKey,
      report: input.report,
      createdAt,
    };
  }

  async getById(id: string): Promise<SharedReportRecord | null> {
    const sql = neon(this.databaseUrl);
    const rows = (await sql`
      SELECT payload, created_at
      FROM public.shared_reports
      WHERE id = ${id}
      LIMIT 1
    `) as Array<{ payload: unknown; created_at?: string | Date }>;

    const row = rows[0];
    if (!row) return null;

    const report = parsePayload(row.payload);
    const createdAt =
      row.created_at instanceof Date
        ? row.created_at.toISOString()
        : row.created_at
          ? String(row.created_at)
          : report.meta.generatedAt;

    return {
      id,
      entityId: report.entity.id,
      entitySlug: report.entity.slug,
      categoryKey: report.entity.activeCategory.key,
      report,
      createdAt,
    };
  }
}

interface SupabaseSharedReportRow {
  id: string;
  entity_id: string;
  category_key: string;
  week_start: string;
  payload: ShopReport;
  created_at: string;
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

  async save(input: SaveSharedReportInput): Promise<SharedReportRecord> {
    const id = computeShareId(input);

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

class InMemoryShareStore implements ShareStoreAdapter {
  async save(input: SaveSharedReportInput): Promise<SharedReportRecord> {
    const id = computeShareId(input);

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

const memoryStore = new InMemoryShareStore();

function resolveAdapter(): ShareStoreAdapter {
  const databaseUrl = getDatabaseUrl();
  if (databaseUrl) {
    return new NeonShareStore(databaseUrl);
  }
  const supabaseCfg = getSupabaseConfig();
  if (supabaseCfg) {
    return new SupabaseShareStore(supabaseCfg.url, supabaseCfg.serviceRoleKey);
  }
  return memoryStore;
}

export const shareStore: ShareStoreAdapter = {
  async save(input) {
    return resolveAdapter().save(input);
  },
  async getById(id) {
    return resolveAdapter().getById(id);
  },
};

/**
 * Resolves a shared report by ID from the active ShareStoreAdapter,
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
    if (needsReportHydration(existing.report)) {
      try {
        const hydrated = await getShopReport({
          entityId: existing.entityId,
          categoryKey: existing.categoryKey,
        });
        void shareStore
          .save({
            entityId: hydrated.entity.id,
            entitySlug: hydrated.entity.slug,
            categoryKey: hydrated.entity.activeCategory.key,
            report: hydrated,
          })
          .catch(() => undefined);
        return {
          ...existing,
          report: hydrated,
        };
      } catch {
        return {
          ...existing,
          report: normalizeLegacyReport(existing.report),
        };
      }
    }

    return {
      ...existing,
      report: normalizeLegacyReport(existing.report),
    };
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
