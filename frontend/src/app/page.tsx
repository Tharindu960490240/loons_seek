import { serverApi, type Category, type Job, type Paged } from '@/lib/api';
import HomeView from './HomeView';

// Served from Vercel's cache and refreshed at most once a minute: fast for every visitor
export const revalidate = 60;

export default async function HomePage() {
  const [stats, categories, jobs, companies] = await Promise.all([
    serverApi<{ jobs: number; companies: number; seekers: number }>('/meta/stats'),
    serverApi<Category[]>('/meta/categories'),
    serverApi<Paged<Job>>('/jobs?pageSize=6'),
    serverApi<any[]>('/companies'),
  ]);
  return <HomeView stats={stats} categories={categories ?? []} jobs={jobs?.items ?? []} companies={companies ?? []} />;
}
