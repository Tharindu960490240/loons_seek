import type { Metadata } from 'next';
import { serverApi, type Job } from '@/lib/api';
import JobDetailView from './JobDetailView';

export const dynamic = 'force-dynamic';

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const job = await serverApi<Job>(`/jobs/${id}`);
  if (!job) return { title: 'Job' };
  return {
    title: `${job.title} – ${job.company?.name} (${job.district})`,
    description: job.description.slice(0, 160),
    openGraph: { title: `${job.title} at ${job.company?.name}`, description: job.description.slice(0, 160) },
  };
}

export default async function JobPage({ params }: Props) {
  const { id } = await params;
  const job = await serverApi<Job>(`/jobs/${id}`);

  // Google for Jobs structured data
  const jsonLd = job && {
    '@context': 'https://schema.org',
    '@type': 'JobPosting',
    title: job.title,
    description: job.description,
    datePosted: job.createdAt,
    validThrough: job.expiresAt,
    employmentType: job.type,
    hiringOrganization: { '@type': 'Organization', name: job.company?.name, sameAs: job.company?.website ?? undefined },
    jobLocation: { '@type': 'Place', address: { '@type': 'PostalAddress', addressLocality: job.city ?? job.district, addressRegion: job.district, addressCountry: 'LK' } },
    ...(job.workMode === 'REMOTE' ? { jobLocationType: 'TELECOMMUTE', applicantLocationRequirements: { '@type': 'Country', name: 'Sri Lanka' } } : {}),
    ...(job.salaryMin || job.salaryMax
      ? { baseSalary: { '@type': 'MonetaryAmount', currency: 'LKR', value: { '@type': 'QuantitativeValue', minValue: job.salaryMin, maxValue: job.salaryMax, unitText: 'MONTH' } } }
      : {}),
  };

  return (
    <>
      {jsonLd && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />}
      <JobDetailView id={id} initialJob={job} />
    </>
  );
}
