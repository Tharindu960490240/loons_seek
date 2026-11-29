'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import {
  Box, Button, Card, Chip, Container, Grid, Stack, Switch, Tab, Tabs, TextField, Typography,
} from '@mui/material';
import PeopleOutline from '@mui/icons-material/PeopleOutline';
import ApartmentOutlined from '@mui/icons-material/ApartmentOutlined';
import WorkOutline from '@mui/icons-material/WorkOutline';
import HourglassEmpty from '@mui/icons-material/HourglassEmpty';
import AssignmentOutlined from '@mui/icons-material/AssignmentOutlined';
import PaymentsOutlined from '@mui/icons-material/PaymentsOutlined';
import Verified from '@mui/icons-material/Verified';
import { api, type Job } from '@/lib/api';
import { useRequireRole } from '@/lib/auth';
import { CompanyAvatar, EmptyState, PageTitle, StatCard } from '@/components/ui';
import { useI18n } from '@/lib/i18n';
import { useToast } from '@/components/Toast';
import Loader, { Spinner } from '@/components/Loader';

type Stats = { users: number; employers: number; jobs: number; pending: number; applications: number; revenue: number };
type AdminCompany = { id: string; name: string; slug: string; logoUrl?: string; verified: boolean; jobCount: number; owner: { email: string; name: string } };

export default function AdminPage() {
  const { ready } = useRequireRole('ADMIN');
  const { t, catName } = useI18n();
  const toast = useToast();
  const [tab, setTab] = useState(0);
  const [stats, setStats] = useState<Stats | null>(null);
  const [pending, setPending] = useState<Job[]>([]);
  const [companies, setCompanies] = useState<AdminCompany[]>([]);
  const [reasons, setReasons] = useState<Record<string, string>>({});
  // Which row is waiting for the server: "verify:<companyId>" or "approve:<jobId>" / "reject:<jobId>"
  const [busy, setBusy] = useState<string | null>(null);

  const load = () => {
    api<Stats>('/admin/stats').then(setStats);
    api<Job[]>('/admin/jobs?status=PENDING').then(setPending);
    api<AdminCompany[]>('/admin/companies').then(setCompanies);
  };
  useEffect(() => {
    if (ready) load();
  }, [ready]);

  if (!ready) return <Loader />;

  const decide = async (job: Job, approve: boolean) => {
    setBusy(`${approve ? 'approve' : 'reject'}:${job.id}`);
    try {
      await api(`/admin/jobs/${job.id}/${approve ? 'approve' : 'reject'}`, { method: 'POST', json: approve ? undefined : { reason: reasons[job.id] } });
      toast(approve ? t('admin.approved') : t('admin.rejected'), approve ? 'success' : 'info', { title: job.title });
      load();
    } catch (e) {
      toast((e as Error).message, 'error');
    } finally {
      setBusy(null);
    }
  };

  const verify = async (c: AdminCompany) => {
    const next = !c.verified;
    setBusy(`verify:${c.id}`);
    // Show the new state straight away; roll back if the server says no
    setCompanies((list) => list.map((x) => (x.id === c.id ? { ...x, verified: next } : x)));
    try {
      await api(`/admin/companies/${c.id}/verify`, { method: 'POST' });
      toast(next ? t('admin.verifiedOn') : t('admin.verifiedOff'), next ? 'success' : 'info', { title: c.name });
    } catch (e) {
      setCompanies((list) => list.map((x) => (x.id === c.id ? { ...x, verified: c.verified } : x)));
      toast((e as Error).message, 'error', { title: c.name });
    } finally {
      setBusy(null);
    }
  };

  return (
    <Container maxWidth="lg" sx={{ py: { xs: 3, md: 5 } }}>
      <PageTitle title={t('nav.admin')} />
      <Grid container spacing={2} sx={{ mb: 3 }}>
        <Grid size={{ xs: 6, md: 2 }}><StatCard label={t('stats.seekers')} value={stats?.users ?? '–'} icon={<PeopleOutline />} /></Grid>
        <Grid size={{ xs: 6, md: 2 }}><StatCard label={t('stats.companies')} value={stats?.employers ?? '–'} icon={<ApartmentOutlined />} /></Grid>
        <Grid size={{ xs: 6, md: 2 }}><StatCard label={t('stats.jobs')} value={stats?.jobs ?? '–'} icon={<WorkOutline />} color="success.main" /></Grid>
        <Grid size={{ xs: 6, md: 2 }}><StatCard label={t('emp.pending')} value={stats?.pending ?? '–'} icon={<HourglassEmpty />} color="warning.main" /></Grid>
        <Grid size={{ xs: 6, md: 2 }}><StatCard label={t('emp.applications')} value={stats?.applications ?? '–'} icon={<AssignmentOutlined />} color="info.main" /></Grid>
        <Grid size={{ xs: 6, md: 2 }}><StatCard label="Revenue (LKR)" value={stats ? stats.revenue.toLocaleString() : '–'} icon={<PaymentsOutlined />} color="secondary.main" /></Grid>
      </Grid>

      <Tabs value={tab} onChange={(_, v) => setTab(v)} sx={{ mb: 2 }}>
        <Tab label={`${t('emp.pending')} (${pending.length})`} />
        <Tab label={t('nav.companies')} />
      </Tabs>

      {tab === 0 && (
        <Stack spacing={2}>
          {pending.length === 0 && <EmptyState title={t('dash.empty')} />}
          {pending.map((j) => (
            <Card key={j.id} sx={{ p: 2.5 }}>
              <Stack direction={{ xs: 'column', md: 'row' }} spacing={2}>
                <Box sx={{ flex: 1 }}>
                  <Typography component={Link} href={`/jobs/${j.id}`} variant="h6" sx={{ color: 'inherit' }}>{j.title}</Typography>
                  <Typography variant="body2" color="text.secondary">
                    {j.company?.name} {j.company?.verified && <Verified sx={{ fontSize: 15, color: 'info.main', verticalAlign: 'text-bottom' }} />} · {catName(j.category)} · {j.district}
                  </Typography>
                  <Typography variant="body2" sx={{ mt: 1, display: '-webkit-box', WebkitLineClamp: 3, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>{j.description}</Typography>
                </Box>
                <Stack spacing={1} sx={{ minWidth: 240 }}>
                  <Button variant="contained" color="success" loading={busy === `approve:${j.id}`} disabled={!!busy && busy !== `approve:${j.id}`} onClick={() => decide(j, true)}>{t('admin.approve')}</Button>
                  <TextField size="small" placeholder={t('admin.reason')} value={reasons[j.id] ?? ''} onChange={(e) => setReasons({ ...reasons, [j.id]: e.target.value })} />
                  <Button variant="outlined" color="error" loading={busy === `reject:${j.id}`} disabled={!!busy && busy !== `reject:${j.id}`} onClick={() => decide(j, false)}>{t('admin.reject')}</Button>
                </Stack>
              </Stack>
            </Card>
          ))}
        </Stack>
      )}

      {tab === 1 && (
        <Stack spacing={1.5}>
          {companies.map((c) => (
            <Card key={c.id} sx={{ p: 2 }}>
              <Stack direction="row" spacing={2} sx={{ alignItems: 'center' }}>
                <CompanyAvatar company={c} size={44} />
                <Box sx={{ flex: 1, minWidth: 0 }}>
                  <Typography fontWeight={700} component={Link} href={`/companies/${c.slug}`} sx={{ color: 'inherit', textDecoration: 'none' }}>{c.name}</Typography>
                  <Typography variant="body2" color="text.secondary" noWrap>{c.owner.email} · {c.jobCount} jobs</Typography>
                </Box>
                <Chip size="small" label={c.verified ? t('admin.verified') : t('admin.unverified')} color={c.verified ? 'info' : 'default'} sx={{ display: { xs: 'none', sm: 'inline-flex' } }} />
                <Box sx={{ position: 'relative', display: 'inline-flex' }}>
                  <Switch
                    checked={c.verified}
                    disabled={busy === `verify:${c.id}`}
                    onChange={() => verify(c)}
                    slotProps={{ input: { 'aria-label': `${t('admin.verified')}: ${c.name}` } }}
                  />
                  {busy === `verify:${c.id}` && (
                    <Box sx={{ position: 'absolute', inset: 0, display: 'grid', placeItems: 'center', pointerEvents: 'none' }}>
                      <Spinner size={22} />
                    </Box>
                  )}
                </Box>
              </Stack>
            </Card>
          ))}
        </Stack>
      )}
    </Container>
  );
}
