import Link from 'next/link';
import { ReportView } from '@/components/ReportView';
import { ShareToolbar } from '@/components/ShareToolbar';
import { resolveSharedReport } from '@/lib/store';

export const dynamic = 'force-dynamic';

interface SharedReportPageProps {
  params: Promise<{ id: string }>;
}

export default async function SharedReportPage({ params }: SharedReportPageProps) {
  const { id } = await params;
  const record = await resolveSharedReport(id);

  if (!record) {
    return (
      <main className="flex flex-1 items-center justify-center px-4 py-12">
        <div className="w-full max-w-md border-2 border-zinc-900 bg-white p-6 text-center">
          <h1 className="text-lg font-extrabold text-zinc-950">
            리포트를 찾을 수 없습니다
          </h1>
          <p className="mt-2 text-sm text-stone-600">
            요청하신 공유 리포트가 만료되었거나 존재하지 않습니다.
          </p>
          <Link
            href="/"
            className="mt-5 inline-block bg-zinc-900 px-4 py-2 text-xs font-bold text-white hover:bg-zinc-800"
          >
            가게 검색으로 돌아가기
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="flex-1 px-4 py-6 sm:px-6 sm:py-8">
      <ShareToolbar sharePath={`/r/${record.id}`} />
      <ReportView report={record.report} sharePath={`/r/${record.id}`} />
    </main>
  );
}
