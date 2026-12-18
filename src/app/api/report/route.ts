import { NextRequest, NextResponse } from 'next/server';
import {
  GenRankApiError,
  GenRankRateLimitError,
  getShopReport,
  isUsingMockData,
  RATE_LIMIT_MESSAGE,
} from '@/lib/genrank/client';
import type { DemoMode } from '@/lib/genrank/types';

const ALLOWED_DEMO_MODES = new Set<DemoMode>([
  'rate_limit',
  'error',
  'collecting',
  'partial',
]);

export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const entityId = searchParams.get('entityId')?.trim();
  const categoryKey = searchParams.get('categoryKey')?.trim() || null;
  const rawDemo = searchParams.get('demo')?.trim() || null;

  if (!entityId) {
    return NextResponse.json(
      { error: 'entityId 파라미터가 필요합니다.', code: 'BAD_REQUEST' },
      { status: 400 }
    );
  }

  let demo: DemoMode | null = null;
  if (rawDemo && isUsingMockData() && ALLOWED_DEMO_MODES.has(rawDemo as DemoMode)) {
    demo = rawDemo as DemoMode;
  }

  try {
    const report = await getShopReport({
      entityId,
      categoryKey,
      demo,
    });
    return NextResponse.json({ report }, { status: 200 });
  } catch (err) {
    if (err instanceof GenRankRateLimitError) {
      return NextResponse.json(
        { error: RATE_LIMIT_MESSAGE, code: 'RATE_LIMIT' },
        { status: 429 }
      );
    }
    if (err instanceof GenRankApiError) {
      return NextResponse.json(
        { error: err.message, code: 'API_ERROR' },
        { status: err.status >= 400 ? err.status : 502 }
      );
    }
    return NextResponse.json(
      { error: '리포트를 불러오는 중 오류가 발생했습니다.', code: 'UNKNOWN' },
      { status: 500 }
    );
  }
}
