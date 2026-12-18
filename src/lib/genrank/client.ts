import {
  inferMockCategoryKeyFromQuery,
  MOCK_CATEGORY_RANKINGS,
  MOCK_ENTITIES_SEARCH,
  MOCK_ENTITY_BUNDLES,
  MOCK_RUNS,
} from './mock-data';
import { buildShopReport, normalizeCategories } from './report-builder';
import type {
  CategoryInfo,
  CategoryMatrixResponse,
  CategoryRankingsResponse,
  DemoMode,
  EntityDetailResponse,
  EntityGraphResponse,
  EntityHistoryResponse,
  EntitySearchResponse,
  RunsResponse,
  SearchApiResult,
  ShopReport,
} from './types';

const GENRANK_BASE_URL = 'https://www.genrank.com/api/v2';

export const EMPTY_SEARCH_NOTICE =
  '아직 AI 답변에 잡힌 기록이 없습니다. 이건 나쁜 소식이 아니라 출발점입니다 — 같은 업종에서 지금 1위인 가게를 보여드릴게요.';

export const RATE_LIMIT_MESSAGE = '지금 조회가 몰려 잠시 후 다시 시도해 주세요.';

export class GenRankRateLimitError extends Error {
  status = 429;
  constructor(message = RATE_LIMIT_MESSAGE) {
    super(message);
    this.name = 'GenRankRateLimitError';
  }
}

export class GenRankApiError extends Error {
  status: number;
  constructor(message: string, status = 502) {
    super(message);
    this.name = 'GenRankApiError';
    this.status = status;
  }
}

interface CacheEntry<T> {
  value: T;
  expiresAt: number;
}

const globalCache = globalThis as typeof globalThis & {
  __genrankWeeklyCache?: Map<string, CacheEntry<unknown>>;
};

function getCacheStore(): Map<string, CacheEntry<unknown>> {
  if (!globalCache.__genrankWeeklyCache) {
    globalCache.__genrankWeeklyCache = new Map();
  }
  return globalCache.__genrankWeeklyCache;
}

/**
 * GenRank week starts Sunday 00:00 KST (UTC+9).
 */
export function getCurrentKstWeekStart(now = new Date()): string {
  const kstMs = now.getTime() + 9 * 60 * 60 * 1000;
  const kstDate = new Date(kstMs);
  const dayOfWeek = kstDate.getUTCDay(); // 0 = Sunday
  kstDate.setUTCDate(kstDate.getUTCDate() - dayOfWeek);
  const year = kstDate.getUTCFullYear();
  const month = String(kstDate.getUTCMonth() + 1).padStart(2, '0');
  const day = String(kstDate.getUTCDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function getMsUntilNextSundayKst(now = new Date()): number {
  const kstMs = now.getTime() + 9 * 60 * 60 * 1000;
  const kstDate = new Date(kstMs);
  const dayOfWeek = kstDate.getUTCDay();
  const daysUntilNextSunday = 7 - dayOfWeek;
  const nextSundayKst = new Date(
    Date.UTC(
      kstDate.getUTCFullYear(),
      kstDate.getUTCMonth(),
      kstDate.getUTCDate() + daysUntilNextSunday,
      0,
      0,
      0,
      0
    )
  );
  const diff = nextSundayKst.getTime() - kstMs;
  return Math.max(diff, 60 * 1000);
}

function getCached<T>(key: string): T | null {
  const store = getCacheStore();
  const entry = store.get(key);
  if (!entry) return null;
  if (Date.now() > entry.expiresAt) {
    store.delete(key);
    return null;
  }
  return entry.value as T;
}

function setCached<T>(key: string, value: T, ttlMs: number): void {
  const store = getCacheStore();
  store.set(key, {
    value,
    expiresAt: Date.now() + ttlMs,
  });
}

function getApiKey(): string | null {
  if (typeof window !== 'undefined') {
    throw new Error('GenRank client must only be used on the server.');
  }
  const key = process.env.GENRANK_API_KEY?.trim();
  return key && key.length > 0 ? key : null;
}

export function isUsingMockData(): boolean {
  return getApiKey() === null;
}

async function fetchGenRankJson<T>(
  path: string,
  cacheTtlMs?: number
): Promise<T> {
  const apiKey = getApiKey();
  if (!apiKey) {
    throw new Error('GENRANK_API_KEY is not configured.');
  }

  const weekKey = getCurrentKstWeekStart();
  const cacheKey = `${weekKey}:${path}`;
  if (cacheTtlMs && cacheTtlMs > 0) {
    const cached = getCached<T>(cacheKey);
    if (cached !== null) {
      return cached;
    }
  }

  const url = `${GENRANK_BASE_URL}${path}`;
  const res = await fetch(url, {
    method: 'GET',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      Accept: 'application/json',
    },
    cache: 'no-store',
  });

  if (res.status === 429) {
    throw new GenRankRateLimitError();
  }

  if (!res.ok) {
    throw new GenRankApiError(
      `GenRank API error (${res.status}) on ${path}`,
      res.status
    );
  }

  const data = (await res.json()) as T;
  if (cacheTtlMs && cacheTtlMs > 0) {
    setCached(cacheKey, data, cacheTtlMs);
  }
  return data;
}

export async function searchEntities(query: string): Promise<SearchApiResult> {
  const trimmed = query.trim();
  const apiKey = getApiKey();

  if (!apiKey) {
    const qLower = trimmed.toLowerCase();
    const matches =
      qLower.length === 0
        ? MOCK_ENTITIES_SEARCH
        : MOCK_ENTITIES_SEARCH.filter((entity) => {
            const catNames = normalizeCategories(entity.categories).map((c) =>
              c.name.toLowerCase()
            );
            return (
              entity.name.toLowerCase().includes(qLower) ||
              entity.slug.toLowerCase().includes(qLower) ||
              entity.aliases.some((alias) => alias.toLowerCase().includes(qLower)) ||
              catNames.some((c) => c.includes(qLower))
            );
          });

    if (matches.length === 0) {
      const fallbackKey = inferMockCategoryKeyFromQuery(trimmed);
      const fallback = MOCK_CATEGORY_RANKINGS[fallbackKey] ?? MOCK_CATEGORY_RANKINGS['songdo-dental'];
      return {
        query: trimmed,
        isMock: true,
        entities: [],
        emptyNotice: EMPTY_SEARCH_NOTICE,
        fallbackCategory: fallback.category,
        fallbackTopBrands: fallback.rankings.slice(0, 3),
      };
    }

    return {
      query: trimmed,
      isMock: true,
      entities: matches.map((e) => ({
        ...e,
        resolvedCategories: normalizeCategories(e.categories),
      })),
      emptyNotice: null,
      fallbackCategory: null,
      fallbackTopBrands: [],
    };
  }

  const weeklyTtl = getMsUntilNextSundayKst();
  const searchRes = await fetchGenRankJson<EntitySearchResponse>(
    `/entities/search?q=${encodeURIComponent(trimmed)}&language=ko`,
    Math.min(weeklyTtl, 1000 * 60 * 60 * 6)
  );

  const entities = searchRes.entities ?? [];
  if (entities.length === 0) {
    const fallbackKey = inferMockCategoryKeyFromQuery(trimmed);
    let fallbackCategory: CategoryInfo = { key: fallbackKey, name: '동종 업종' };
    let fallbackTopBrands = MOCK_CATEGORY_RANKINGS['songdo-dental'].rankings.slice(0, 3);

    try {
      const rankingsRes = await fetchGenRankJson<CategoryRankingsResponse>(
        `/categories/${encodeURIComponent(fallbackKey)}/rankings?language=ko`,
        weeklyTtl
      );
      if (rankingsRes.category) {
        fallbackCategory = rankingsRes.category;
      }
      if (rankingsRes.rankings) {
        fallbackTopBrands = rankingsRes.rankings.slice(0, 3);
      }
    } catch (err) {
      if (err instanceof GenRankRateLimitError) {
        throw err;
      }
      // Keep safe empty/default fallback if rankings call fails
      fallbackTopBrands = [];
    }

    return {
      query: trimmed,
      isMock: false,
      entities: [],
      emptyNotice: EMPTY_SEARCH_NOTICE,
      fallbackCategory,
      fallbackTopBrands,
    };
  }

  return {
    query: trimmed,
    isMock: false,
    entities: entities.map((e) => ({
      ...e,
      resolvedCategories: normalizeCategories(e.categories),
    })),
    emptyNotice: null,
    fallbackCategory: null,
    fallbackTopBrands: [],
  };
}

export async function getShopReport(params: {
  entityId: string;
  categoryKey?: string | null;
  demo?: DemoMode | null;
}): Promise<ShopReport> {
  const { entityId, categoryKey, demo } = params;
  const apiKey = getApiKey();

  // Mock / Demo Mode when GENRANK_API_KEY is unset
  if (!apiKey) {
    if (demo === 'rate_limit') {
      throw new GenRankRateLimitError();
    }
    if (demo === 'error') {
      throw new GenRankApiError('리포트를 불러오는 중 일시적인 오류가 발생했습니다.', 502);
    }

    const resolvedEntityId =
      entityId === 'ent_yeonsu_barun' ? 'ent_yeonsu_bareun' : entityId;

    const bundle =
      MOCK_ENTITY_BUNDLES[resolvedEntityId] ??
      Object.values(MOCK_ENTITY_BUNDLES).find(
        (b) => b.detail.entity.slug === resolvedEntityId
      );

    if (!bundle) {
      throw new GenRankApiError('요청한 가게 정보를 찾을 수 없습니다.', 404);
    }

    const categories = normalizeCategories(bundle.detail.entity.categories);
    const activeCatKey =
      (categoryKey && categories.find((c) => c.key === categoryKey)?.key) ||
      categories[0].key;

    const matrix =
      bundle.matrices[activeCatKey] ?? Object.values(bundle.matrices)[0] ?? null;

    const runs =
      demo === 'collecting'
        ? {
            runs: [
              { id: 'run_collecting', week_start: '2026-12-20', status: 'running' as const },
              ...MOCK_RUNS.runs,
            ],
          }
        : MOCK_RUNS;

    const latestRun = runs.runs[0];
    const completedRun = runs.runs.find((r) => r.status === 'completed');
    const weekStatus =
      latestRun && latestRun.status === 'completed' ? 'completed' : 'collecting';
    const collectingFallbackWeek =
      weekStatus === 'collecting' ? completedRun?.week_start ?? '2026-12-13' : null;

    const partialFailedItems: string[] = [];
    const graph = demo === 'partial' ? null : bundle.graph;
    const competitorGraph = demo === 'partial' ? null : bundle.competitorGraph;
    if (demo === 'partial') {
      partialFailedItems.push('함께 불린 가게·출처');
    }

    return buildShopReport({
      entity: bundle.detail.entity,
      graph,
      competitorGraph,
      history: bundle.history,
      matrix,
      requestedCategoryKey: activeCatKey,
      isMock: true,
      weekStatus,
      collectingFallbackWeek,
      partialFailedItems,
    });
  }

  // Live GenRank API v2 Mode
  const weeklyTtl = getMsUntilNextSundayKst();

  const runsPromise = fetchGenRankJson<RunsResponse>(
    '/runs?language=ko',
    5 * 60 * 1000 // 5-min TTL so collecting -> completed transitions quickly
  );

  const entityPromise = fetchGenRankJson<EntityDetailResponse>(
    `/entities/${encodeURIComponent(entityId)}?language=ko`,
    weeklyTtl
  );

  const [runsResult, entityDetail] = await Promise.all([
    runsPromise.catch((err) => {
      if (err instanceof GenRankRateLimitError) throw err;
      return null;
    }),
    entityPromise,
  ]);

  const entity = entityDetail.entity;
  const categories = normalizeCategories(entity.categories);
  const activeCatKey =
    (categoryKey && categories.find((c) => c.key === categoryKey)?.key) ||
    categories[0].key;

  const [graphSettled, historySettled, matrixSettled] = await Promise.allSettled([
    fetchGenRankJson<EntityGraphResponse>(
      `/entities/${encodeURIComponent(entityId)}/graph?language=ko`,
      weeklyTtl
    ),
    fetchGenRankJson<EntityHistoryResponse>(
      `/entities/${encodeURIComponent(entityId)}/history?language=ko&weeks=6`,
      weeklyTtl
    ),
    fetchGenRankJson<CategoryMatrixResponse>(
      `/categories/${encodeURIComponent(activeCatKey)}/matrix?language=ko&pin=${encodeURIComponent(entityId)}`,
      weeklyTtl
    ),
  ]);

  const partialFailedItems: string[] = [];

  let graph: EntityGraphResponse | null = null;
  if (graphSettled.status === 'fulfilled') {
    graph = graphSettled.value;
  } else {
    if (graphSettled.reason instanceof GenRankRateLimitError) {
      throw graphSettled.reason;
    }
    partialFailedItems.push('함께 불린 가게·출처');
  }

  let history: EntityHistoryResponse | null = null;
  if (historySettled.status === 'fulfilled') {
    history = historySettled.value;
  } else {
    if (historySettled.reason instanceof GenRankRateLimitError) {
      throw historySettled.reason;
    }
    partialFailedItems.push('최근 4주 추세');
  }

  let matrix: CategoryMatrixResponse | null = null;
  if (matrixSettled.status === 'fulfilled') {
    matrix = matrixSettled.value;
  } else {
    if (matrixSettled.reason instanceof GenRankRateLimitError) {
      throw matrixSettled.reason;
    }
    partialFailedItems.push('AI별 순위 표');
  }

  const topCompetitorId = graph?.co_mentions?.find((c) => c.id !== entityId)?.id;
  let competitorGraph: EntityGraphResponse | null = null;
  if (topCompetitorId) {
    try {
      competitorGraph = await fetchGenRankJson<EntityGraphResponse>(
        `/entities/${encodeURIComponent(topCompetitorId)}/graph?language=ko`,
        weeklyTtl
      );
    } catch {
      competitorGraph = null;
    }
  }

  const runsList = runsResult?.runs ?? [];
  const latestRun = runsList[0];
  const completedRun = runsList.find((r) => r.status === 'completed');
  const weekStatus: 'completed' | 'collecting' =
    !latestRun || latestRun.status === 'completed' ? 'completed' : 'collecting';
  const collectingFallbackWeek =
    weekStatus === 'collecting' ? completedRun?.week_start ?? null : null;

  return buildShopReport({
    entity,
    graph,
    competitorGraph,
    history,
    matrix,
    requestedCategoryKey: activeCatKey,
    isMock: false,
    weekStatus,
    collectingFallbackWeek,
    partialFailedItems,
  });
}
