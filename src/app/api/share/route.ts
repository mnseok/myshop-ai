import { NextRequest, NextResponse } from 'next/server';
import {
  GenRankApiError,
  GenRankRateLimitError,
  getShopReport,
  RATE_LIMIT_MESSAGE,
} from '@/lib/genrank/client';
import type { ShopReport } from '@/lib/genrank/types';
import { shareStore } from '@/lib/store';

interface ShareRequestBody {
  entityId?: string;
  categoryKey?: string | null;
  report?: ShopReport;
}

export async function POST(request: NextRequest) {
  let body: ShareRequestBody;
  try {
    body = (await request.json()) as ShareRequestBody;
  } catch {
    return NextResponse.json(
      { error: '잘못된 요청 형식입니다.' },
      { status: 400 }
    );
  }

  try {
    let report = body.report;

    if (!report) {
      if (!body.entityId) {
        return NextResponse.json(
          { error: 'entityId 또는 report가 필요합니다.' },
          { status: 400 }
        );
      }
      report = await getShopReport({
        entityId: body.entityId,
        categoryKey: body.categoryKey ?? null,
      });
    }

    const saved = await shareStore.save({
      entityId: report.entity.id,
      entitySlug: report.entity.slug,
      categoryKey: report.entity.activeCategory.key,
      report,
    });

    return NextResponse.json(
      {
        id: saved.id,
        url: `/r/${saved.id}`,
        createdAt: saved.createdAt,
      },
      { status: 201 }
    );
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
      { error: '공유 링크를 생성하지 못했습니다.' },
      { status: 500 }
    );
  }
}
