'use client';
import Link from 'next/link';
import { use, useEffect, useState } from 'react';
import {
  Alert, Avatar, Box, Button, Card, Chip, Collapse, Dialog, DialogActions, DialogContent, DialogTitle,
  MenuItem, Select, Stack, Tab, Tabs, TextField, Typography,
} from '@mui/material';
import { DateTimePicker } from '@mui/x-date-pickers/DateTimePicker';
import dayjs, { type Dayjs } from 'dayjs';
import EventAvailable from '@mui/icons-material/EventAvailableOutlined';
import ArrowBack from '@mui/icons-material/ArrowBack';
import Download from '@mui/icons-material/Download';
import Phone from '@mui/icons-material/PhoneOutlined';
import Email from '@mui/icons-material/EmailOutlined';
import WhatsApp from '@mui/icons-material/WhatsApp';
import { api, downloadFile } from '@/lib/api';
import { EmptyState, StatusChip } from '@/components/ui';
import { Spinner } from '@/components/Loader';
import { useBusy } from '@/lib/useBusy';
import { initials, timeAgo } from '@/lib/constants';
import { useI18n } from '@/lib/i18n';
import { useToast } from '@/components/Toast';
import { LK_TZ } from '@/components/Providers';
import { useMobile } from '@/lib/useMobile';
import Loader from '@/components/Loader';

const STATUSES = ['SUBMITTED', 'VIEWED', 'SHORTLISTED', 'REJECTED', 'HIRED'];
type Applicant = {
  id: string; status: string; createdAt: string; coverLetter?: string | null; cvName?: string | null;
  interviewAt?: string | null; interviewLocation?: string | null; interviewNote?: string | null;
  user: { name: string; email: string; phone?: string | null; profile?: { headline?: string; district?: string; skills: string[]; experience?: number; availableFrom?: string | null } | null };
};

export default function ApplicantsPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { t } = useI18n();
  const toast = useToast();
  const [data, setData] = useState<{ job: { title: string }; applications: Applicant[] } | null>(null);
  const [filter, setFilter] = useState('ALL');
  const [open, setOpen] = useState<string | null>(null);
  const [scheduling, setScheduling] = useState<Applicant | null>(null);
  const { run, isBusy } = useBusy();
  // The status the employer just picked, shown straight away while the server saves it
  const [pending, setPending] = useState<Record<string, string>>({});

  const load = () => api(`/applications/job/${id}`).then(setData);
  useEffect(() => {
    load();
  }, [id]);

  const setStatus = async (appId: string, status: string) => {
    setPending((p) => ({ ...p, [appId]: status }));
    await run(`status:${appId}`, async () => {
      await api(`/applications/${appId}/status`, { method: 'PATCH', json: { status } });
      await load();
      toast(t(`status.${status}`));
    });
    setPending(({ [appId]: _, ...rest }) => rest); // on failure this falls back to the saved status
  };

  const getCv = (a: Applicant) =>
    run(`cv:${a.id}`, async () => {
      await downloadFile(`/applications/${a.id}/cv`, a.cvName ?? `${a.user.name}-cv.pdf`);
      if (a.status === 'SUBMITTED') await load(); // downloading marks the application as viewed
    });

  if (!data) return <Loader />;
  const list = data.applications.filter((a) => filter === 'ALL' || a.status === filter);
  const count = (s: string) => data.applications.filter((a) => a.status === s).length;

  return (
    <Stack spacing={2}>
      <Box>
        <Button component={Link} href="/employer" startIcon={<ArrowBack />}>{t('common.back')}</Button>
        <Typography variant="h5" sx={{ mt: 1 }}>{t('emp.applicants')}: {data.job.title}</Typography>
      </Box>
      <Tabs value={filter} onChange={(_, v) => setFilter(v)} variant="scrollable" allowScrollButtonsMobile>
        <Tab value="ALL" label={`${t('admin.filter.ALL')} (${data.applications.length})`} />
        {STATUSES.map((s) => <Tab key={s} value={s} label={`${t(`status.${s}`)} (${count(s)})`} />)}
      </Tabs>
      {list.length === 0 && <EmptyState title={t('dash.empty')} />}
      {list.map((a) => (
        <Card key={a.id} sx={{ p: 2.5 }}>
          <Stack direction={{ xs: 'column', md: 'row' }} spacing={2} sx={{ alignItems: { md: 'center' } }}>
            <Stack direction="row" spacing={2} sx={{ flex: 1, minWidth: 0, cursor: 'pointer' }} onClick={() => setOpen(open === a.id ? null : a.id)}>
              <Avatar sx={{ bgcolor: 'primary.main', width: 48, height: 48 }}>{initials(a.user.name)}</Avatar>
              <Box sx={{ minWidth: 0 }}>
                <Typography fontWeight={700}>{a.user.name}</Typography>
                <Typography variant="body2" color="text.secondary" noWrap>
                  {[a.user.profile?.headline, a.user.profile?.district, a.user.profile?.experience != null && `${a.user.profile.experience} yrs`].filter(Boolean).join(' · ')}
                </Typography>
                <Typography variant="caption" color="text.secondary">{timeAgo(a.createdAt, t)}</Typography>
                {a.interviewAt && (
                  <Chip
                    size="small" color="info" variant="outlined" icon={<EventAvailable />} sx={{ ml: { sm: 1 }, mt: { xs: 0.5, sm: 0 }, maxWidth: '100%' }}
                    label={`${t('dash.interview')}: ${dayjs(a.interviewAt).tz(LK_TZ).format('ddd D MMM, h:mm A')}`}
                  />
                )}
              </Box>
            </Stack>
            <Stack direction="row" sx={{ alignItems: 'center', flexWrap: 'wrap', gap: 1, '& > *': { flex: { xs: '1 1 auto', md: '0 0 auto' } } }}>
              <Button variant="outlined" startIcon={<Download />} onClick={() => getCv(a)} loading={isBusy(`cv:${a.id}`)} loadingPosition="start">{t('emp.downloadCv')}</Button>
              <Button variant={a.interviewAt ? 'text' : 'contained'} color="secondary" startIcon={<EventAvailable />} onClick={() => setScheduling(a)}>
                {a.interviewAt ? t('emp.reschedule') : t('emp.scheduleInterview')}
              </Button>
              <Select
                size="small"
                value={pending[a.id] ?? a.status}
                onChange={(e) => setStatus(a.id, e.target.value)}
                disabled={isBusy(`status:${a.id}`)}
                renderValue={(v) => <StatusChip status={v} />}
                // While saving, the arrow becomes the spinner
                IconComponent={isBusy(`status:${a.id}`) ? () => <Box sx={{ mr: 1.25, display: 'grid' }}><Spinner size={20} /></Box> : undefined}
                sx={{ minWidth: 150, borderRadius: 999, '&.Mui-disabled .MuiSelect-select': { WebkitTextFillColor: 'unset' } }}
              >
                {STATUSES.map((s) => <MenuItem key={s} value={s}>{t(`status.${s}`)}</MenuItem>)}
              </Select>
            </Stack>
          </Stack>
          <Collapse in={open === a.id}>
            <Box sx={{ mt: 2, pt: 2, borderTop: 1, borderColor: 'divider' }}>
              <Stack direction="row" spacing={1} sx={{ mb: 2, flexWrap: 'wrap', rowGap: 1 }}>
                <Chip icon={<Email />} label={a.user.email} component="a" href={`mailto:${a.user.email}`} clickable />
                {a.user.phone && <Chip icon={<Phone />} label={`+${a.user.phone}`} component="a" href={`tel:+${a.user.phone}`} clickable />}
                {a.user.phone && <Chip icon={<WhatsApp />} label="WhatsApp" component="a" href={`https://wa.me/${a.user.phone}`} target="_blank" clickable sx={{ color: '#128C7E' }} />}
              </Stack>
              {a.user.profile?.availableFrom && (
                <Typography variant="body2" sx={{ mb: 1.5 }}>{t('profile.availableFrom')}: <b>{dayjs(a.user.profile.availableFrom).format('D MMM YYYY')}</b></Typography>
              )}
              {!!a.user.profile?.skills?.length && (
                <Stack direction="row" spacing={1} sx={{ mb: 2, flexWrap: 'wrap', rowGap: 1 }}>
                  {a.user.profile.skills.map((s) => <Chip key={s} size="small" label={s} variant="outlined" />)}
                </Stack>
              )}
              {a.coverLetter && <Typography sx={{ whiteSpace: 'pre-line' }} color="text.secondary">{a.coverLetter}</Typography>}
            </Box>
          </Collapse>
        </Card>
      ))}
      {scheduling && (
        <InterviewDialog
          applicant={scheduling}
          onClose={() => setScheduling(null)}
          onDone={() => {
            setScheduling(null);
            toast(t('emp.interviewSent'));
            load();
          }}
        />
      )}
    </Stack>
  );
}

function InterviewDialog({ applicant, onClose, onDone }: { applicant: Applicant; onClose: () => void; onDone: () => void }) {
  const { t } = useI18n();
  const toast = useToast();
  const mobile = useMobile();
  // Default: next weekday at 10:00 AM
  const nextSlot = () => {
    let d = dayjs().tz(LK_TZ).add(1, 'day').hour(10).minute(0).second(0).millisecond(0);
    while (d.day() === 0 || d.day() === 6) d = d.add(1, 'day');
    return d;
  };
  const [when, setWhen] = useState<Dayjs | null>(applicant.interviewAt ? dayjs(applicant.interviewAt).tz(LK_TZ) : nextSlot());
  const [location, setLocation] = useState(applicant.interviewLocation ?? '');
  const [note, setNote] = useState(applicant.interviewNote ?? '');
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    if (!when?.isValid()) return;
    setBusy(true);
    try {
      await api(`/applications/${applicant.id}/interview`, { method: 'POST', json: { interviewAt: when.toISOString(), location: location || undefined, note: note || undefined } });
      onDone();
    } catch (e) {
      toast((e as Error).message, 'error');
      setBusy(false);
    }
  };

  const [cancelling, setCancelling] = useState(false);
  const cancel = async () => {
    setCancelling(true);
    try {
      await api(`/applications/${applicant.id}/interview/cancel`, { method: 'POST' });
      onDone();
    } catch (e) {
      toast((e as Error).message, 'error');
      setCancelling(false);
    }
  };

  return (
    <Dialog open onClose={onClose} fullWidth maxWidth="sm" fullScreen={mobile}>
      <DialogTitle sx={{ fontWeight: 700, pt: mobile ? 'calc(16px + env(safe-area-inset-top))' : undefined }}>{t('emp.scheduleInterview')} · {applicant.user.name}</DialogTitle>
      <DialogContent>
        <Stack spacing={2.5} sx={{ mt: 1 }}>
          <DateTimePicker
            label={t('emp.interviewAt')}
            value={when}
            onChange={setWhen}
            disablePast
            timezone={LK_TZ}
            ampm
            minutesStep={15}
            shouldDisableDate={(d) => d.day() === 0}
            format="ddd, DD MMM YYYY  hh:mm A"
            slotProps={{ textField: { fullWidth: true, required: true, helperText: 'Sri Lanka time (UTC+5:30)' } }}
          />
          <TextField label={t('emp.interviewLocation')} value={location} onChange={(e) => setLocation(e.target.value)} placeholder="e.g. Level 5, 123 Galle Road, Colombo 03 / Google Meet link" />
          <TextField label={t('emp.interviewNote')} value={note} onChange={(e) => setNote(e.target.value)} multiline minRows={3} placeholder="Please bring your NIC and original certificates." />
        </Stack>
      </DialogContent>
      <DialogActions sx={{ p: 3, pt: 0, pb: mobile ? 'calc(24px + env(safe-area-inset-bottom))' : 3, justifyContent: 'space-between', flexWrap: 'wrap', gap: 1 }}>
        <Box>{applicant.interviewAt && <Button color="error" onClick={cancel} loading={cancelling} disabled={busy}>{t('emp.cancelInterview')}</Button>}</Box>
        <Stack direction="row" spacing={1}>
          <Button onClick={onClose} disabled={busy || cancelling}>{t('common.cancel')}</Button>
          <Button variant="contained" onClick={submit} loading={busy} disabled={!when?.isValid() || cancelling}>
            {t('emp.sendInvite')}
          </Button>
        </Stack>
      </DialogActions>
    </Dialog>
  );
}
