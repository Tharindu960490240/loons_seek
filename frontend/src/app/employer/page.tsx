'use client';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useRef, useState } from 'react';
import {
  Alert, Box, Button, Card, Chip, Dialog, DialogActions, DialogContent, DialogTitle,
  Grid, Stack, Typography,
} from '@mui/material';
import WorkOutline from '@mui/icons-material/WorkOutline';
import HourglassEmpty from '@mui/icons-material/HourglassEmpty';
import PeopleOutline from '@mui/icons-material/PeopleOutline';
import VisibilityOutlined from '@mui/icons-material/VisibilityOutlined';
import BoltRounded from '@mui/icons-material/BoltRounded';
import EditOutlined from '@mui/icons-material/EditOutlined';
import { api, type Job } from '@/lib/api';
import { EmptyState, StatCard, StatusChip } from '@/components/ui';
import { useI18n } from '@/lib/i18n';
import { useSiteConfig } from '@/lib/config';
import { useToast } from '@/components/Toast';
import { useMobile } from '@/lib/useMobile';
import dayjs from 'dayjs';
import Loader from '@/components/Loader';

type Stats = { active: number; pending: number; applications: number; views: number; company: { verified: boolean } };
type Pricing = { amount: number; days: number; devMode: boolean };

function EmployerHome() {
  const { t, catName } = useI18n();
  const toast = useToast();
  const router = useRouter();
  const params = useSearchParams();
  const [stats, setStats] = useState<Stats | null>(null);
  const [jobs, setJobs] = useState<Job[] | null>(null);
  const [featureJob, setFeatureJob] = useState<Job | null>(null);
  const { featured } = useSiteConfig();

  const load = () => {
    api<Stats>('/jobs/mine/stats').then(setStats).catch(() => undefined);
    api<Job[]>('/jobs/mine/list').then(setJobs).catch(() => setJobs([]));
  };
  useEffect(load, []);

  useEffect(() => {
    if (params.get('paid')) {
      toast(t('emp.paid'));
      router.replace('/employer');
    }
  }, [params, router, toast, t]);

  const [closing, setClosing] = useState<string | null>(null); // id of the job being closed or reopened
  const setClosed = async (job: Job, close: boolean) => {
    if (closing) return;
    setClosing(job.id);
    try {
      await api(`/jobs/${job.id}/${close ? 'close' : 'reopen'}`, { method: 'POST' });
      await Promise.all([api<Stats>('/jobs/mine/stats').then(setStats), api<Job[]>('/jobs/mine/list').then(setJobs)]);
      toast(close ? t('status.CLOSED') : t('emp.reopen'), 'info', { title: job.title });
    } catch (e) {
      toast((e as Error).message, 'error');
    } finally {
      setClosing(null);
    }
  };

  return (
    <Stack spacing={3}>
      {stats && !stats.company.verified && <Alert severity="info">{t('emp.pendingNote')}</Alert>}
      <Grid container spacing={2}>
        <Grid size={{ xs: 6, md: 3 }}><StatCard label={t('emp.active')} value={stats?.active ?? '–'} icon={<WorkOutline />} /></Grid>
        <Grid size={{ xs: 6, md: 3 }}><StatCard label={t('emp.pending')} value={stats?.pending ?? '–'} icon={<HourglassEmpty />} color="warning.main" /></Grid>
        <Grid size={{ xs: 6, md: 3 }}><StatCard label={t('emp.applications')} value={stats?.applications ?? '–'} icon={<PeopleOutline />} color="success.main" /></Grid>
        <Grid size={{ xs: 6, md: 3 }}><StatCard label={t('emp.views')} value={stats?.views ?? '–'} icon={<VisibilityOutlined />} color="info.main" /></Grid>
      </Grid>

      <Stack direction="row" sx={{ alignItems: 'center', justifyContent: 'space-between' }}>
        <Typography variant="h5">{t('emp.yourJobs')}</Typography>
        <Button component={Link} href="/employer/jobs/new" variant="contained">{t('nav.postJob')}</Button>
      </Stack>

      {!jobs && <Loader />}
      {jobs?.length === 0 && <EmptyState title={t('emp.noJobs')} action={{ href: '/employer/jobs/new', label: t('nav.postJob') }} />}
      {jobs?.map((j) => (
        <Card key={j.id} sx={{ p: 2.5 }}>
          <Stack direction={{ xs: 'column', md: 'row' }} spacing={2} sx={{ alignItems: { md: 'center' } }}>
            <Box sx={{ flex: 1, minWidth: 0 }}>
              <Stack direction="row" spacing={1} sx={{ alignItems: 'center', mb: 0.5, flexWrap: 'wrap', rowGap: 0.5 }}>
                <StatusChip status={j.status} />
                {j.featured && <Chip size="small" color="secondary" icon={<BoltRounded />} label={t('job.featured')} />}
              </Stack>
              <Typography component={Link} href={`/jobs/${j.id}`} variant="h6" sx={{ color: 'inherit', textDecoration: 'none', '&:hover': { color: 'primary.main' } }}>
                {j.title}
              </Typography>
              <Typography variant="body2" color="text.secondary">
                {catName(j.category)} · {j.district} · {t('job.views', { n: j.views })} · {t('job.closes', { date: dayjs(j.expiresAt).format('D MMM YYYY') })}
              </Typography>
              {j.status === 'REJECTED' && j.rejectReason && <Typography variant="body2" color="error">{j.rejectReason}</Typography>}
            </Box>
            <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr 1fr', md: 'auto auto auto auto' }, gap: 1 }}>
              <Button component={Link} href={`/employer/jobs/${j.id}/applicants`} variant="contained" color="success" startIcon={<PeopleOutline />}>
                {j.applicationCount ?? 0}
              </Button>
              <Button component={Link} href={`/employer/jobs/${j.id}/edit`} variant="outlined" startIcon={<EditOutlined />}>{t('emp.edit')}</Button>
              {featured && j.status === 'APPROVED' && (
                <Button variant="outlined" color="secondary" startIcon={<BoltRounded />} onClick={() => setFeatureJob(j)}>{t('emp.feature')}</Button>
              )}
              {j.status === 'CLOSED' ? (
                <Button onClick={() => setClosed(j, false)} loading={closing === j.id} disabled={!!closing && closing !== j.id}>{t('emp.reopen')}</Button>
              ) : (
                <Button color="inherit" onClick={() => setClosed(j, true)} loading={closing === j.id} disabled={!!closing && closing !== j.id}>{t('emp.close')}</Button>
              )}
            </Box>
          </Stack>
        </Card>
      ))}

      {featured && featureJob && <FeatureDialog job={featureJob} onClose={() => setFeatureJob(null)} onPaid={() => { setFeatureJob(null); toast(t('emp.paid')); load(); }} />}
    </Stack>
  );
}

/** Starts a PayHere checkout by auto-submitting a hidden form (PayHere's redirect flow). */
function FeatureDialog({ job, onClose, onPaid }: { job: Job; onClose: () => void; onPaid: () => void }) {
  const { t } = useI18n();
  const toast = useToast();
  const mobile = useMobile();
  const [pricing, setPricing] = useState<Pricing | null>(null);
  const [checkout, setCheckout] = useState<{ action: string; fields: Record<string, string>; orderId: string; devMode: boolean } | null>(null);
  const [busy, setBusy] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    api<Pricing>('/payments/pricing').then(setPricing);
  }, []);

  useEffect(() => {
    if (checkout && !checkout.devMode) formRef.current?.submit();
  }, [checkout]);

  const pay = async () => {
    setBusy(true);
    try {
      const c = await api(`/payments/featured/${job.id}`, { method: 'POST' });
      if (c.devMode) {
        await api(`/payments/${c.orderId}/dev-confirm`, { method: 'POST' });
        onPaid();
      } else {
        setCheckout(c); // auto-submits to PayHere; keep the spinner while redirecting
      }
    } catch (e) {
      toast((e as Error).message, 'error');
      setBusy(false);
    }
  };

  return (
    <Dialog open onClose={onClose} maxWidth="xs" fullWidth fullScreen={mobile}>
      <DialogTitle sx={{ fontWeight: 700 }}>{t('emp.featureTitle')}</DialogTitle>
      <DialogContent>
        <Typography fontWeight={600} gutterBottom>{job.title}</Typography>
        <Typography color="text.secondary">{t('emp.featureText', { days: pricing?.days ?? 30 })}</Typography>
        <Box sx={{ my: 3, p: 2, borderRadius: '12px', bgcolor: 'action.hover', textAlign: 'center' }}>
          <Typography variant="h4" fontWeight={800} color="primary">Rs. {pricing?.amount.toLocaleString() ?? '…'}</Typography>
          <Typography variant="body2" color="text.secondary">{pricing?.days} days · Visa / Master / eZ Cash / Genie</Typography>
        </Box>
        {pricing?.devMode && <Alert severity="warning">{t('emp.devPay')}</Alert>}
        {checkout && !checkout.devMode && (
          <form ref={formRef} method="post" action={checkout.action}>
            {Object.entries(checkout.fields).map(([k, v]) => <input key={k} type="hidden" name={k} value={v} />)}
          </form>
        )}
      </DialogContent>
      <DialogActions sx={{ p: 3, pt: 0 }}>
        <Button onClick={onClose}>{t('common.cancel')}</Button>
        <Button variant="contained" onClick={pay} loading={busy} disabled={!pricing}>
          {t('emp.payWith', { amount: pricing?.amount.toLocaleString() ?? '' })}
        </Button>
      </DialogActions>
    </Dialog>
  );
}

export default function EmployerPage() {
  return <Suspense fallback={<Loader />}><EmployerHome /></Suspense>;
}
