import type { HistoryPoint } from '@/lib/genrank/types';

interface HistoryChartProps {
  points: HistoryPoint[];
  hasEnoughData: boolean;
  insufficientDataNotice: string | null;
  methodologyBreakNotice: string;
}

export function HistoryChart({
  points,
  hasEnoughData,
  insufficientDataNotice,
  methodologyBreakNotice,
}: HistoryChartProps) {
  if (!hasEnoughData) {
    return (
      <div className="flex min-h-[126px] items-center justify-center border border-dashed border-stone-300 bg-stone-50/70 px-4 py-5 text-center text-sm text-stone-600">
        {insufficientDataNotice ?? '아직 4주가 쌓이지 않았습니다. 다음 주부터 변화가 보입니다.'}
      </div>
    );
  }

  const rankedPoints = points.filter((p) => p.rank !== null);
  if (rankedPoints.length === 0) {
    return (
      <div className="flex min-h-[126px] items-center justify-center border border-dashed border-stone-300 bg-stone-50/70 px-4 py-5 text-center text-sm text-stone-600">
        최근 4주 동안 상위 순위권 진입 기록이 없습니다.
      </div>
    );
  }

  const width = 360;
  const height = 128;
  const padLeft = 34;
  const padRight = 22;
  const padTop = 20;
  const padBottom = 26;

  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;

  const ranks = rankedPoints.map((p) => p.rank as number);
  const minRank = Math.min(1, ...ranks);
  const maxRank = Math.max(...ranks, minRank + 3);

  const getX = (index: number) => {
    if (points.length === 1) return padLeft + plotW / 2;
    return padLeft + (index / (points.length - 1)) * plotW;
  };

  // Lower rank number (1위) is higher on Y-axis (smaller SVG y)
  const getY = (rank: number) => {
    const ratio = (rank - minRank) / Math.max(1, maxRank - minRank);
    return padTop + ratio * plotH;
  };

  // Build disconnected SVG path segments when rank is null OR methodology major version changes
  const segments: Array<Array<{ x: number; y: number; rank: number; idx: number }>> = [];
  let currentSegment: Array<{ x: number; y: number; rank: number; idx: number }> = [];

  points.forEach((pt, idx) => {
    if (pt.rank === null) {
      if (currentSegment.length > 0) {
        segments.push(currentSegment);
        currentSegment = [];
      }
      return;
    }

    const coord = { x: getX(idx), y: getY(pt.rank), rank: pt.rank, idx };
    if (pt.methodologyChangedFromPrev && currentSegment.length > 0) {
      segments.push(currentSegment);
      currentSegment = [coord];
    } else {
      currentSegment.push(coord);
    }
  });
  if (currentSegment.length > 0) {
    segments.push(currentSegment);
  }

  const hasMethodologyBreak = points.some((p) => p.methodologyChangedFromPrev);
  const midRank = Math.round((minRank + maxRank) / 2);
  const yTicks = Array.from(new Set([minRank, midRank, maxRank]));

  return (
    <div>
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="h-[128px] w-full overflow-visible"
        role="img"
        aria-label="최근 4주 AI 추천 순위 변화 차트"
      >
        {/* Horizontal grid lines */}
        {yTicks.map((tick) => {
          const y = getY(tick);
          return (
            <g key={tick}>
              <line
                x1={padLeft}
                y1={y}
                x2={width - padRight}
                y2={y}
                stroke="#e7e5e4"
                strokeWidth="1"
              />
              <text
                x={padLeft - 6}
                y={y + 3}
                textAnchor="end"
                fontSize="10"
                fill="#78716c"
              >
                {tick}위
              </text>
            </g>
          );
        })}

        {/* Vertical break lines on methodology major version change */}
        {points.map((pt, idx) => {
          if (!pt.methodologyChangedFromPrev) return null;
          const x = idx > 0 ? (getX(idx - 1) + getX(idx)) / 2 : getX(idx);
          return (
            <g key={`break-${pt.weekStart}`}>
              <line
                x1={x}
                y1={padTop - 8}
                x2={x}
                y2={height - padBottom + 2}
                stroke="#b45309"
                strokeWidth="1.25"
                strokeDasharray="3 3"
              />
              <text
                x={x}
                y={padTop - 10}
                textAnchor="middle"
                fontSize="8.5"
                fontWeight="700"
                fill="#b45309"
              >
                집계 변경
              </text>
            </g>
          );
        })}

        {/* Disconnected line segments */}
        {segments.map((seg, segIdx) => {
          if (seg.length < 2) return null;
          const d = seg
            .map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
            .join(' ');
          return (
            <path
              key={`seg-${segIdx}`}
              d={d}
              fill="none"
              stroke="#18181b"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          );
        })}

        {/* Data points & X-axis labels */}
        {points.map((pt, idx) => {
          const x = getX(idx);
          return (
            <g key={pt.weekStart}>
              {pt.rank !== null ? (
                <>
                  <circle
                    cx={x}
                    cy={getY(pt.rank)}
                    r="4"
                    fill="#ffffff"
                    stroke="#18181b"
                    strokeWidth="2"
                  />
                  <text
                    x={x}
                    y={getY(pt.rank) - 8}
                    textAnchor="middle"
                    fontSize="10.5"
                    fontWeight="700"
                    fill="#18181b"
                  >
                    {pt.rank}위
                  </text>
                </>
              ) : (
                <text
                  x={x}
                  y={padTop + plotH / 2}
                  textAnchor="middle"
                  fontSize="9.5"
                  fill="#a8a29e"
                >
                  순위외
                </text>
              )}
              <text
                x={x}
                y={height - 6}
                textAnchor="middle"
                fontSize="10"
                fill="#57534e"
              >
                {pt.label}
              </text>
            </g>
          );
        })}
      </svg>

      {hasMethodologyBreak && (
        <p className="mt-1.5 text-[11px] font-medium text-amber-800">
          {methodologyBreakNotice}
        </p>
      )}
    </div>
  );
}
