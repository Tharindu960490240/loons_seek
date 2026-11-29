import { serverApi, type Category, type Job, type Paged } from '@/lib/api';
import HomeView from './HomeView';

export const dynamic = 'force-dynamic';

export default async function HomePage() {
  const [stats, categories, jobs, companies] = await Promise.all([
    serverApi<{ jobs: number; companies: number; seekers: number }>('/meta/stats'),
    serverApi<Category[]>('/meta/categories'),
    serverApi<Paged<Job>>('/jobs?pageSize=6'),
    serverApi<any[]>('/companies'),
  ]);
  return <HomeView stats={stats} categories={categories ?? []} jobs={jobs?.items ?? []} companies={companies ?? []} />;
}
