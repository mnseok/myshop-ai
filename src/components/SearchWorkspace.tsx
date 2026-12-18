'use client';

import Link from 'next/link';
import { useState } from 'react';
import type { SearchApiResult, ShopReport } from '@/lib/genrank/types';
import { ReportView } from './ReportView';

const EXAMPLE_CHIPS = [
  { label: '송도 미소치과', query: '송도 미소치과' },
  { label: '강남 원더헤어', query: '강남 원더헤어' },
  { label: '연수 바른정형외과', query: '연수 바른정형외과' },
  { label: '미등록 가게 예시', query: '미등록 가게 예시' },
];

interface SearchWorkspaceProps {
  isMockMode: boolean;
}

export function SearchWorkspace({ isMockMode }: SearchWorkspaceProps) {
  const [query, setQuery] = useState('');
  const [searching, setSearching] = useState(false);
  const [searchResult, setSearchResult] = useState<SearchApiResult | null>(null);
  const [searchError, setSearchError] = useState<string | null>(null);

  const [selectedEntityId, setSelectedEntityId] = useState<string | null>(null);
  const [loadingReport, setLoadingReport] = useState(false);
  const [report, setReport] = useState<ShopReport | null>(null);
  const [reportError, setReportError] = useState<string | null>(null);

  const [sharing, setSharing] = useState(false);
  const [shareUrl, setShareUrl] = useState<string | null>(null);
  const [copiedShare, setCopiedShare] = useState(false);

  const loadReport = async (entityId: string, categoryKey?: string | null) => {
    setSelectedEntityId(entityId);
    setLoadingReport(true);
    setReportError(null);
    setShareUrl(null);
    setCopiedShare(false);

    try {
      const params = new URLSearchParams({ entityId });
      if (categoryKey) {
        params.set('categoryKey', categoryKey);
      }
      const res = await fetch(`/api/report?${params.toString()}`);
      const data = await res.json();
      if (!res.ok) {
        setReport(null);
        setReportError(data.error ?? '리포트를 불러오지 못했습니다.');
        return;
      }
      setReport(data.report as ShopReport);
    } catch {
      setReport(null);
      setReportError('네트워크 오류로 리포트를 불러오지 못했습니다.');
    } finally {
      setLoadingReport(false);
    }
  };

  const runSearch = async (searchTerm: string, autoLoadSingleMatch = false) => {
    const trimmed = searchTerm.trim();
    if (!trimmed) {
      setSearchError('가게 이름 또는 업종을 입력해 주세요.');
      return;
    }

    setSearching(true);
    setSearchError(null);
    setReportError(null);

    try {
      const res = await fetch(`/api/search?q=${encodeURIComponent(trimmed)}`);
      const data = await res.json();
      if (!res.ok) {
        setSearchResult(null);
        setSearchError(data.error ?? '검색 중 오류가 발생했습니다.');
        return;
      }

      const result = data as SearchApiResult;
      setSearchResult(result);

      if (result.entities.length === 0) {
        setSelectedEntityId(null);
        setReport(null);
      } else if (autoLoadSingleMatch && result.entities.length === 1) {
        await loadReport(result.entities[0].id);
      }
    } catch {
      setSearchResult(null);
      setSearchError('네트워크 오류로 검색에 실패했습니다.');
    } finally {
      setSearching(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void runSearch(query, false);
  };

  const handleChipClick = (chipQuery: string) => {
    setQuery(chipQuery);
    void runSearch(chipQuery, true);
  };

  const handleCategorySwitch = (categoryKey: string) => {
    if (!report) return;
    void loadReport(report.entity.id, categoryKey);
  };

  const handleCreateShareLink = async () => {
    if (!report) return;
    setSharing(true);
    setCopiedShare(false);

    try {
      const res = await fetch('/api/share', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          entityId: report.entity.id,
          categoryKey: report.entity.activeCategory.key,
          report,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setReportError(data.error ?? '공유 링크를 생성하지 못했습니다.');
        return;
      }
      const path = data.url as string;
      setShareUrl(path);
      if (typeof window !== 'undefined' && navigator.clipboard) {
        await navigator.clipboard.writeText(`${window.location.origin}${path}`);
        setCopiedShare(true);
        setTimeout(() => setCopiedShare(false), 3000);
      }
    } catch {
      setReportError('공유 링크 생성 중 오류가 발생했습니다.');
    } finally {
      setSharing(false);
    }
  };

  return (
    <div className="mx-auto w-full max-w-[820px]">
      {/* Masthead & Search Chrome (hidden when printing) */}
      <section className="print-hidden border-2 border-zinc-900 bg-white px-5 py-5 shadow-[0_4px_20px_rgba(24,24,27,0.04)] sm:px-7 sm:py-6">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-stone-200 pb-3">
          <div>
            <p className="text-[11px] font-bold tracking-wider text-stone-500">
              AI 추천 현황 A4 1장 리포트
            </p>
            <h1 className="mt-0.5 text-xl font-extrabold tracking-tight text-zinc-950 sm:text-2xl">
              우리 가게, AI는 몇 등으로 말하나
            </h1>
          </div>
        </div>

        {isMockMode && (
          <div className="mt-3 border border-amber-400 bg-amber-50 px-3.5 py-2 text-xs font-semibold text-amber-950">
            예시 데이터 (실제 집계 아님) — 12/21 GenRank API 키 연동 전 미리보기 모드입니다.
          </div>
        )}

        <p className="mt-3 text-sm leading-relaxed text-stone-700">
          가게 이름 한 번으로 ChatGPT·네이버 AI 브리핑·네이버 AI탭·Claude·Gemini·구글 AI 개요 6곳 중
          어디서 언급되고 어디서 빠지는지 바로 확인하세요.
        </p>

        <details className="print-hidden print:hidden mt-2.5 border border-stone-200 bg-stone-50/70 px-3.5 py-2 text-xs text-stone-700">
          <summary className="cursor-pointer font-semibold text-zinc-800 select-none">
            왜 이 리포트인가
          </summary>
          <p className="mt-1.5 leading-relaxed text-stone-600">
            AI 노출을 추적하는 도구는 이미 여럿 있습니다. 대부분 마케터용 대시보드이고 월 구독입니다.
            이 서비스는 GenRank 주간 인덱스를 사장님 언어로 번역해, 가게 이름 하나로 A4 한 장에
            두 가지를 바로 남깁니다.
          </p>
          <ul className="mt-1.5 list-disc space-y-1 pl-4 leading-relaxed text-stone-600">
            <li>
              <strong className="text-zinc-800">경쟁사 인용 출처 차집합 &amp; 질문별 승패</strong>:
              경쟁사만 인용되는 출처 도메인을 교차 계산해 이번 주 뚫어야 할 출처를 바로 제시합니다.
            </li>
            <li>
              <strong className="text-zinc-800">매장 부착용 AI 추천 인증서</strong>:
              상위 언급 가게는 GenRank 검증 링크·QR이 담긴 A4 인증서로 바로 홍보에 활용할 수 있습니다.
            </li>
          </ul>
        </details>

        <form onSubmit={handleSubmit} className="mt-4 flex flex-col gap-2 sm:flex-row">
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="가게 이름 또는 업종 (예: 송도 미소치과)"
            aria-label="가게 이름 또는 업종"
            className="flex-1 border-2 border-zinc-900 bg-stone-50 px-3.5 py-2.5 text-sm font-medium text-zinc-900 placeholder:text-stone-400 focus:bg-white focus:outline-none"
          />
          <button
            type="submit"
            disabled={searching}
            className="cursor-pointer bg-zinc-900 px-6 py-2.5 text-sm font-bold text-white transition hover:bg-zinc-800 disabled:opacity-60"
          >
            {searching ? '조회 중...' : '조회하기'}
          </button>
        </form>

        {/* Example chips */}
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <span className="text-xs font-semibold text-stone-500">바로 체험:</span>
          {EXAMPLE_CHIPS.map((chip) => (
            <button
              key={chip.label}
              type="button"
              onClick={() => handleChipClick(chip.query)}
              className="cursor-pointer border border-stone-300 bg-stone-100 px-2.5 py-1 text-xs font-semibold text-zinc-800 transition hover:border-zinc-900 hover:bg-white"
            >
              {chip.label}
            </button>
          ))}
        </div>

        {searchError && (
          <div className="mt-4 border border-rose-400 bg-rose-50 px-3.5 py-2.5 text-xs font-semibold text-rose-900">
            {searchError}
          </div>
        )}

        {/* Candidate Cards */}
        {searchResult && searchResult.entities.length > 0 && (
          <div className="mt-5 border-t border-stone-200 pt-4">
            <p className="mb-2.5 text-xs font-bold text-stone-600">
              검색 결과 {searchResult.entities.length}건 · 가게를 선택하면 아래에 리포트가 열립니다
            </p>
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {searchResult.entities.map((entity) => {
                const isSelected = selectedEntityId === entity.id;
                const mentionPct = Math.round(entity.score_summary.inclusion_rate_4w * 100);
                return (
                  <button
                    key={entity.id}
                    type="button"
                    onClick={() => void loadReport(entity.id)}
                    className={`cursor-pointer border p-3.5 text-left transition ${
                      isSelected
                        ? 'border-2 border-zinc-900 bg-stone-100'
                        : 'border-stone-300 bg-white hover:border-zinc-900'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="text-sm font-extrabold text-zinc-950">
                          {entity.name}
                        </div>
                        <div className="mt-0.5 text-xs text-stone-600">
                          {entity.resolvedCategories.map((c) => c.name).join(' · ')}
                        </div>
                      </div>
                      <span className="shrink-0 border border-stone-300 bg-stone-50 px-2 py-0.5 text-[11px] font-bold text-zinc-800">
                        4주 포함률 {mentionPct}%
                      </span>
                    </div>
                    <div className="mt-2 flex items-center justify-between text-[11px] text-stone-500">
                      <span>질문 {entity.score_summary.questions}개 기준</span>
                      <span className="font-bold text-zinc-900">
                        {isSelected ? '선택됨 ✓' : '리포트 보기 →'}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* 0-Result Fallback State */}
        {searchResult && searchResult.entities.length === 0 && (
          <div className="mt-5 border-t border-stone-200 pt-4">
            <div className="border-l-4 border-zinc-900 bg-stone-100 px-4 py-3 text-sm font-semibold leading-relaxed text-zinc-900">
              {searchResult.emptyNotice}
            </div>

            {searchResult.fallbackTopBrands.length > 0 && (
              <div className="mt-3">
                <p className="mb-2 text-xs font-bold text-stone-600">
                  {searchResult.fallbackCategory?.name ?? '동종 업종'} AI 추천 TOP 3
                </p>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                  {searchResult.fallbackTopBrands.map((brand) => (
                    <div
                      key={brand.id}
                      className="border border-stone-300 bg-stone-50 px-3 py-2.5"
                    >
                      <div className="flex items-center justify-between">
                        <span className="bg-zinc-900 px-1.5 py-0.5 font-mono text-[11px] font-bold text-white">
                          {brand.rank}위
                        </span>
                        {brand.inclusion_rate_4w !== undefined && (
                          <span className="text-[11px] font-semibold text-stone-600">
                            언급률 {Math.round(brand.inclusion_rate_4w * 100)}%
                          </span>
                        )}
                      </div>
                      <div className="mt-1.5 text-sm font-bold text-zinc-950">
                        {brand.name}
                      </div>
                      {brand.region && (
                        <div className="mt-0.5 text-[11px] text-stone-500">
                          {brand.region}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </section>

      {/* Loading / Report Error */}
      {loadingReport && (
        <div className="print-hidden mt-5 border border-stone-300 bg-white px-5 py-8 text-center text-sm font-semibold text-stone-600">
          6개 AI 리포트를 정리하고 있습니다...
        </div>
      )}

      {reportError && !loadingReport && (
        <div className="print-hidden mt-5 border-2 border-rose-600 bg-rose-50 px-5 py-4 text-sm font-semibold text-rose-900">
          {reportError}
        </div>
      )}

      {/* Loaded Report + Toolbar */}
      {report && !loadingReport && (
        <div className="mt-5">
          {/* Toolbar (hidden in print) */}
          <div className="print-hidden mb-3 flex flex-wrap items-center justify-between gap-2 border border-stone-300 bg-white px-4 py-2.5">
            <div className="flex flex-wrap items-center gap-2">
              {report.entity.categories.length > 1 ? (
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-xs font-bold text-stone-600">
                    다른 분류: {report.entity.categories.length}개
                  </span>
                  {report.entity.categories.map((cat) => {
                    const active = cat.key === report.entity.activeCategory.key;
                    return (
                      <button
                        key={cat.key}
                        type="button"
                        onClick={() => handleCategorySwitch(cat.key)}
                        className={`cursor-pointer border px-2.5 py-1 text-xs font-bold transition ${
                          active
                            ? 'border-zinc-900 bg-zinc-900 text-white'
                            : 'border-stone-300 bg-stone-50 text-zinc-800 hover:border-zinc-900'
                        }`}
                      >
                        {cat.name}
                      </button>
                    );
                  })}
                </div>
              ) : (
                <span className="text-xs font-semibold text-stone-600">
                  분류: {report.entity.activeCategory.name}
                </span>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={sharing}
                onClick={() => void handleCreateShareLink()}
                className="cursor-pointer border border-zinc-900 bg-white px-3 py-1.5 text-xs font-bold text-zinc-900 transition hover:bg-stone-100 disabled:opacity-60"
              >
                {copiedShare
                  ? '공유 링크 복사됨 ✓'
                  : sharing
                    ? '생성 중...'
                    : '공유 링크 복사'}
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="cursor-pointer bg-zinc-900 px-3.5 py-1.5 text-xs font-bold text-white transition hover:bg-zinc-800"
              >
                PDF 1장 인쇄/저장
              </button>
            </div>
          </div>

          {shareUrl && (
            <div className="print-hidden mb-3 flex flex-wrap items-center justify-between gap-2 border border-emerald-700 bg-emerald-50 px-4 py-2 text-xs font-medium text-emerald-950">
              <span>
                공유 리포트가 준비되었습니다:{' '}
                <Link href={shareUrl} className="font-bold underline">
                  {shareUrl}
                </Link>
              </span>
              <Link
                href={shareUrl}
                className="font-bold text-emerald-900 underline-offset-4 hover:underline"
              >
                새 페이지에서 열기 →
              </Link>
            </div>
          )}

          <ReportView report={report} sharePath={shareUrl} />
        </div>
      )}
    </div>
  );
}
