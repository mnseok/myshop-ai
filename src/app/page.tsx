import { SearchWorkspace } from '@/components/SearchWorkspace';
import { isUsingMockData } from '@/lib/genrank/client';

export const dynamic = 'force-dynamic';

export default function HomePage() {
  const isMockMode = isUsingMockData();

  return (
    <main className="flex-1 px-4 py-6 sm:px-6 sm:py-8">
      <SearchWorkspace isMockMode={isMockMode} />
    </main>
  );
}
