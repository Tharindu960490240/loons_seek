'use client';
import { use, useEffect, useState } from 'react';
import JobForm from '@/components/JobForm';
import { api, type Job } from '@/lib/api';
import Loader from '@/components/Loader';

export default function EditJobPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const [job, setJob] = useState<Job | null>(null);
  useEffect(() => {
    api<Job>(`/jobs/${id}`).then(setJob);
  }, [id]);
  return job ? <JobForm job={job} /> : <Loader />;
}
