'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import {
  Alert, Box, Button, Chip, Container, Dialog, DialogActions, DialogContent, DialogTitle,
  Divider, FormControlLabel, Grid, IconButton, Paper, Radio, RadioGroup, Stack, TextField, Typography,
} from '@mui/material';
import PlaceOutlined from '@mui/icons-material/PlaceOutlined';
import PaymentsOutlined from '@mui/icons-material/PaymentsOutlined';
import WorkOutline from '@mui/icons-material/WorkOutline';
import ScheduleOutlined from '@mui/icons-material/ScheduleOutlined';
import BookmarkBorder from '@mui/icons-material/BookmarkBorder';
import Bookmark from '@mui/icons-material/Bookmark';
import WhatsApp from '@mui/icons-material/WhatsApp';
import Verified from '@mui/icons-material/Verified';
import CheckCircle from '@mui/icons-material/CheckCircle';
import UploadFile from '@mui/icons-material/UploadFile';
import ArrowBack from '@mui/icons-material/ArrowBack';
import BoltRounded from '@mui/icons-material/BoltRounded';
import VisibilityOutlined from '@mui/icons-material/VisibilityOutlined';
import { api, type Job } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { useI18n } from '@/lib/i18n';
import { salaryText, timeAgo } from '@/lib/constants';
import { CompanyAvatar, EmptyState, StatusChip } from '@/components/ui';
import JobCard from '@/components/JobCard';
import { useToast } from '@/components/Toast';
import { useMobile } from '@/lib/useMobile';
import Loader from '@/components/Loader';

export default function JobDetailView({ id, initialJob }: { id: string; initialJob: Job | null }) {
  const { t, catName, lang } = useI18n();
  const { user, loading } = useAuth();
  const router = useRouter();
  const toast = useToast();
  const [job, setJob] = useState<Job | null>(initialJob);
  const [notFound, setNotFound] = useState(false);
  const [similar, setSimilar] = useState<Job[]>([]);
  const [applyOpen, setApplyOpen] = useState(false);

  useEffect(() => {
    if (loading) return;
    // Re-fetch with the user's token (applied/saved flags, owners viewing pending jobs)
    api<Job>(`/jobs/${id}`).then(setJob).catch(() => !initialJob && setNotFound(true));
    api<Job[]>(`/jobs/${id}/similar`).then(setSimilar).catch(() => undefined);
  }, [id, loading, user?.id, initialJob]);

  if (notFound) {
    return (
      <Container maxWidth="md" sx={{ py: 8 }}>
        <EmptyState title="Job not found" action={{ href: '/jobs', label: t('nav.findJobs') }} />
      </Container>
    );
  }
  if (!job) return <Loader />;

  const salary = salaryText(job.salaryMin, job.salaryMax);
  const closes = new Date(job.expiresAt).toLocaleDateString(lang === 'SI' ? 'si-LK' : lang === 'TA' ? 'ta-LK' : 'en-LK', { day: 'numeric', month: 'short', year: 'numeric' });
  const canApply = job.status === 'APPROVED' && !job.expired;
  const shareUrl = typeof window !== 'undefined' ? window.location.href : '';

  const [saving, setSaving] = useState(false);
  const toggleSave = async () => {
    if (!user) return router.push(`/login?next=/jobs/${id}`);
    if (saving) return;
    setSaving(true);
    try {
      const r = await api<{ saved: boolean }>(`/jobs/${id}/save`, { method: 'POST' });
      setJob({ ...job, saved: r.saved });
      if (r.saved) toast(t('job.saved'), 'info');
    } catch (e) {
      toast((e as Error).message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const onApplyClick = () => {
    if (!user) return router.push(`/login?next=/jobs/${id}`);
    if (user.role !== 'SEEKER') return toast(t('apply.loginFirst'), 'warning');
    setApplyOpen(true);
  };

  const meta = [
    { icon: <PlaceOutlined />, text: `${job.city ? job.city + ', ' : ''}${job.district}` },
    { icon: <WorkOutline />, text: `${t(`job.${job.type}`)} · ${t(`job.${job.workMode}`)}` },
    { icon: <PaymentsOutlined />, text: salary ?? t('job.salaryHidden'), color: salary ? 'success.main' : undefined },
    { icon: <ScheduleOutlined />, text: `${timeAgo(job.createdAt, t)} · ${t('job.closes', { date: closes })}` },
  ];

  const actionBox = (
    <Stack spacing={1.5}>
      {job.applied ? (
        <Button size="large" variant="contained" color="success" startIcon={<CheckCircle />} disabled>{t('job.applied')}</Button>
      ) : (
        <Button size="large" variant="contained" onClick={onApplyClick} disabled={!canApply || job.isOwner}>{t('job.apply')}</Button>
      )}
      <Stack direction="row" spacing={1}>
        <Button fullWidth variant="outlined" startIcon={job.saved ? <Bookmark /> : <BookmarkBorder />} onClick={toggleSave} loading={saving} loadingPosition="start" disabled={user?.role === 'EMPLOYER' || user?.role === 'ADMIN'}>
          {job.saved ? t('job.saved') : t('job.save')}
        </Button>
        <IconButton
          aria-label={t('job.share')}
          component="a"
          target="_blank"
          href={`https://wa.me/?text=${encodeURIComponent(`${job.title} – ${job.company?.name}\n${shareUrl}`)}`}
          sx={{ border: 1, borderColor: 'divider', color: '#25D366' }}
        >
          <WhatsApp />
        </IconButton>
      </Stack>
    </Stack>
  );

  return (
    <Container maxWidth="lg" sx={{ py: { xs: 2, md: 4 }, pb: { xs: 'calc(96px + env(safe-area-inset-bottom))', md: 4 } }}>
      <Button startIcon={<ArrowBack />} onClick={() => router.back()} sx={{ mb: 2 }}>{t('common.back')}</Button>

      {job.status !== 'APPROVED' && <Alert severity={job.status === 'REJECTED' ? 'error' : 'warning'} sx={{ mb: 2 }}><StatusChip status={job.status} sx={{ mr: 1 }} />{job.rejectReason}</Alert>}
      {job.expired && <Alert severity="info" sx={{ mb: 2 }}>{t('job.expired')}</Alert>}

      <Grid container spacing={3}>
        <Grid size={{ xs: 12, md: 8 }}>
          <Paper variant="outlined" sx={{ p: { xs: 2.5, md: 4 } }}>
            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2.5} sx={{ alignItems: { sm: 'center' } }}>
              <CompanyAvatar company={job.company} size={72} />
              <Box>
                {job.featured && <Chip icon={<BoltRounded />} label={t('job.featured')} color="secondary" size="small" sx={{ mb: 1, fontWeight: 700 }} />}
                <Typography variant="h4" component="h1" sx={{ fontSize: { xs: '1.6rem', md: '2.1rem' } }}>{job.title}</Typography>
                <Stack direction="row" spacing={0.75} sx={{ alignItems: 'center', mt: 0.5 }}>
                  <Typography component={Link} href={`/companies/${job.company?.slug}`} color="primary" fontWeight={600} sx={{ textDecoration: 'none' }}>
                    {job.company?.name}
                  </Typography>
                  {job.company?.verified && <Chip icon={<Verified />} label={t('job.verified')} size="small" color="info" variant="outlined" sx={{ height: 24 }} />}
                </Stack>
              </Box>
            </Stack>

            <Grid container spacing={1.5} sx={{ mt: 3 }}>
              {meta.map((m, i) => (
                <Grid key={i} size={{ xs: 12, sm: 6 }}>
                  <Stack direction="row" spacing={1} sx={{ alignItems: 'center', color: m.color ?? 'text.secondary' }}>
                    {m.icon}
                    <Typography fontWeight={500}>{m.text}</Typography>
                  </Stack>
                </Grid>
              ))}
            </Grid>
            <Stack direction="row" sx={{ mt: 2, flexWrap: 'wrap', gap: 1 }}>
              {job.category && <Chip sx={{ maxWidth: '100%' }} label={catName(job.category)} component={Link} href={`/jobs?category=${job.category.slug}`} clickable />}
              <Chip icon={<VisibilityOutlined />} label={t('job.views', { n: job.views })} variant="outlined" />
            </Stack>


            <Divider sx={{ my: 4 }} />
            <Typography variant="h6" gutterBottom>{t('job.description')}</Typography>
            <Typography sx={{ whiteSpace: 'pre-line', lineHeight: 1.8 }}>{job.description}</Typography>
            {job.requirements && (
              <>
                <Typography variant="h6" sx={{ mt: 4 }} gutterBottom>{t('job.requirements')}</Typography>
                <Typography sx={{ whiteSpace: 'pre-line', lineHeight: 1.8 }}>{job.requirements}</Typography>
              </>
            )}
          </Paper>
        </Grid>

        <Grid size={{ xs: 12, md: 4 }}>
          <Stack spacing={3} sx={{ position: { md: 'sticky' }, top: 88 }}>
            <Paper variant="outlined" sx={{ p: 3, display: { xs: 'none', md: 'block' } }}>{actionBox}</Paper>
            {job.company?.about && (
              <Paper variant="outlined" sx={{ p: 3 }}>
                <Typography variant="h6" gutterBottom>{t('job.about')}</Typography>
                <Typography color="text.secondary" sx={{ mb: 2 }}>{job.company.about}</Typography>
                <Button component={Link} href={`/companies/${job.company.slug}`} size="small">{job.company.name} →</Button>
              </Paper>
            )}
          </Stack>
        </Grid>
      </Grid>

      {similar.length > 0 && (
        <Box sx={{ mt: 6 }}>
          <Typography variant="h5" sx={{ mb: 2 }}>{t('job.similar')}</Typography>
          <Grid container spacing={2}>
            {similar.map((j) => (
              <Grid key={j.id} size={{ xs: 12, md: 6 }}><JobCard job={j} compact /></Grid>
            ))}
          </Grid>
        </Box>
      )}

      {/* Phone: sticky action bar, always within thumb reach */}
      <Box
        sx={{
          display: { xs: 'flex', md: 'none' }, position: 'fixed', left: 0, right: 0, bottom: 0, zIndex: 1100, gap: 1, alignItems: 'center',
          px: 2, pt: 1.5, pb: 'calc(12px + env(safe-area-inset-bottom))',
          bgcolor: 'rgba(255,255,255,.94)', backdropFilter: 'blur(16px)', borderTop: 1, borderColor: 'divider',
          '.dark &': { bgcolor: 'rgba(11,18,32,.94)' },
        }}
      >
        <IconButton onClick={toggleSave} loading={saving} disabled={user?.role === 'EMPLOYER' || user?.role === 'ADMIN'} aria-label={t('job.save')} sx={{ border: 1, borderColor: 'divider', width: 48, height: 48, color: job.saved ? 'primary.main' : undefined }}>
          {job.saved ? <Bookmark /> : <BookmarkBorder />}
        </IconButton>
        <IconButton component="a" target="_blank" aria-label={t('job.share')} href={`https://wa.me/?text=${encodeURIComponent(`${job.title} – ${job.company?.name}\n${shareUrl}`)}`} sx={{ border: 1, borderColor: 'divider', width: 48, height: 48, color: '#25D366' }}>
          <WhatsApp />
        </IconButton>
        {job.applied ? (
          <Button fullWidth size="large" variant="contained" color="success" startIcon={<CheckCircle />} disabled sx={{ height: 48 }}>{t('job.applied')}</Button>
        ) : (
          <Button fullWidth size="large" variant="contained" onClick={onApplyClick} disabled={!canApply || job.isOwner} sx={{ height: 48 }}>{t('job.apply')}</Button>
        )}
      </Box>

      {applyOpen && (
        <ApplyDialog
          job={job}
          onClose={() => setApplyOpen(false)}
          onDone={() => {
            setApplyOpen(false);
            setJob({ ...job, applied: true });
            toast(t('apply.success'));
          }}
        />
      )}
    </Container>
  );
}

function ApplyDialog({ job, onClose, onDone }: { job: Job; onClose: () => void; onDone: () => void }) {
  const { t } = useI18n();
  const toast = useToast();
  const mobile = useMobile();
  const [profileCv, setProfileCv] = useState<string | null>(null);
  const [source, setSource] = useState<'profile' | 'upload'>('upload');
  const [file, setFile] = useState<File | null>(null);
  const [cover, setCover] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api<{ cvName?: string }>('/profile').then((p) => {
      if (p.cvName) {
        setProfileCv(p.cvName);
        setSource('profile');
      }
    }).catch(() => undefined);
  }, []);

  const submit = async () => {
    setBusy(true);
    try {
      const fd = new FormData();
      if (source === 'upload' && file) fd.append('cv', file);
      if (cover) fd.append('coverLetter', cover);
      await api(`/applications/${job.id}`, { method: 'POST', body: fd });
      onDone();
    } catch (e) {
      toast((e as Error).message, 'error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open onClose={onClose} fullWidth maxWidth="sm" fullScreen={mobile}>
      <DialogTitle sx={{ fontWeight: 700, pt: mobile ? 'calc(16px + env(safe-area-inset-top))' : undefined }}>{t('apply.title', { title: job.title })}</DialogTitle>
      <DialogContent>
        <Stack spacing={2.5} sx={{ mt: 1 }}>
          {profileCv && (
            <RadioGroup value={source} onChange={(e) => setSource(e.target.value as 'profile' | 'upload')}>
              <FormControlLabel value="profile" control={<Radio />} label={t('apply.useProfileCv', { name: profileCv })} />
              <FormControlLabel value="upload" control={<Radio />} label={t('apply.uploadCv')} />
            </RadioGroup>
          )}
          {source === 'upload' && (
            <Button component="label" variant="outlined" startIcon={<UploadFile />} sx={{ py: 2, borderStyle: 'dashed', borderRadius: '12px' }}>
              {file ? file.name : t('apply.uploadCv')}
              <input hidden type="file" accept=".pdf,.doc,.docx" onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
            </Button>
          )}
          <TextField label={t('apply.coverLetter')} multiline minRows={4} value={cover} onChange={(e) => setCover(e.target.value)} />
        </Stack>
      </DialogContent>
      <DialogActions sx={{ p: 3, pt: 0, pb: mobile ? 'calc(24px + env(safe-area-inset-bottom))' : 3 }}>
        <Button onClick={onClose}>{t('common.cancel')}</Button>
        <Button variant="contained" size={mobile ? 'large' : 'medium'} sx={{ flex: mobile ? 1 : undefined }} onClick={submit} loading={busy} disabled={(source === 'upload' && !file)}>
          {t('apply.submit')}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
