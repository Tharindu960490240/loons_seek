'use client';
import { useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useState } from 'react';
import {
  Alert, Box, Button, Card, Checkbox, Chip, FormControl, FormControlLabel, FormGroup, FormLabel, Grid, IconButton,
  InputLabel, MenuItem, Paper, Select, Stack, TextField, ToggleButton, ToggleButtonGroup, Typography,
} from '@mui/material';
import DeleteOutline from '@mui/icons-material/DeleteOutline';
import WhatsApp from '@mui/icons-material/WhatsApp';
import Sms from '@mui/icons-material/SmsOutlined';
import Email from '@mui/icons-material/EmailOutlined';
import { TimePicker } from '@mui/x-date-pickers/TimePicker';
import dayjs, { type Dayjs } from 'dayjs';
import { LK_TZ } from '@/components/Providers';
import { api, type Category } from '@/lib/api';
import { DISTRICTS } from '@/lib/constants';
import { useI18n } from '@/lib/i18n';
import { useAuth } from '@/lib/auth';
import { useToast } from '@/components/Toast';
import { useBusy } from '@/lib/useBusy';
import { BusySwitch } from '@/components/ui';
import Loader from '@/components/Loader';

type Channel = 'EMAIL' | 'SMS' | 'WHATSAPP';
type AlertRow = { id: string; keywords?: string; district?: string; category?: Category | null; channels: Channel[]; frequency: 'INSTANT' | 'DAILY'; active: boolean; digestTime?: string };
const CH_ICON: Record<Channel, React.ReactElement> = { EMAIL: <Email fontSize="small" />, SMS: <Sms fontSize="small" />, WHATSAPP: <WhatsApp fontSize="small" /> };

function AlertsInner() {
  const { t, catName } = useI18n();
  const { user } = useAuth();
  const toast = useToast();
  const params = useSearchParams();
  const [alerts, setAlerts] = useState<AlertRow[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [form, setForm] = useState({
    keywords: params.get('keywords') ?? '',
    district: params.get('district') ?? '',
    categoryId: '',
    channels: ['EMAIL'] as Channel[],
    frequency: 'INSTANT' as 'INSTANT' | 'DAILY',
  });
  const [digest, setDigest] = useState<Dayjs | null>(dayjs().tz(LK_TZ).hour(8).minute(0));

  const [digestMode, setDigestMode] = useState<'scheduled' | 'daily'>('scheduled');
  const { run, isBusy, anyBusy } = useBusy();
  // Channels switched on by the server (email only until SMS/WhatsApp are set up)
  const [enabled, setEnabled] = useState<Channel[]>(['EMAIL']);
  const emailOnly = enabled.length === 1 && enabled[0] === 'EMAIL';
  const load = () => api<AlertRow[]>('/alerts').then(setAlerts).catch(() => undefined);
  useEffect(() => {
    load();
    api<{ digestMode: 'scheduled' | 'daily'; alertChannels?: Channel[] }>('/meta/config')
      .then((c) => {
        setDigestMode(c.digestMode);
        if (c.alertChannels?.length) setEnabled(c.alertChannels);
      })
      .catch(() => undefined);
    api<Category[]>('/meta/categories').then(setCategories).catch(() => undefined);
  }, []);

  const toggleChannel = (c: Channel) =>
    setForm({ ...form, channels: form.channels.includes(c) ? form.channels.filter((x) => x !== c) : [...form.channels, c] });

  const create = () =>
    run('create', async () => {
      await api('/alerts', {
        method: 'POST',
        json: {
          ...form,
          keywords: form.keywords || undefined,
          district: form.district || undefined,
          categoryId: form.categoryId || undefined,
          digestTime: form.frequency === 'DAILY' && digestMode === 'scheduled' && digest?.isValid() ? digest.minute(digest.minute() < 30 ? 0 : 30).format('HH:mm') : undefined,
        },
      });
      await load();
      toast(t('common.saved'));
      setForm({ ...form, keywords: '', district: '', categoryId: '' });
    });

  const toggleActive = (a: AlertRow) =>
    run(`toggle:${a.id}`, async () => {
      await api(`/alerts/${a.id}`, { method: 'PATCH', json: { channels: a.channels, active: !a.active } });
      await load();
      toast(a.active ? t('alerts.paused') : t('alerts.resumed'), 'info');
    });

  const remove = (id: string) =>
    run(`delete:${id}`, async () => {
      await api(`/alerts/${id}`, { method: 'DELETE' });
      await load();
      toast(t('alerts.deleted'), 'info');
    });

  return (
    <Grid container spacing={3}>
      <Grid size={{ xs: 12, md: 5 }}>
        <Paper variant="outlined" sx={{ p: 3 }}>
          <Typography variant="h6" sx={{ mb: 2 }}>{t('alerts.new')}</Typography>
          <Stack spacing={2}>
            <TextField label={t('alerts.keywords')} value={form.keywords} onChange={(e) => setForm({ ...form, keywords: e.target.value })} placeholder="e.g. accountant" />
            <FormControl fullWidth>
              <InputLabel>{t('filters.category')}</InputLabel>
              <Select label={t('filters.category')} value={form.categoryId} onChange={(e) => setForm({ ...form, categoryId: e.target.value })}>
                <MenuItem value="">{t('alerts.anyCategory')}</MenuItem>
                {categories.map((c) => <MenuItem key={c.id} value={c.id}>{catName(c)}</MenuItem>)}
              </Select>
            </FormControl>
            <FormControl fullWidth>
              <InputLabel>{t('filters.district')}</InputLabel>
              <Select label={t('filters.district')} value={form.district} onChange={(e) => setForm({ ...form, district: e.target.value })}>
                <MenuItem value="">{t('alerts.anyDistrict')}</MenuItem>
                {DISTRICTS.map((d) => <MenuItem key={d} value={d}>{d}</MenuItem>)}
              </Select>
            </FormControl>
            {emailOnly ? (
              <Alert severity="info" icon={<Email fontSize="small" />} sx={{ borderRadius: '12px' }}>
                {t('alerts.byEmail', { email: user?.email ?? '' })}
              </Alert>
            ) : (
              <>
                <FormControl>
                  <FormLabel sx={{ mb: 1 }}>{t('alerts.channels')}</FormLabel>
                  <FormGroup row>
                    {(['WHATSAPP', 'SMS', 'EMAIL'] as Channel[]).filter((c) => enabled.includes(c)).map((c) => (
                      <FormControlLabel
                        key={c}
                        control={<Checkbox checked={form.channels.includes(c)} onChange={() => toggleChannel(c)} disabled={c !== 'EMAIL' && !user?.phone} />}
                        label={<Stack direction="row" spacing={0.5} sx={{ alignItems: 'center' }}>{CH_ICON[c]}<span>{t(`alerts.${c}`)}</span></Stack>}
                      />
                    ))}
                  </FormGroup>
                </FormControl>
                {!user?.phone && <Alert severity="info">{t('alerts.phoneNeeded')}</Alert>}
              </>
            )}
            <Box>
              <FormLabel>{t('alerts.frequency')}</FormLabel>
              <ToggleButtonGroup exclusive fullWidth color="primary" value={form.frequency} onChange={(_, v) => v && setForm({ ...form, frequency: v })} sx={{ mt: 1 }}>
                <ToggleButton value="INSTANT">{t('alerts.INSTANT')}</ToggleButton>
                <ToggleButton value="DAILY">{t('alerts.DAILY')}</ToggleButton>
              </ToggleButtonGroup>
            </Box>
            {form.frequency === 'DAILY' && digestMode === 'daily' && (
              <Alert severity="info" variant="outlined">{t('alerts.fixedTime')}</Alert>
            )}
            {form.frequency === 'DAILY' && digestMode === 'scheduled' && (
              <TimePicker
                label={t('alerts.digestTime')}
                value={digest}
                onChange={setDigest}
                timezone={LK_TZ}
                ampm
                minutesStep={30}
                timeSteps={{ minutes: 30 }}
                views={['hours', 'minutes']}
                format="hh:mm A"
                slotProps={{ textField: { fullWidth: true, helperText: 'Sri Lanka time' } }}
              />
            )}
            <Button variant="contained" size="large" onClick={create} loading={isBusy('create')} disabled={!form.channels.length || (anyBusy && !isBusy('create'))}>{t('common.save')}</Button>
          </Stack>
        </Paper>
      </Grid>
      <Grid size={{ xs: 12, md: 7 }}>
        <Stack spacing={2}>
          {alerts.length === 0 && <Typography color="text.secondary">{t('dash.empty')}</Typography>}
          {alerts.map((a) => (
            <Card key={a.id} sx={{ p: 2.5, opacity: a.active ? 1 : 0.6 }}>
              <Stack direction="row" sx={{ alignItems: 'flex-start', justifyContent: 'space-between' }}>
                <Box>
                  <Typography fontWeight={700}>{a.keywords || catName(a.category) || t('nav.findJobs')}</Typography>
                  <Typography variant="body2" color="text.secondary">
                    {[a.category && catName(a.category), a.district || t('alerts.anyDistrict')].filter(Boolean).join(' · ')}
                  </Typography>
                  <Stack direction="row" spacing={1} sx={{ mt: 1.5, flexWrap: 'wrap', rowGap: 1 }}>
                    {a.channels.filter((c) => enabled.includes(c)).map((c) => <Chip key={c} size="small" icon={CH_ICON[c]} label={t(`alerts.${c}`)} />)}
                    <Chip size="small" variant="outlined" label={a.frequency === 'DAILY' && a.digestTime && digestMode === 'scheduled' ? `${t('alerts.DAILY')} · ${dayjs(`2000-01-01T${a.digestTime}`).format('h:mm A')}` : t(`alerts.${a.frequency}`)} />
                  </Stack>
                </Box>
                <Stack direction="row" sx={{ alignItems: 'center' }}>
                  <BusySwitch checked={a.active} onChange={() => toggleActive(a)} loading={isBusy(`toggle:${a.id}`)} disabled={anyBusy && !isBusy(`toggle:${a.id}`)} slotProps={{ input: { 'aria-label': a.keywords || t('alerts.title') } }} />
                  <IconButton onClick={() => remove(a.id)} loading={isBusy(`delete:${a.id}`)} disabled={anyBusy && !isBusy(`delete:${a.id}`)} aria-label={t('common.delete')}><DeleteOutline /></IconButton>
                </Stack>
              </Stack>
            </Card>
          ))}
        </Stack>
      </Grid>
    </Grid>
  );
}

export default function AlertsPage() {
  return <Suspense fallback={<Loader />}><AlertsInner /></Suspense>;
}
