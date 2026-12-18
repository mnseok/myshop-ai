import type { CertificateSummary, ShopReport } from './types';

export function needsReportHydration(report: Partial<ShopReport> | null | undefined): boolean {
  if (!report) return true;
  return (
    !report.certificate ||
    !('sourceGap' in report) ||
    !Array.isArray(report.questionBreakdown)
  );
}

/**
 * Normalizes legacy persisted ShopReport JSON payloads that predate
 * certificate, sourceGap, and questionBreakdown fields so UI rendering never throws.
 */
export function normalizeLegacyReport(rawReport: ShopReport): ShopReport {
  const surfaces = Array.isArray(rawReport.surfaces) ? rawReport.surfaces : [];
  const totalModels = rawReport.summary?.totalCount ?? (surfaces.length || 6);
  const mentionedCount =
    rawReport.summary?.mentionedCount ??
    surfaces.filter((s) => Boolean(s?.mentioned)).length;
  const threshold = Math.ceil(totalModels / 2);

  const fallbackCertificate: CertificateSummary = {
    eligible: mentionedCount >= threshold,
    mentionedCount,
    totalModels,
    threshold,
    missingCountToQualify: Math.max(0, threshold - mentionedCount),
    mentionedAiNames: surfaces
      .filter((s) => Boolean(s?.mentioned))
      .map((s) => s.displayName),
  };

  return {
    ...rawReport,
    surfaces,
    actions: Array.isArray(rawReport.actions) ? rawReport.actions : [],
    sources: Array.isArray(rawReport.sources) ? rawReport.sources : [],
    sourceGap: rawReport.sourceGap ?? null,
    questionBreakdown: Array.isArray(rawReport.questionBreakdown)
      ? rawReport.questionBreakdown
      : [],
    certificate: rawReport.certificate ?? fallbackCertificate,
  };
}
