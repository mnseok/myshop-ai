import { AI_SURFACES, MOCK_CATEGORIES } from './mock-data';
import type {
  CategoryInfo,
  CategoryMatrixResponse,
  CertificateSummary,
  CoMentionRow,
  CompetitorSourceGap,
  EntityDetailEntity,
  EntityGraphResponse,
  EntityHistoryResponse,
  HistoryPoint,
  QuestionBreakdownItem,
  ShopReport,
  SourceGapItem,
  SurfaceCard,
} from './types';

export interface BuildReportInput {
  entity: EntityDetailEntity;
  graph: EntityGraphResponse | null;
  competitorGraph?: EntityGraphResponse | null;
  history: EntityHistoryResponse | null;
  matrix: CategoryMatrixResponse | null;
  requestedCategoryKey?: string | null;
  isMock: boolean;
  weekStatus: 'completed' | 'collecting';
  collectingFallbackWeek?: string | null;
  partialFailedItems?: string[];
}

export function normalizeCategories(
  rawCategories: Array<string | CategoryInfo> | undefined
): CategoryInfo[] {
  if (!rawCategories || rawCategories.length === 0) {
    return [{ key: 'default', name: '기본 업종' }];
  }

  return rawCategories.map((cat) => {
    if (typeof cat === 'string') {
      return MOCK_CATEGORIES[cat] ?? { key: cat, name: cat };
    }
    return {
      key: cat.key,
      name: cat.name || MOCK_CATEGORIES[cat.key]?.name || cat.key,
    };
  });
}

function formatMeanRank(meanRank: number): string {
  return Number.isInteger(meanRank) ? String(meanRank) : meanRank.toFixed(1);
}

function formatWeekLabel(weekStart: string): string {
  const parts = weekStart.split('-');
  if (parts.length === 3) {
    const month = Number.parseInt(parts[1], 10);
    const day = Number.parseInt(parts[2], 10);
    if (!Number.isNaN(month) && !Number.isNaN(day)) {
      return `${month}/${day}`;
    }
  }
  return weekStart;
}

function parseMajorVersion(version: string): number {
  const majorStr = String(version || '1').split('.')[0] ?? '1';
  const parsed = Number.parseInt(majorStr, 10);
  return Number.isNaN(parsed) ? 1 : parsed;
}

function normalizeHostname(urlOrDomain: string | null | undefined): string | null {
  if (!urlOrDomain) return null;
  const trimmed = urlOrDomain.trim().toLowerCase();
  if (!trimmed) return null;
  try {
    const withProtocol = trimmed.includes('://') ? trimmed : `https://${trimmed}`;
    const host = new URL(withProtocol).hostname.toLowerCase();
    return host.replace(/^www\./, '');
  } catch {
    return trimmed
      .replace(/^https?:\/\//, '')
      .replace(/^www\./, '')
      .split('/')[0];
  }
}

function resolveRegionName(region: EntityDetailEntity['region']): string | null {
  if (!region) return null;
  if (typeof region === 'string') return region;
  return region.name ?? null;
}

export function buildShopReport(input: BuildReportInput): ShopReport {
  const {
    entity,
    graph,
    competitorGraph = null,
    history,
    matrix,
    requestedCategoryKey,
    isMock,
    weekStatus,
    collectingFallbackWeek,
    partialFailedItems = [],
  } = input;

  const categories = normalizeCategories(entity.categories);
  const activeCategory =
    (requestedCategoryKey && categories.find((c) => c.key === requestedCategoryKey)) ||
    categories[0];

  // 1. Build 6 AI Surface Cards
  const surfaceDefs =
    matrix?.surfaces && matrix.surfaces.length > 0 ? matrix.surfaces : AI_SURFACES;
  const modelMap = new Map(entity.models.map((m) => [m.model_id, m]));
  const pinnedRow = matrix?.rows.find((r) => r.id === entity.id || r.pinned);
  const cellMap = new Map((pinnedRow?.cells ?? []).map((c) => [c.model_id, c]));

  const surfaces: SurfaceCard[] = surfaceDefs.map((surface) => {
    const model = modelMap.get(surface.model_id);
    const cell = cellMap.get(surface.model_id);
    const mentions = model?.mentions ?? cell?.mentions ?? 0;
    const trials = model?.trials ?? cell?.trials ?? 0;
    const meanRank = model?.mean_rank ?? null;
    const cited = model?.cited ?? 0;
    const mentioned = mentions > 0;

    let lineCopy: string;
    if (mentioned) {
      if (meanRank !== null) {
        lineCopy = `${surface.name} · ${mentions}번 언급 (평균 ${formatMeanRank(meanRank)}위)`;
      } else {
        lineCopy = `${surface.name} · ${mentions}번 언급`;
      }
    } else {
      lineCopy = `${surface.name} · 이 AI는 우리를 부르지 않았습니다`;
    }

    return {
      modelId: surface.model_id,
      displayName: surface.name,
      role: surface.role,
      weight: surface.weight,
      mentioned,
      trials,
      mentions,
      meanRank,
      cited,
      lineCopy,
    };
  });

  // 2. Mention count & verdict
  const totalCount = surfaces.length;
  const mentionedCount = surfaces.filter((s) => s.mentioned).length;
  const missingCount = totalCount - mentionedCount;

  let verdict: string;
  let verdictTone: 'good' | 'warn' | 'urgent';
  if (missingCount === 0) {
    verdict = '6개 AI 모두에서 언급되고 있습니다. 현재 순위를 유지하세요.';
    verdictTone = 'good';
  } else if (missingCount <= 2) {
    verdict = '한 곳만 빠져도 손님은 그 AI 답을 믿습니다.';
    verdictTone = 'warn';
  } else {
    verdict = '절반 가까이 빠져 있습니다. 지금이 가장 손해가 큰 구간입니다.';
    verdictTone = 'urgent';
  }

  // 3. History points (recent 4 weeks)
  const rawCategoryHistory =
    history?.categories.find((c) => c.category === activeCategory.key) ??
    history?.categories[0];

  const sortedRawPoints = [...(rawCategoryHistory?.points ?? [])].sort((a, b) =>
    a.week_start.localeCompare(b.week_start)
  );
  const recentRawPoints = sortedRawPoints.slice(-4);

  const historyPoints: HistoryPoint[] = recentRawPoints.map((pt, idx) => {
    const majorVersion = parseMajorVersion(pt.methodology_version);
    const prevMajorVersion =
      idx > 0 ? parseMajorVersion(recentRawPoints[idx - 1].methodology_version) : majorVersion;
    return {
      weekStart: pt.week_start,
      label: formatWeekLabel(pt.week_start),
      methodologyVersion: pt.methodology_version,
      majorVersion,
      rank: pt.rank,
      total: pt.total,
      methodologyChangedFromPrev: idx > 0 && majorVersion !== prevMajorVersion,
    };
  });

  const hasEnoughData = historyPoints.length >= 2;
  const insufficientDataNotice = hasEnoughData
    ? null
    : '아직 4주가 쌓이지 않았습니다. 다음 주부터 변화가 보입니다.';

  // 4. Current rank, previous rank, and 3 headline variants
  const latestHistoryRank =
    historyPoints.length > 0 ? historyPoints[historyPoints.length - 1].rank : null;
  const prevHistoryRank =
    historyPoints.length >= 2 ? historyPoints[historyPoints.length - 2].rank : null;

  const currentRank =
    pinnedRow && pinnedRow.rank !== undefined ? pinnedRow.rank : latestHistoryRank;
  const prevRank = prevHistoryRank;
  const rankDelta =
    currentRank !== null && prevRank !== null ? prevRank - currentRank : null;

  let headline: string;
  if (currentRank === null) {
    headline = `${entity.name}는 이번 주 AI 순위 안에 없습니다. ${totalCount}곳 중 ${mentionedCount}곳은 답변에서 이름을 불렀고, 나머지 ${missingCount}곳은 부르지 않았습니다.`;
  } else if (prevRank !== null && currentRank !== prevRank) {
    const diff = prevRank - currentRank;
    const steps = Math.abs(diff);
    const direction = diff > 0 ? '올랐' : '내렸';
    headline = `${entity.name}는 AI 추천 ${totalCount}곳 중 ${mentionedCount}곳이 언급합니다. 지난주보다 ${steps}계단 ${direction}습니다.`;
  } else if (prevRank !== null && currentRank === prevRank) {
    headline = `${entity.name}는 AI 추천 ${totalCount}곳 중 ${mentionedCount}곳이 언급합니다. 지난주와 같은 ${currentRank}위입니다.`;
  } else {
    headline = `${entity.name}는 AI 추천 ${totalCount}곳 중 ${mentionedCount}곳이 언급합니다. 이번 주 ${currentRank}위입니다.`;
  }

  // 5. Co-mentions (Top 3)
  const coMentionItems: CoMentionRow[] = (graph?.co_mentions ?? [])
    .filter((item) => item.id !== entity.id)
    .slice(0, 3)
    .map((item) => ({
      id: item.id,
      slug: item.slug,
      name: item.name,
      answers: item.answers,
      questions: item.questions,
      surfaces: item.surfaces,
      lineCopy: `${item.name} · ${item.answers}개 답변에서 함께 언급 · ${item.surfaces}개 AI에서`,
    }));

  const coMentionInsight =
    coMentionItems.length > 0
      ? `${coMentionItems[0].name}가 우리보다 먼저 불립니다. 이 가게가 어떤 채널에서 인용되는지가 다음 힌트입니다.`
      : null;

  // 5b. Competitor Citation Source Diff (competitor.sources - our.sources)
  const topCompetitorRef =
    graph?.co_mentions?.find((c) => c.id !== entity.id) ?? entity.peers?.[0] ?? null;
  let sourceGap: CompetitorSourceGap | null = null;

  if (competitorGraph && topCompetitorRef) {
    const ourDomains = new Set(
      (graph?.sources ?? [])
        .map((s) => normalizeHostname(s.domain))
        .filter((d): d is string => Boolean(d))
    );
    const seenCompetitorDomains = new Set<string>();
    const missingCandidates: SourceGapItem[] = [];
    let sharedDomainCount = 0;

    for (const src of competitorGraph.sources ?? []) {
      const norm = normalizeHostname(src.domain);
      if (!norm || seenCompetitorDomains.has(norm)) continue;
      seenCompetitorDomains.add(norm);

      if (ourDomains.has(norm)) {
        sharedDomainCount += 1;
      } else {
        missingCandidates.push({
          domain: norm,
          type: src.type,
          answers: src.answers,
          surfaces: src.surfaces,
        });
      }
    }

    missingCandidates.sort(
      (a, b) => b.surfaces - a.surfaces || b.answers - a.answers
    );

    sourceGap = {
      competitorName: topCompetitorRef.name,
      competitorId: topCompetitorRef.id,
      missingDomains: missingCandidates.slice(0, 4),
      sharedDomainCount,
    };
  }

  // 5c. Question Win/Loss Breakdown (top 4 active questions)
  const questionBreakdown: QuestionBreakdownItem[] = (entity.questions ?? [])
    .slice(0, 4)
    .map((q, idx) => {
      if (typeof q === 'string') {
        const pct = Math.round(entity.score_summary.inclusion_rate_4w * 100);
        return {
          slug: `q-${idx + 1}`,
          text: q,
          inclusionRatePct: pct,
          meanRank: null,
          status: pct >= 50 ? 'strong' : pct >= 1 ? 'weak' : 'missed',
        };
      }

      const rawRate =
        typeof q.inclusion_rate_4w === 'number'
          ? q.inclusion_rate_4w
          : entity.score_summary.inclusion_rate_4w;
      const pct = Math.max(
        0,
        Math.min(100, Math.round(rawRate <= 1 ? rawRate * 100 : rawRate))
      );

      return {
        slug: q.slug || q.id || `q-${idx + 1}`,
        text: q.text,
        inclusionRatePct: pct,
        meanRank: q.mean_rank ?? null,
        status: pct >= 50 ? 'strong' : pct >= 1 ? 'weak' : 'missed',
      };
    });

  // 5d. Storefront Certificate Summary
  const threshold = Math.ceil(totalCount / 2);
  const certificate: CertificateSummary = {
    eligible: mentionedCount >= threshold,
    mentionedCount,
    totalModels: totalCount,
    threshold,
    missingCountToQualify: Math.max(0, threshold - mentionedCount),
    mentionedAiNames: surfaces.filter((s) => s.mentioned).map((s) => s.displayName),
  };

  // 6. Next week 3 deterministic actions (NO LLM)
  const actions: string[] = [];
  const addUniqueAction = (sentence: string) => {
    if (!actions.includes(sentence)) {
      actions.push(sentence);
    }
  };

  const missingSurfaces = [...surfaces]
    .filter((s) => !s.mentioned)
    .sort((a, b) => b.weight - a.weight);

  if (missingSurfaces.length > 0) {
    const topMissing = missingSurfaces[0];
    addUniqueAction(
      `${topMissing.displayName}에서 우리 이름이 안 나옵니다. 상호·주소·업종 표기를 그 AI가 잘 읽는 형태(정식 상호 + 지역 + 업종)로 홈페이지·플레이스에 통일해 보세요.`
    );
  }

  const topSourceDomain = graph?.sources?.[0]?.domain;
  if (sourceGap && sourceGap.missingDomains.length > 0) {
    const topGap = sourceGap.missingDomains[0];
    addUniqueAction(
      `${sourceGap.competitorName}는 ${topGap.domain}(${topGap.surfaces}개 AI)에서 인용되지만 우리 가게는 빠져 있습니다. 이번 주 이 출처에 매장 정보·리뷰를 먼저 확보해 보세요.`
    );
  } else if (coMentionItems.length > 0 && topSourceDomain) {
    addUniqueAction(
      `${coMentionItems[0].name}가 함께 불립니다. 이 가게가 인용되는 출처(${topSourceDomain})에 우리도 실릴 수 있는지 확인하세요.`
    );
  }

  const ownDomain = normalizeHostname(entity.website);
  const sources = graph?.sources ?? [];
  const ownSiteCited =
    ownDomain !== null &&
    sources.some((s) => {
      const sourceHost = normalizeHostname(s.domain);
      return (
        sourceHost !== null &&
        (sourceHost === ownDomain ||
          sourceHost.endsWith(`.${ownDomain}`) ||
          ownDomain.endsWith(`.${sourceHost}`))
      );
    });

  if (!ownSiteCited && topSourceDomain) {
    addUniqueAction(
      `우리 사이트가 인용되지 않습니다. ${topSourceDomain} 같은 곳에 소개·리뷰가 있는지 보고, 없으면 1건 만들어 두세요.`
    );
  }

  const hasPeersOrTopBrands =
    (entity.peers?.length ?? 0) > 0 ||
    coMentionItems.length > 0 ||
    (matrix?.rows?.some((r) => r.id !== entity.id) ?? false);

  if (actions.length <= 1 && hasPeersOrTopBrands) {
    addUniqueAction(
      '같은 업종 상위 가게와 소개 문구·리뷰 키워드를 나란히 비교해 빠진 표현을 점검해 보세요.'
    );
  }

  if (actions.length < 3) {
    addUniqueAction(
      '이번 주는 유지입니다. 다음 주 같은 자리에서 변화만 확인하세요.'
    );
  }

  // 7. Meta & Notices
  const toWeek =
    collectingFallbackWeek ||
    graph?.window?.to_week ||
    historyPoints.at(-1)?.weekStart ||
    '2026-12-13';

  const collectingNotice =
    weekStatus === 'collecting'
      ? `이번 주 집계가 아직 끝나지 않아 지난주(${toWeek}) 기준으로 보여드립니다.`
      : null;

  const partialNotice =
    partialFailedItems.length > 0
      ? `일부 항목은 지금 불러오지 못했습니다(${partialFailedItems.join(', ')}). 나머지는 정상입니다.`
      : null;

  return {
    entity: {
      id: entity.id,
      slug: entity.slug,
      name: entity.name,
      website: entity.website,
      regionName: resolveRegionName(entity.region),
      categories,
      activeCategory,
    },
    meta: {
      isMock,
      toWeek,
      weekStatus,
      collectingNotice,
      partialNotice,
      partialFailedItems,
      generatedAt: new Date().toISOString(),
    },
    summary: {
      mentionedCount,
      totalCount,
      headline,
      verdict,
      verdictTone,
      currentRank,
      prevRank,
      rankDelta,
    },
    surfaces,
    coMentions: {
      title: '같은 질문에서 함께 불린 가게',
      items: coMentionItems,
      insight: coMentionInsight,
    },
    history: {
      title: '최근 4주 순위',
      points: historyPoints,
      hasEnoughData,
      insufficientDataNotice,
      methodologyBreakNotice:
        '※ 이 주부터 집계 방식이 바뀌어 앞 구간과 직접 비교할 수 없습니다',
    },
    actions: actions.slice(0, 3),
    sources,
    sourceGap,
    questionBreakdown,
    certificate,
    footerText: `측정 주 ${toWeek} · 출처: GenRank.com`,
  };
}
