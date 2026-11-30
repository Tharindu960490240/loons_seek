'use client';
import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import InvitesTab from '@/components/admin/InvitesTab';
import { useSiteConfig } from '@/lib/config';
import {
  Alert, Box, Button, Card, Chip, Container, Grid, IconButton, InputAdornment, Pagination, Skeleton, Stack, Switch, Tab, Tabs, TextField, Typography,
} from '@mui/material';
import SearchRounded from '@mui/icons-material/SearchRounded';
import CloseRounded from '@mui/icons-material/CloseRounded';
import PeopleOutline from '@mui/icons-material/PeopleOutline';
import ApartmentOutlined from '@mui/icons-material/ApartmentOutlined';
import WorkOutline from '@mui/icons-material/WorkOutline';
import HourglassEmpty from '@mui/icons-material/HourglassEmpty';
import AssignmentOutlined from '@mui/icons-material/AssignmentOutlined';
import PaymentsOutlined from '@mui/icons-material/PaymentsOutlined';
import Verified from '@mui/icons-material/Verified';
import ForwardToInbox from '@mui/icons-material/ForwardToInboxOutlined';
import { api, type Job } from '@/lib/api';
import { useRequireRole } from '@/lib/auth';
import { CompanyAvatar, EmptyState, PageTitle, StatCard } from '@/components/ui';
import { useI18n } from '@/lib/i18n';
import { useToast } from '@/components/Toast';
import Loader, { Spinner } from '@/components/Loader';

type Stats = { users: number; employers: number; jobs: number; pending: number; applications: number; revenue: number };
type JobFilter = 'PENDING' | 'APPROVED' | 'REJECTED' | 'CLOSED' | 'ALL';
type JobPage = { items: Job[]; total: number; page: number; pageSize: number; counts: Record<JobFilter, number> };
const FILTERS: JobFilter[] = ['PENDING', 'APPROVED', 'REJECTED', 'CLOSED', 'ALL'];
/** Solid fills dark enough for white text in both light and dark mode (MUI's dark-mode palette is too pale). */
const FILTER_FILL: Record<JobFilter, string> = {
  PENDING: '#D97706', APPROVED: '#059669', REJECTED: '#E11D48', CLOSED: '#475569', ALL: '#2563EB',
};
const PAGE_SIZE = 10;

type AdminCompany = { id: string; name: string; slug: string; logoUrl?: string; verified: boolean; jobCount: number; owner: { email: string; name: string } };

export default function AdminPage() {
  const { ready } = useRequireRole('ADMIN');
  const { t, catName, lang } = useI18n();
  const { featured } = useSiteConfig();
  const toast = useToast();
  const [tab, setTab] = useState(0);
  const [stats, setStats] = useState<Stats | null>(null);
  const [jobs, setJobs] = useState<JobPage | null>(null);
  const [filter, setFilter] = useState<JobFilter>('PENDING');
  const [query, setQuery] = useState('');
  const [search, setSearch] = useState(''); // debounced copy of query
  const [page, setPage] = useState(1);
  const [companies, setCompanies] = useState<AdminCompany[]>([]);
  const [reasons, setReasons] = useState<Record<string, string>>({});
  // Which row is waiting for the server: "verify:<companyId>" or "approve:<jobId>" / "reject:<jobId>"
  const [busy, setBusy] = useState<string | null>(null);
  const [reasonError, setReasonError] = useState<string | null>(null); // job id whose reason box is empty

  const loadJobs = useCallback(() => {
    const qs = new URLSearchParams({ status: filter, page: String(page), pageSize: String(PAGE_SIZE) });
    if (search) qs.set('q', search);
    return api<JobPage>(`/admin/jobs?${qs}`)
      .then((res) => {
        // If the last item on a page was just approved/rejected away, step back a page
        if (res.items.length === 0 && res.page > 1) setPage(res.page - 1);
        else setJobs(res);
      })
      .catch((e) => toast((e as Error).message, 'error'));
  }, [filter, page, search, toast]);

  const load = () => {
    api<Stats>('/admin/stats').then(setStats);
    loadJobs();
    api<AdminCompany[]>('/admin/companies').then(setCompanies);
  };
  useEffect(() => {
    if (ready) {
      api<Stats>('/admin/stats').then(setStats);
      api<AdminCompany[]>('/admin/companies').then(setCompanies);
    }
  }, [ready]);
  useEffect(() => {
    if (ready) loadJobs();
  }, [ready, loadJobs]);
  // Wait until typing pauses before searching
  useEffect(() => {
    const id = setTimeout(() => { setSearch(query.trim()); setPage(1); }, 350);
    return () => clearTimeout(id);
  }, [query]);

  if (!ready) return <Loader />;

  const decide = async (job: Job, approve: boolean) => {
    if (!approve && (reasons[job.id]?.trim().length ?? 0) < 5) {
      setReasonError(job.id);
      toast(t('admin.reasonRequired'), 'warning', { title: job.title });
      return;
    }
    setBusy(`${approve ? 'approve' : 'reject'}:${job.id}`);
    try {
      await api(`/admin/jobs/${job.id}/${approve ? 'approve' : 'reject'}`, { method: 'POST', json: approve ? undefined : { reason: reasons[job.id].trim() } });
      if (!approve) setReasons(({ [job.id]: _, ...rest }) => rest);
      toast(approve ? t('admin.approved') : t('admin.rejected'), approve ? 'success' : 'info', { title: job.title });
      load();
    } catch (e) {
      toast((e as Error).message, 'error');
    } finally {
      setBusy(null);
    }
  };

  const sendReport = async () => {
    setBusy('report');
    try {
      await api('/admin/report/send', { method: 'POST' });
      toast(t('admin.reportSent'), 'success');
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
      <PageTitle
        title={t('nav.admin')}
        action={
          <Button variant="outlined" startIcon={<ForwardToInbox />} loading={busy === 'report'} disabled={!!busy && busy !== 'report'} onClick={sendReport} sx={{ alignSelf: { xs: 'flex-start', sm: 'auto' } }}>
            {t('admin.reportBtn')}
          </Button>
        }
      />
      <Grid container spacing={2} sx={{ mb: 3 }}>
        <Grid size={{ xs: 6, md: featured ? 2 : 2.4 }}><StatCard label={t('stats.seekers')} value={stats?.users ?? '–'} icon={<PeopleOutline />} /></Grid>
        <Grid size={{ xs: 6, md: featured ? 2 : 2.4 }}><StatCard label={t('stats.companies')} value={stats?.employers ?? '–'} icon={<ApartmentOutlined />} /></Grid>
        <Grid size={{ xs: 6, md: featured ? 2 : 2.4 }}><StatCard label={t('stats.jobs')} value={stats?.jobs ?? '–'} icon={<WorkOutline />} color="success.main" /></Grid>
        <Grid size={{ xs: 6, md: featured ? 2 : 2.4 }}><StatCard label={t('emp.pending')} value={stats?.pending ?? '–'} icon={<HourglassEmpty />} color="warning.main" /></Grid>
        <Grid size={{ xs: 6, md: featured ? 2 : 2.4 }}><StatCard label={t('emp.applications')} value={stats?.applications ?? '–'} icon={<AssignmentOutlined />} color="info.main" /></Grid>
        {featured && <Grid size={{ xs: 6, md: 2 }}><StatCard label="Revenue (LKR)" value={stats ? stats.revenue.toLocaleString() : '–'} icon={<PaymentsOutlined />} color="secondary.main" /></Grid>}
      </Grid>

      <Tabs value={tab} onChange={(_, v) => setTab(v)} sx={{ mb: 2 }}>
        <Tab label={`${t('admin.jobs')}${stats?.pending ? ` (${stats.pending})` : ''}`} />
        <Tab label={t('nav.companies')} />
        <Tab label={t('invites.tab')} />
      </Tabs>

      {tab === 0 && (
        <Stack spacing={2}>
          <Stack direction={{ xs: 'column', md: 'row' }} spacing={1.5} sx={{ alignItems: { md: 'center' }, justifyContent: 'space-between' }}>
            {/* Status filter: scrolls sideways on phones instead of wrapping */}
            <Stack direction="row" spacing={1} sx={{ overflowX: 'auto', pb: { xs: 0.5, md: 0 }, mx: { xs: -2, md: 0 }, px: { xs: 2, md: 0 }, scrollbarWidth: 'none' }}>
              {FILTERS.map((f) => {
                const on = filter === f;
                return (
                  <Chip
                    key={f}
                    clickable
                    onClick={() => { setFilter(f); setPage(1); }}
                    variant={on ? 'filled' : 'outlined'}
                    aria-pressed={on}
                    label={`${t(`admin.filter.${f}`)} ${jobs ? `· ${jobs.counts[f]}` : ''}`}
                    sx={{
                      fontWeight: 600,
                      flexShrink: 0,
                      // Selected: white text on a solid colour. Not selected: normal text colour (black in light mode).
                      ...(on
                        ? { bgcolor: FILTER_FILL[f], color: '#fff', borderColor: FILTER_FILL[f], '&:hover, &.Mui-focusVisible': { bgcolor: FILTER_FILL[f], filter: 'brightness(1.08)' } }
                        : { color: 'text.primary' }),
                    }}
                  />
                );
              })}
            </Stack>
            <TextField
              size="small"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t('admin.search')}
              sx={{ width: { xs: '100%', md: 340 } }}
              slotProps={{
                input: {
                  startAdornment: <InputAdornment position="start"><SearchRounded fontSize="small" /></InputAdornment>,
                  endAdornment: query ? (
                    <InputAdornment position="end">
                      <IconButton size="small" aria-label={t('common.clear')} onClick={() => setQuery('')}><CloseRounded fontSize="small" /></IconButton>
                    </InputAdornment>
                  ) : undefined,
                },
              }}
            />
          </Stack>

          {!jobs && [0, 1, 2].map((i) => <Skeleton key={i} variant="rounded" height={132} sx={{ borderRadius: '16px' }} />)}
          {jobs && jobs.items.length === 0 && (
            <EmptyState title={search ? t('admin.noMatch') : t('dash.empty')} text={search ? t('admin.noMatchText', { q: search }) : undefined} />
          )}

          {jobs?.items.map((j) => {
            const canApprove = j.status === 'PENDING' || j.status === 'REJECTED';
            const canReject = j.status === 'PENDING' || j.status === 'APPROVED';
            return (
              <Card key={j.id} sx={{ p: { xs: 2, md: 2.5 } }}>
                <Stack direction={{ xs: 'column', md: 'row' }} spacing={2}>
                  <Box sx={{ flex: 1, minWidth: 0 }}>
                    <Stack direction="row" spacing={1} sx={{ alignItems: 'center', flexWrap: 'wrap', rowGap: 0.5, mb: 0.5 }}>
                      <Chip size="small" label={t(`admin.filter.${j.status}`)} sx={{ fontWeight: 600, bgcolor: FILTER_FILL[j.status], color: '#fff' }} />
                      <Typography variant="caption" color="text.secondary">
                        {t('admin.posted', { date: new Date(j.createdAt).toLocaleDateString(({ EN: 'en-GB', SI: 'si-LK', TA: 'ta-LK' } as const)[lang], { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Asia/Colombo' }) })}
                      </Typography>
                    </Stack>
                    <Typography component={Link} href={`/jobs/${j.id}`} variant="h6" sx={{ color: 'inherit', display: 'block', overflowWrap: 'anywhere' }}>{j.title}</Typography>
                    <Typography variant="body2" color="text.secondary">
                      {j.company?.name} {j.company?.verified && <Verified sx={{ fontSize: 15, color: 'info.main', verticalAlign: 'text-bottom' }} />} · {catName(j.category)} · {j.district}
                    </Typography>
                    {j.status === 'REJECTED' && (
                      <Alert severity="error" variant="outlined" sx={{ mt: 1.5, py: 0, borderRadius: '10px' }}>
                        <strong>{t('admin.reasonLabel')}:</strong> {j.rejectReason || t('admin.noReason')}
                      </Alert>
                    )}
                    <Typography variant="body2" sx={{ mt: 1, display: '-webkit-box', WebkitLineClamp: 3, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>{j.description}</Typography>
                  </Box>
                  {(canApprove || canReject) && (
                    <Stack spacing={1} sx={{ minWidth: { md: 240 } }}>
                      {canApprove && (
                        <Button variant="contained" color="success" loading={busy === `approve:${j.id}`} disabled={!!busy && busy !== `approve:${j.id}`} onClick={() => decide(j, true)}>
                          {j.status === 'REJECTED' ? t('admin.reapprove') : t('admin.approve')}
                        </Button>
                      )}
                      {canReject && (
                        <>
                          <TextField
                            size="small"
                            required
                            multiline
                            maxRows={4}
                            label={t('admin.reason')}
                            value={reasons[j.id] ?? ''}
                            onChange={(e) => {
                              setReasons({ ...reasons, [j.id]: e.target.value });
                              if (reasonError === j.id) setReasonError(null);
                            }}
                            error={reasonError === j.id}
                            helperText={reasonError === j.id ? t('admin.reasonRequired') : t('admin.reasonHelp')}
                            slotProps={{ htmlInput: { maxLength: 500 } }}
                          />
                          <Button variant="outlined" color="error" loading={busy === `reject:${j.id}`} disabled={!!busy && busy !== `reject:${j.id}`} onClick={() => decide(j, false)}>
                            {j.status === 'APPROVED' ? t('admin.takeDown') : t('admin.reject')}
                          </Button>
                        </>
                      )}
                    </Stack>
                  )}
                </Stack>
              </Card>
            );
          })}

          {jobs && jobs.total > 0 && (
            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5} sx={{ alignItems: 'center', justifyContent: 'space-between', pt: 1 }}>
              <Typography variant="body2" color="text.secondary">
                {t('admin.showing', {
                  from: (jobs.page - 1) * jobs.pageSize + 1,
                  to: Math.min(jobs.page * jobs.pageSize, jobs.total),
                  total: jobs.total,
                })}
              </Typography>
              {jobs.total > jobs.pageSize && (
                <Pagination
                  count={Math.ceil(jobs.total / jobs.pageSize)}
                  page={jobs.page}
                  onChange={(_, p) => { setPage(p); window.scrollTo({ top: 0, behavior: 'smooth' }); }}
                  color="primary"
                  shape="rounded"
                  siblingCount={0}
                />
              )}
            </Stack>
          )}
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

      {tab === 2 && <InvitesTab />}
    </Container>
  );
}
