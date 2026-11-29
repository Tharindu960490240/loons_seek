import { Suspense } from 'react';
import type { Metadata } from 'next';
import JobsView from './JobsView';
import Loader from '@/components/Loader';

export const metadata: Metadata = { title: 'Search jobs in Sri Lanka' };

export default function JobsPage() {
  return (
    <Suspense fallback={<Loader />}>
      <JobsView />
    </Suspense>
  );
}
