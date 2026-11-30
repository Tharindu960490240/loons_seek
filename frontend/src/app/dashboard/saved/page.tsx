'use client';
import { useEffect, useState } from 'react';
import { Grid, Skeleton } from '@mui/material';
import { api, type Job } from '@/lib/api';
import JobCard from '@/components/JobCard';
import { EmptyState } from '@/components/ui';
import { useI18n } from '@/lib/i18n';

export default function SavedPage() {
  const { t } = useI18n();
  const [jobs, setJobs] = useState<Job[] | null>(null);
  useEffect(() => {
    api<Job[]>('/jobs/saved/list').then(setJobs).catch(() => setJobs([]));
  }, []);
  if (!jobs) return <Skeleton variant="rounded" height={160} sx={{ borderRadius: '16px' }} />;
  if (!jobs.length) return <EmptyState title={t('dash.empty')} action={{ href: '/jobs', label: t('dash.findJobs') }} />;
  return (
    <Grid container spacing={2}>
      {jobs.map((j) => <Grid key={j.id} size={{ xs: 12, md: 6 }}><JobCard job={j} /></Grid>)}
    </Grid>
  );
}
