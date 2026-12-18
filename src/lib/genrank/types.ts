export interface ScoreSummary {
  inclusion_rate_4w: number;
  trials_4w: number;
  mentions_4w: number;
  questions: number;
}

export interface CategoryInfo {
  key: string;
  name: string;
}

export interface EntityHit {
  id: string;
  slug: string;
  name: string;
  type: string;
  aliases: string[];
  website: string | null;
  region_id: string | null;
  parent_entity_id: string | null;
  categories: (string | CategoryInfo)[];
  score_summary: ScoreSummary;
  match?: {
    field?: string;
    score?: number;
  } | string;
}

export interface EntitySearchResponse {
  entities: EntityHit[];
}

export interface ModelStats {
  model_id: string;
  trials: number;
  mentions: number;
  mean_rank: number | null;
  cited: number;
}

export interface EntityDetailEntity {
  id: string;
  slug: string;
  name: string;
  type: string;
  aliases: string[];
  website: string | null;
  region_id: string | null;
  parent_entity_id: string | null;
  models: ModelStats[];
  questions: Array<
    | {
        id?: string;
        slug?: string;
        text: string;
        category?: string;
        inclusion_rate_4w?: number;
        mean_rank?: number | null;
      }
    | string
  >;
  peers: Array<{ id: string; slug: string; name: string; rank?: number }>;
  categories: (string | CategoryInfo)[];
  region: { id: string; name: string } | string | null;
  score_summary: ScoreSummary;
}

export interface EntityDetailResponse {
  entity: EntityDetailEntity;
}

export interface CoMention {
  id: string;
  slug: string;
  name: string;
  answers: number;
  questions: number;
  surfaces: number;
}

export interface GraphSource {
  domain: string;
  type: string;
  answers: number;
  questions: number;
  surfaces: number;
}

export interface EntityGraphResponse {
  scope: string;
  window: {
    to_week: string;
    weeks: number;
  };
  co_mentions: CoMention[];
  sources: GraphSource[];
}

export interface HistoryPointRaw {
  week_start: string;
  methodology_version: string;
  rank: number | null;
  total: number;
}

export interface EntityHistoryCategory {
  category: string;
  points: HistoryPointRaw[];
}

export interface EntityHistoryResponse {
  categories: EntityHistoryCategory[];
}

export interface MatrixSurface {
  model_id: string;
  name: string;
  role: string;
  weight: number;
}

export interface MatrixCell {
  model_id: string;
  trials: number;
  mentions: number;
}

export interface MatrixRow {
  id: string;
  slug: string;
  name: string;
  rank: number | null;
  pinned?: boolean;
  cells: MatrixCell[];
}

export interface CategoryMatrixResponse {
  surfaces: MatrixSurface[];
  rows: MatrixRow[];
}

export interface CategoryRankingBrand {
  id: string;
  slug: string;
  name: string;
  rank: number;
  inclusion_rate_4w?: number;
  website?: string | null;
  region?: string | null;
}

export interface CategoryRankingsResponse {
  category: CategoryInfo;
  rankings: CategoryRankingBrand[];
}

export interface RunItem {
  id: string;
  week_start: string;
  status: 'completed' | 'running' | 'pending' | 'failed';
  completed_at?: string | null;
}

export interface RunsResponse {
  runs: RunItem[];
}

// Normalized View Model for UI & Share Store

export interface SurfaceCard {
  modelId: string;
  displayName: string;
  role: string;
  weight: number;
  mentioned: boolean;
  trials: number;
  mentions: number;
  meanRank: number | null;
  cited: number;
  lineCopy: string;
}

export interface CoMentionRow {
  id: string;
  slug: string;
  name: string;
  answers: number;
  questions: number;
  surfaces: number;
  lineCopy: string;
}

export interface HistoryPoint {
  weekStart: string;
  label: string;
  methodologyVersion: string;
  majorVersion: number;
  rank: number | null;
  total: number;
  methodologyChangedFromPrev: boolean;
}

export interface SourceGapItem {
  domain: string;
  type: string;
  answers: number;
  surfaces: number;
}

export interface CompetitorSourceGap {
  competitorName: string;
  competitorId: string;
  missingDomains: SourceGapItem[];
  sharedDomainCount: number;
}

export interface QuestionBreakdownItem {
  slug: string;
  text: string;
  inclusionRatePct: number;
  meanRank: number | null;
  status: 'strong' | 'weak' | 'missed';
}

export interface CertificateSummary {
  eligible: boolean;
  mentionedCount: number;
  totalModels: number;
  threshold: number;
  missingCountToQualify: number;
  mentionedAiNames: string[];
}

export interface ShopReport {
  entity: {
    id: string;
    slug: string;
    name: string;
    website: string | null;
    regionName: string | null;
    categories: CategoryInfo[];
    activeCategory: CategoryInfo;
  };
  meta: {
    isMock: boolean;
    toWeek: string;
    weekStatus: 'completed' | 'collecting';
    collectingNotice: string | null;
    partialNotice: string | null;
    partialFailedItems: string[];
    generatedAt: string;
  };
  summary: {
    mentionedCount: number;
    totalCount: number;
    headline: string;
    verdict: string;
    verdictTone: 'good' | 'warn' | 'urgent';
    currentRank: number | null;
    prevRank: number | null;
    rankDelta: number | null;
  };
  surfaces: SurfaceCard[];
  coMentions: {
    title: string;
    items: CoMentionRow[];
    insight: string | null;
  };
  history: {
    title: string;
    points: HistoryPoint[];
    hasEnoughData: boolean;
    insufficientDataNotice: string | null;
    methodologyBreakNotice: string;
  };
  actions: string[];
  sources: GraphSource[];
  sourceGap: CompetitorSourceGap | null;
  questionBreakdown: QuestionBreakdownItem[];
  certificate: CertificateSummary;
  footerText: string;
}

export type DemoMode = 'rate_limit' | 'error' | 'collecting' | 'partial';

export interface SearchApiResult {
  query: string;
  isMock: boolean;
  entities: Array<
    EntityHit & {
      resolvedCategories: CategoryInfo[];
    }
  >;
  emptyNotice: string | null;
  fallbackCategory: CategoryInfo | null;
  fallbackTopBrands: CategoryRankingBrand[];
}
