'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { Alert, Box, Card, CardActionArea, Skeleton, Stack, Step, StepLabel, Stepper, Typography } from '@mui/material';
import EventAvailable from '@mui/icons-material/EventAvailableOutlined';
import dayjs from 'dayjs';
import { LK_TZ } from '@/components/Providers';
import { api, type Job } from '@/lib/api';
import { CompanyAvatar, EmptyState, StatusChip } from '@/components/ui';
import { useI18n } from '@/lib/i18n';
import { timeAgo } from '@/lib/constants';

type App = { id: string; status: string; createdAt: string; job: Job; interviewAt?: string | null; interviewLocation?: string | null; interviewNote?: string | null };
const STEPS = ['SUBMITTED', 'VIEWED', 'SHORTLISTED', 'HIRED'];

export default function ApplicationsPage() {
  const { t } = useI18n();
  const [apps, setApps] = useState<App[] | null>(null);
  useEffect(() => {
    api<App[]>('/applications/mine').then(setApps).catch(() => setApps([]));
  }, []);

  if (!apps) return <Stack spacing={2}>{[0, 1, 2].map((i) => <Skeleton key={i} variant="rounded" height={120} sx={{ borderRadius: '16px' }} />)}</Stack>;
  if (!apps.length) return <EmptyState title={t('dash.empty')} action={{ href: '/jobs', label: t('dash.findJobs') }} />;

  return (
    <Stack spacing={2}>
      {apps.map((a) => (
        <Card key={a.id}>
          <CardActionArea component={Link} href={`/jobs/${a.job.id}`} sx={{ p: 2.5 }}>
            <Stack direction={{ xs: 'column', md: 'row' }} spacing={2} sx={{ alignItems: { md: 'center' } }}>
              <Stack direction="row" spacing={2} sx={{ flex: 1, minWidth: 0 }}>
                <CompanyAvatar company={a.job.company} />
                <Box sx={{ minWidth: 0 }}>
                  <Typography fontWeight={700} noWrap>{a.job.title}</Typography>
                  <Typography color="text.secondary" variant="body2">{a.job.company?.name} · {timeAgo(a.createdAt, t)}</Typography>
                  <StatusChip status={a.status} sx={{ mt: 1 }} />
                </Box>
              </Stack>
              <Box sx={{ flex: 1, display: { xs: 'none', sm: 'block' } }}>
                {a.status === 'REJECTED' ? null : (
                  <Stepper activeStep={STEPS.indexOf(a.status)} alternativeLabel>
                    {STEPS.map((s) => <Step key={s}><StepLabel>{t(`status.${s}`)}</StepLabel></Step>)}
                  </Stepper>
                )}
              </Box>
            </Stack>
            {a.interviewAt && dayjs(a.interviewAt).isAfter(dayjs().subtract(1, 'day')) && (
              <Alert icon={<EventAvailable />} severity="info" sx={{ mt: 2, borderRadius: '14px' }}>
                <b>{t('dash.interview')}: {dayjs(a.interviewAt).tz(LK_TZ).format('dddd, D MMMM YYYY · h:mm A')}</b>
                {a.interviewLocation && <> · {a.interviewLocation}</>}
                {a.interviewNote && <Typography variant="body2" sx={{ mt: 0.5 }}>{a.interviewNote}</Typography>}
              </Alert>
            )}
          </CardActionArea>
        </Card>
      ))}
    </Stack>
  );
}
