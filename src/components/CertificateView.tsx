'use client';

import QRCode from 'qrcode';
import { normalizeLegacyReport } from '@/lib/genrank/normalize-report';
import type { ShopReport } from '@/lib/genrank/types';

interface CertificateViewProps {
  report: ShopReport;
  sharePath?: string | null;
  onSwitchToDiagnosis?: () => void;
}

function buildFallbackSharePath(report: ShopReport): string {
  const isDefaultCat =
    report.entity.categories[0]?.key === report.entity.activeCategory.key;
  const safeSlug = encodeURIComponent(report.entity.slug);
  if (isDefaultCat) {
    return `/r/${safeSlug}`;
  }
  return `/r/${safeSlug}--${encodeURIComponent(report.entity.activeCategory.key)}`;
}

function createQrSvgPath(value: string): { size: number; path: string } {
  const qr = QRCode.create(value, { errorCorrectionLevel: 'M' });
  const modules = qr.modules;
  const size = modules.size;
  const parts: string[] = [];

  for (let row = 0; row < size; row += 1) {
    for (let col = 0; col < size; col += 1) {
      if (modules.get(row, col)) {
        parts.push(`M${col} ${row}h1v1h-1z`);
      }
    }
  }

  return { size, path: parts.join('') };
}

export function CertificateView({
  report: rawReport,
  sharePath,
  onSwitchToDiagnosis,
}: CertificateViewProps) {
  const report = normalizeLegacyReport(rawReport);
  const resolvedPath = sharePath || buildFallbackSharePath(report);
  const configuredOrigin = process.env.NEXT_PUBLIC_APP_URL?.trim().replace(/\/+$/, '');
  const origin =
    configuredOrigin ||
    (typeof window !== 'undefined' ? window.location.origin : '');
  const verificationUrl = origin ? `${origin}${resolvedPath}` : resolvedPath;

  if (!report.certificate.eligible) {
    return (
      <article className="report-sheet mx-auto w-full max-w-[820px] border-2 border-zinc-900 bg-white px-6 py-8 shadow-[0_8px_30px_rgba(24,24,27,0.06)]">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-stone-200 pb-4">
          <div>
            <p className="text-xs font-bold tracking-wider text-stone-500">
              매장 부착용 AI 인증서
            </p>
            <h2 className="mt-1 text-xl font-extrabold text-zinc-950">
              {report.entity.name}
            </h2>
          </div>
          {report.meta.isMock && (
            <span className="border border-amber-600 bg-amber-50 px-2.5 py-0.5 text-[11px] font-bold text-amber-950">
              예시 데이터 (실제 집계 아님)
            </span>
          )}
        </div>

        <div className="mt-6 border-2 border-dashed border-rose-500 bg-rose-50/70 px-5 py-6 text-center">
          <p className="inline-block bg-rose-600 px-2.5 py-0.5 text-[11px] font-bold text-white">
            발급 기준 미달
          </p>
          <h3 className="mt-3 text-lg font-extrabold text-rose-950 sm:text-xl">
            인증서 발급까지 AI {report.certificate.missingCountToQualify}곳 더 언급되어야 합니다
          </h3>
          <p className="mt-2 text-sm font-medium text-rose-900">
            기준: {report.certificate.totalModels}곳 중 {report.certificate.threshold}곳 이상 언급
            (현재 {report.certificate.mentionedCount}곳 언급)
          </p>

          {report.certificate.mentionedAiNames.length > 0 && (
            <div className="mt-4 flex flex-wrap items-center justify-center gap-1.5">
              <span className="text-xs font-semibold text-stone-600">현재 언급 AI:</span>
              {report.certificate.mentionedAiNames.map((name) => (
                <span
                  key={name}
                  className="border border-stone-300 bg-white px-2 py-0.5 text-xs font-bold text-zinc-800"
                >
                  {name}
                </span>
              ))}
            </div>
          )}

          {onSwitchToDiagnosis && (
            <button
              type="button"
              onClick={onSwitchToDiagnosis}
              className="print-hidden mt-6 cursor-pointer bg-zinc-900 px-5 py-2.5 text-xs font-bold text-white transition hover:bg-zinc-800"
            >
              사장님 진단 처방전에서 빠진 출처 확인하기 →
            </button>
          )}
        </div>

        <footer className="mt-6 flex flex-wrap items-center justify-between gap-2 border-t border-stone-300 pt-3 text-xs font-semibold text-stone-600">
          <span>측정 주 {report.meta.toWeek} · 데이터 출처: GenRank.com</span>
          <span>myshop-ai</span>
        </footer>
      </article>
    );
  }

  const qrSvg = createQrSvgPath(verificationUrl);

  return (
    <article className="report-sheet certificate-sheet mx-auto w-full max-w-[820px] border-[3px] border-zinc-900 bg-white p-5 shadow-[0_8px_30px_rgba(24,24,27,0.06)] sm:p-8">
      <div className="border border-zinc-800 px-5 py-6 sm:px-8 sm:py-8">
        {/* Top bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-zinc-900 pb-4">
          <div>
            <p className="text-[11px] font-bold tracking-[0.2em] text-stone-500">
              AI RECOMMENDATION CERTIFICATE
            </p>
            <h2 className="mt-1 text-2xl font-extrabold tracking-tight text-zinc-950 sm:text-3xl">
              AI 추천 가게 확인서
            </h2>
          </div>

          <div className="flex flex-col items-end gap-1.5">
            {report.meta.isMock && (
              <span className="border border-amber-600 bg-amber-50 px-2.5 py-0.5 text-[11px] font-bold text-amber-950">
                예시 데이터 (실제 집계 아님)
              </span>
            )}
            <span className="bg-zinc-900 px-3 py-1 text-xs font-bold text-white">
              {report.entity.activeCategory.name}
            </span>
          </div>
        </div>

        {/* Shop Identity & Verified Count */}
        <div className="mt-6 text-center">
          {report.entity.regionName && (
            <p className="text-sm font-semibold text-stone-600">
              {report.entity.regionName}
            </p>
          )}
          <h3 className="mt-1.5 text-3xl font-black tracking-tight text-zinc-950 sm:text-4xl">
            {report.entity.name}
          </h3>

          <div className="mt-5 inline-flex flex-wrap items-center justify-center gap-2 border-2 border-zinc-900 bg-stone-50 px-5 py-3">
            <span className="text-base font-extrabold text-zinc-950 sm:text-lg">
              주요 AI {report.certificate.totalModels}곳 중{' '}
              <span className="text-emerald-800">{report.certificate.mentionedCount}곳</span>{' '}
              추천 확인
            </span>
            {report.summary.currentRank !== null && (
              <span className="border-l border-stone-400 pl-2.5 text-sm font-bold text-zinc-800">
                업종 순위 {report.summary.currentRank}위
              </span>
            )}
          </div>
        </div>

        {/* Mentioning AI Badges */}
        <div className="mt-6 border-y border-stone-300 py-5">
          <p className="mb-3 text-center text-xs font-bold text-stone-600">
            이번 주 실제 답변에서 이 가게를 추천한 AI
          </p>
          <div className="flex flex-wrap items-center justify-center gap-2">
            {report.certificate.mentionedAiNames.map((aiName) => (
              <span
                key={aiName}
                className="border border-emerald-700 bg-emerald-50 px-3 py-1.5 text-xs font-bold text-emerald-950 sm:text-sm"
              >
                ✓ {aiName}
              </span>
            ))}
          </div>
        </div>

        {/* Real Scannable QR Verification Block */}
        <div className="mt-6 flex flex-col items-center justify-between gap-4 border border-stone-300 bg-stone-50/70 p-4 sm:flex-row sm:px-6">
          <div className="text-center sm:text-left">
            <p className="text-xs font-bold text-zinc-900">
              QR 코드로 실시간 검증 리포트 확인
            </p>
            <p className="mt-1 text-xs leading-relaxed text-stone-600">
              매장 입구·카운터·안내문에 부착해 손님이 직접 AI 추천 결과를 확인할 수 있습니다.
            </p>
            <p className="mt-2 break-all font-mono text-[11px] font-semibold text-zinc-700">
              {verificationUrl}
            </p>
          </div>

          <div className="shrink-0 border-2 border-zinc-900 bg-white p-2">
            <svg
              width={108}
              height={108}
              viewBox={`-2 -2 ${qrSvg.size + 4} ${qrSvg.size + 4}`}
              role="img"
              aria-label={`${report.entity.name} AI 추천 확인서 검증 QR 코드`}
            >
              <rect
                x={-2}
                y={-2}
                width={qrSvg.size + 4}
                height={qrSvg.size + 4}
                fill="#ffffff"
              />
              <path d={qrSvg.path} fill="#18181b" />
            </svg>
          </div>
        </div>

        {/* Fixed Attribution Footer */}
        <footer className="mt-6 flex flex-wrap items-center justify-between gap-2 border-t-2 border-zinc-900 pt-3 text-xs font-bold text-stone-700">
          <span>측정 주 {report.meta.toWeek} · 데이터 출처: GenRank.com</span>
          <span className="font-normal text-stone-500">
            우리 가게, AI는 몇 등으로 말하나 (myshop-ai)
          </span>
        </footer>
      </div>
    </article>
  );
}
