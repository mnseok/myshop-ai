'use client';

import { useState } from 'react';
import { normalizeLegacyReport } from '@/lib/genrank/normalize-report';
import type { ShopReport } from '@/lib/genrank/types';
import { CertificateView } from './CertificateView';
import { HistoryChart } from './HistoryChart';

interface ReportViewProps {
  report: ShopReport;
  sharePath?: string | null;
}

export function ReportView({ report: rawReport, sharePath }: ReportViewProps) {
  const report = normalizeLegacyReport(rawReport);
  const [activeTab, setActiveTab] = useState<'diagnosis' | 'certificate'>('diagnosis');

  const verdictStyles = {
    good: 'border-emerald-700 bg-emerald-50 text-emerald-950',
    warn: 'border-amber-700 bg-amber-50 text-amber-950',
    urgent: 'border-rose-700 bg-rose-50 text-rose-950',
  }[report.summary.verdictTone];

  const questionStatusBadge = (status: 'strong' | 'weak' | 'missed', pct: number) => {
    if (status === 'strong') {
      return (
        <span className="shrink-0 border border-emerald-700 bg-emerald-50 px-1.5 py-0.5 text-[10px] font-bold text-emerald-900">
          우세 {pct}%
        </span>
      );
    }
    if (status === 'weak') {
      return (
        <span className="shrink-0 border border-amber-700 bg-amber-50 px-1.5 py-0.5 text-[10px] font-bold text-amber-900">
          약세 {pct}%
        </span>
      );
    }
    return (
      <span className="shrink-0 bg-rose-600 px-1.5 py-0.5 text-[10px] font-bold text-white">
        미언급 0%
      </span>
    );
  };

  return (
    <div className="mx-auto w-full max-w-[820px]">
      {/* 2-Tab Switcher (hidden when printing) */}
      <div
        role="tablist"
        aria-label="리포트 보기 전환"
        className="print-hidden print:hidden mb-3 grid grid-cols-2 border-2 border-zinc-900 bg-white"
      >
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'diagnosis'}
          onClick={() => setActiveTab('diagnosis')}
          className={`cursor-pointer px-4 py-2.5 text-xs font-extrabold transition sm:text-sm ${
            activeTab === 'diagnosis'
              ? 'bg-zinc-900 text-white'
              : 'bg-white text-zinc-800 hover:bg-stone-100'
          }`}
        >
          사장님 진단 처방전
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'certificate'}
          onClick={() => setActiveTab('certificate')}
          className={`cursor-pointer border-l-2 border-zinc-900 px-4 py-2.5 text-xs font-extrabold transition sm:text-sm ${
            activeTab === 'certificate'
              ? 'bg-zinc-900 text-white'
              : 'bg-white text-zinc-800 hover:bg-stone-100'
          }`}
        >
          매장 부착용 AI 인증서
          {!report.certificate.eligible && (
            <span className="ml-1.5 border border-rose-400 bg-rose-50 px-1.5 py-0.5 text-[10px] font-bold text-rose-800">
              기준 미달
            </span>
          )}
        </button>
      </div>

      {activeTab === 'certificate' ? (
        <CertificateView
          report={report}
          sharePath={sharePath}
          onSwitchToDiagnosis={() => setActiveTab('diagnosis')}
        />
      ) : (
        <article className="report-sheet mx-auto w-full max-w-[820px] border-2 border-zinc-900 bg-white px-5 py-5 shadow-[0_8px_30px_rgba(24,24,27,0.06)] sm:px-7 sm:py-6">
          {/* Status notices (collecting / partial) */}
          {report.meta.collectingNotice && (
            <div className="mb-2.5 border border-amber-500 bg-amber-50 px-3.5 py-1.5 text-xs font-medium text-amber-900">
              {report.meta.collectingNotice}
            </div>
          )}
          {report.meta.partialNotice && (
            <div className="mb-2.5 border border-orange-500 bg-orange-50 px-3.5 py-1.5 text-xs font-medium text-orange-900">
              {report.meta.partialNotice}
            </div>
          )}

          {/* Block 1: Masthead + Headline + Verdict */}
          <header className="border-b-2 border-zinc-900 pb-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2 text-xs text-stone-600">
                <span className="bg-zinc-900 px-2 py-0.5 font-semibold text-white">
                  {report.entity.activeCategory.name}
                </span>
                {report.entity.regionName && (
                  <span className="font-medium text-stone-700">
                    {report.entity.regionName}
                  </span>
                )}
                {report.entity.website && (
                  <span className="hidden text-stone-500 sm:inline">
                    · {report.entity.website.replace(/^https?:\/\//, '')}
                  </span>
                )}
              </div>

              <div className="flex items-center gap-2">
                {report.meta.isMock && (
                  <span className="border border-amber-600 bg-amber-50 px-2 py-0.5 text-[11px] font-bold text-amber-950">
                    예시 데이터 (실제 집계 아님)
                  </span>
                )}
                <span className="border border-zinc-900 bg-stone-100 px-2.5 py-0.5 text-xs font-bold text-zinc-900">
                  AI {report.summary.totalCount}곳 중 {report.summary.mentionedCount}곳 언급
                </span>
              </div>
            </div>

            <h1 className="report-headline mt-2 text-xl font-extrabold leading-snug tracking-tight text-zinc-950 sm:text-2xl">
              {report.summary.headline}
            </h1>

            <div className={`mt-2.5 border-l-4 px-3 py-1.5 text-xs font-semibold sm:text-sm ${verdictStyles}`}>
              {report.summary.verdict}
            </div>
          </header>

          {/* Block 2: 6 AI Surface Cards */}
          <section className="report-compact-block mt-3.5 border-b border-stone-300 pb-3.5">
            <div className="mb-2 flex items-baseline justify-between">
              <h2 className="text-sm font-bold tracking-tight text-zinc-900">
                AI별 추천·언급 현황 (6개 AI)
              </h2>
              <span className="text-[11px] text-stone-500">
                누락된 AI는 강조 표시됩니다
              </span>
            </div>

            <div className="report-surface-grid grid grid-cols-1 gap-2 sm:grid-cols-2 md:grid-cols-3">
              {report.surfaces.map((surface) =>
                surface.mentioned ? (
                  <div
                    key={surface.modelId}
                    className="report-surface-card border border-stone-300 bg-stone-50/50 px-3 py-2"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-zinc-900 sm:text-sm">
                        {surface.displayName}
                      </span>
                      <span className="border border-emerald-700 bg-emerald-50 px-1.5 py-0.5 text-[10px] font-bold text-emerald-800">
                        언급됨
                      </span>
                    </div>
                    <p className="mt-1 text-[11px] font-medium leading-snug text-zinc-800 sm:text-xs">
                      {surface.lineCopy}
                    </p>
                  </div>
                ) : (
                  <div
                    key={surface.modelId}
                    className="report-surface-card border-2 border-rose-600 bg-rose-50 px-3 py-2"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-rose-950 sm:text-sm">
                        {surface.displayName}
                      </span>
                      <span className="bg-rose-600 px-1.5 py-0.5 text-[10px] font-bold text-white">
                        미언급
                      </span>
                    </div>
                    <p className="mt-1 text-[11px] font-bold leading-snug text-rose-900 sm:text-xs">
                      {surface.lineCopy}
                    </p>
                  </div>
                )
              )}
            </div>
          </section>

          {/* Block 3 & Block 4: Co-mentions (Top 3) + 4-week Rank Trend */}
          <section className="report-compact-block report-grid-2col mt-3.5 grid grid-cols-1 gap-3.5 border-b border-stone-300 pb-3.5 md:grid-cols-2">
            {/* Block 3: Co-mentions */}
            <div className="flex flex-col justify-between border border-stone-300 bg-stone-50/40 p-3">
              <div>
                <h2 className="text-sm font-bold tracking-tight text-zinc-900">
                  {report.coMentions.title}
                </h2>
                {report.coMentions.items.length > 0 ? (
                  <ul className="mt-2 space-y-1.5">
                    {report.coMentions.items.map((item, idx) => (
                      <li
                        key={item.id}
                        className="flex items-start gap-2 border-b border-stone-200 pb-1 text-xs last:border-b-0 last:pb-0"
                      >
                        <span className="mt-0.5 inline-flex h-4 w-4 shrink-0 items-center justify-center bg-zinc-800 text-[10px] font-bold text-white">
                          {idx + 1}
                        </span>
                        <span className="font-medium leading-snug text-zinc-900">
                          {item.lineCopy}
                        </span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="mt-2 text-xs text-stone-500">
                    함께 언급된 경쟁 가게 데이터를 불러오지 못했거나 아직 충분한 데이터가 없습니다.
                  </p>
                )}
              </div>

              {report.coMentions.insight && (
                <p className="mt-2.5 border-t border-stone-200 pt-2 text-[11px] font-semibold leading-snug text-zinc-800">
                  {report.coMentions.insight}
                </p>
              )}
            </div>

            {/* Block 4: 4-week Trend */}
            <div className="border border-stone-300 bg-white p-3">
              <div className="mb-1 flex items-center justify-between">
                <h2 className="text-sm font-bold tracking-tight text-zinc-900">
                  {report.history.title}
                </h2>
                <span className="text-[11px] text-stone-500">
                  위쪽일수록 높은 순위
                </span>
              </div>
              <HistoryChart
                points={report.history.points}
                hasEnoughData={report.history.hasEnoughData}
                insufficientDataNotice={report.history.insufficientDataNotice}
                methodologyBreakNotice={report.history.methodologyBreakNotice}
              />
            </div>
          </section>

          {/* Block 5a & 5b: Competitor Source Diff + Question Win/Loss Breakdown */}
          <section className="report-compact-block report-grid-2col mt-3.5 grid grid-cols-1 gap-3.5 border-b border-stone-300 pb-3.5 md:grid-cols-2">
            {/* Competitor Citation Source Diff */}
            <div className="border border-stone-300 bg-stone-50/40 p-3">
              <h2 className="text-sm font-bold tracking-tight text-zinc-900">
                우리만 빠진 인용 출처 (경쟁사 출처 차집합)
              </h2>
              {report.sourceGap ? (
                <>
                  <p className="mt-1 text-[11px] font-medium text-stone-600">
                    <strong className="text-zinc-900">{report.sourceGap.competitorName}</strong>는
                    인용되지만 우리만 빠진 출처 (공통 출처 {report.sourceGap.sharedDomainCount}곳)
                  </p>
                  {report.sourceGap.missingDomains.length > 0 ? (
                    <ul className="mt-2 space-y-1.5">
                      {report.sourceGap.missingDomains.map((gap) => (
                        <li
                          key={gap.domain}
                          className="flex items-center justify-between gap-2 border border-rose-200 bg-rose-50/70 px-2.5 py-1.5 text-xs"
                        >
                          <span className="font-mono font-bold text-rose-950">
                            {gap.domain}
                          </span>
                          <span className="shrink-0 text-[11px] font-semibold text-rose-900">
                            {gap.surfaces}개 AI · {gap.answers}개 답변
                          </span>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="mt-2 text-xs text-stone-600">
                      상위 경쟁사와 비교해 누락된 핵심 인용 출처가 없습니다.
                    </p>
                  )}
                </>
              ) : (
                <p className="mt-2 text-xs text-stone-500">
                  경쟁사 출처 비교 데이터를 불러오지 못했습니다.
                </p>
              )}
            </div>

            {/* Question Win/Loss Breakdown */}
            <div className="border border-stone-300 bg-white p-3">
              <h2 className="text-sm font-bold tracking-tight text-zinc-900">
                손님이 실제로 물어본 질문별 승패
              </h2>
              {report.questionBreakdown.length > 0 ? (
                <ul className="mt-2 space-y-1.5">
                  {report.questionBreakdown.map((q) => (
                    <li
                      key={q.slug}
                      className="flex items-center justify-between gap-2 border-b border-stone-200 pb-1.5 text-xs last:border-b-0 last:pb-0"
                    >
                      <span className="line-clamp-1 font-medium text-zinc-900">
                        {q.text}
                      </span>
                      <div className="flex shrink-0 items-center gap-1.5">
                        {q.meanRank !== null && (
                          <span className="text-[10px] font-semibold text-stone-500">
                            평균 {Number.isInteger(q.meanRank) ? q.meanRank : q.meanRank.toFixed(1)}위
                          </span>
                        )}
                        {questionStatusBadge(q.status, q.inclusionRatePct)}
                      </div>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-2 text-xs text-stone-500">
                  질문별 세부 데이터를 불러오지 못했습니다.
                </p>
              )}
            </div>
          </section>

          {/* Block 6: Next Week 3 Actions */}
          <section className="report-compact-block mt-3.5">
            <h2 className="mb-2 text-sm font-bold tracking-tight text-zinc-900">
              다음 주에 할 일 {report.actions.length}가지
            </h2>
            <ol className="space-y-1.5">
              {report.actions.map((action, idx) => (
                <li
                  key={idx}
                  className="report-action-item flex items-start gap-2.5 border border-stone-300 bg-stone-50/60 px-3 py-2 text-xs leading-snug text-zinc-900"
                >
                  <span className="inline-flex h-4 w-4 shrink-0 items-center justify-center bg-zinc-900 font-mono text-[10px] font-bold text-white">
                    0{idx + 1}
                  </span>
                  <span className="font-medium">{action}</span>
                </li>
              ))}
            </ol>
          </section>

          {/* Fixed Footer */}
          <footer className="mt-3.5 flex flex-wrap items-center justify-between gap-2 border-t-2 border-zinc-900 pt-2 text-xs font-semibold text-stone-600 print:mt-2 print:pt-1.5">
            <span>{report.footerText}</span>
            <span className="text-[11px] font-normal text-stone-500">
              우리 가게, AI는 몇 등으로 말하나 (myshop-ai)
            </span>
          </footer>
        </article>
      )}
    </div>
  );
}
