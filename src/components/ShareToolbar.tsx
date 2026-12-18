'use client';

import Link from 'next/link';
import { useState } from 'react';

interface ShareToolbarProps {
  sharePath: string;
}

export function ShareToolbar({ sharePath }: ShareToolbarProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      const fullUrl =
        typeof window !== 'undefined'
          ? `${window.location.origin}${sharePath}`
          : sharePath;
      await navigator.clipboard.writeText(fullUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="print-hidden mx-auto mb-4 flex w-full max-w-[820px] flex-wrap items-center justify-between gap-2 border border-stone-300 bg-white px-4 py-2.5">
      <Link
        href="/"
        className="text-xs font-bold text-zinc-800 underline-offset-4 hover:underline sm:text-sm"
      >
        ← 다른 가게 조회하기
      </Link>

      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={handleCopy}
          className="cursor-pointer border border-zinc-900 bg-white px-3 py-1.5 text-xs font-bold text-zinc-900 transition hover:bg-stone-100"
        >
          {copied ? '링크 복사됨 ✓' : '공유 링크 복사'}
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
  );
}
