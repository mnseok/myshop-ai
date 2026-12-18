import { NextRequest, NextResponse } from 'next/server';
import {
  GenRankApiError,
  GenRankRateLimitError,
  RATE_LIMIT_MESSAGE,
  searchEntities,
} from '@/lib/genrank/client';

export async function GET(request: NextRequest) {
  const q = request.nextUrl.searchParams.get('q') ?? '';

  try {
    const result = await searchEntities(q);
    return NextResponse.json(result, { status: 200 });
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
      { error: '검색 중 오류가 발생했습니다. 잠시 후 다시 시도해 주세요.', code: 'UNKNOWN' },
      { status: 500 }
    );
  }
}
