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
 * Stage 2 swaps InMemoryShareStore with a 1-table Supabase adapter with zero UI changes.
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

export const shareStore: ShareStoreAdapter = new InMemoryShareStore();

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
