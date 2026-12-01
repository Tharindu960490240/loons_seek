'use client';
import { useEffect, useState } from 'react';
import { Autocomplete, Box, Button, Chip, FormControl, Grid, InputLabel, MenuItem, Paper, Select, Stack, TextField, Typography } from '@mui/material';
import UploadFile from '@mui/icons-material/UploadFile';
import Download from '@mui/icons-material/Download';
import Description from '@mui/icons-material/DescriptionOutlined';
import { DatePicker } from '@mui/x-date-pickers/DatePicker';
import dayjs from 'dayjs';
import { api, downloadFile, type Lang } from '@/lib/api';
import { DISTRICTS } from '@/lib/constants';
import { useI18n, LANG_LABELS } from '@/lib/i18n';
import { useAuth } from '@/lib/auth';
import { useToast } from '@/components/Toast';
import { useBusy } from '@/lib/useBusy';
import ChangePasswordCard from '@/components/ChangePasswordCard';
import Loader from '@/components/Loader';

type Profile = { headline?: string | null; summary?: string | null; district?: string | null; skills: string[]; experience?: number | null; cvName?: string | null; availableFrom?: string | null };

export default function ProfilePage() {
  const { t, setLang } = useI18n();
  const { user, refresh } = useAuth();
  const toast = useToast();
  const [account, setAccount] = useState({ name: user?.name ?? '', phone: user?.phone ?? '', language: user?.language ?? ('EN' as Lang) });
  const [p, setP] = useState<Profile | null>(null);
  const { run, isBusy, anyBusy } = useBusy();

  useEffect(() => {
    api<Profile>('/profile').then(setP).catch(() => undefined);
  }, []);

  const save = () =>
    run('save', async () => {
      await api('/auth/me', { method: 'PATCH', json: { ...account, phone: account.phone || '' } });
      await api('/profile', {
        method: 'PUT',
        json: { headline: p?.headline || undefined, summary: p?.summary || undefined, district: p?.district || undefined, skills: p?.skills ?? [], experience: p?.experience ?? undefined, availableFrom: p?.availableFrom || undefined },
      });
      setLang(account.language);
      await refresh();
      toast(t('common.saved'));
    });

  const uploadCv = (file?: File) => {
    if (!file) return;
    const fd = new FormData();
    fd.append('cv', file);
    return run('cv', async () => {
      setP(await api<Profile>('/profile/cv', { method: 'POST', body: fd }));
      toast(t('common.saved'));
    });
  };

  if (!p) return <Loader />;

  return (
    <Grid container spacing={3}>
      <Grid size={{ xs: 12, md: 8 }}>
        <Paper variant="outlined" sx={{ p: 3 }}>
          <Stack spacing={2.5}>
            <Grid container spacing={2}>
              <Grid size={{ xs: 12, sm: 6 }}><TextField label={t('auth.name')} value={account.name} onChange={(e) => setAccount({ ...account, name: e.target.value })} /></Grid>
              <Grid size={{ xs: 12, sm: 6 }}><TextField label={t('auth.phone')} value={account.phone} onChange={(e) => setAccount({ ...account, phone: e.target.value })} placeholder="077 123 4567" /></Grid>
            </Grid>
            <TextField label={t('profile.headline')} value={p.headline ?? ''} onChange={(e) => setP({ ...p, headline: e.target.value })} />
            <TextField label={t('profile.summary')} multiline minRows={4} value={p.summary ?? ''} onChange={(e) => setP({ ...p, summary: e.target.value })} />
            <Grid container spacing={2}>
              <Grid size={{ xs: 12, sm: 6 }}>
                <FormControl fullWidth>
                  <InputLabel>{t('filters.district')}</InputLabel>
                  <Select label={t('filters.district')} value={p.district ?? ''} onChange={(e) => setP({ ...p, district: e.target.value })}>
                    {DISTRICTS.map((d) => <MenuItem key={d} value={d}>{d}</MenuItem>)}
                  </Select>
                </FormControl>
              </Grid>
              <Grid size={{ xs: 12, sm: 6 }}>
                <TextField type="number" label={t('profile.experience')} value={p.experience ?? ''} onChange={(e) => setP({ ...p, experience: e.target.value === '' ? null : Number(e.target.value) })} slotProps={{ htmlInput: { min: 0, max: 60 } }} />
              </Grid>
            </Grid>
            <DatePicker
              label={t('profile.availableFrom')}
              value={p.availableFrom ? dayjs(p.availableFrom) : null}
              onChange={(v) => setP({ ...p, availableFrom: v?.isValid() ? v.format('YYYY-MM-DD') : null })}
              disablePast
              format="DD MMM YYYY"
              slotProps={{ textField: { fullWidth: true }, field: { clearable: true } }}
            />
            <Autocomplete
              multiple freeSolo options={[] as string[]} value={p.skills}
              onChange={(_, v) => setP({ ...p, skills: v as string[] })}
              renderValue={(value, getItemProps) => value.map((option, index) => <Chip label={option} {...getItemProps({ index })} key={option} />)}
              renderInput={(params) => <TextField {...params} label={t('profile.skills')} />}
            />
            <FormControl fullWidth>
              <InputLabel>{t('profile.language')}</InputLabel>
              <Select label={t('profile.language')} value={account.language} onChange={(e) => setAccount({ ...account, language: e.target.value as Lang })}>
                {(Object.keys(LANG_LABELS) as Lang[]).map((l) => <MenuItem key={l} value={l}>{LANG_LABELS[l]}</MenuItem>)}
              </Select>
            </FormControl>
            <Box><Button variant="contained" size="large" onClick={save} loading={isBusy('save')} disabled={anyBusy && !isBusy('save')}>{t('common.save')}</Button></Box>
          </Stack>
        </Paper>
      </Grid>
      <Grid size={{ xs: 12, md: 4 }}>
        <Paper variant="outlined" sx={{ p: 3 }}>
          <Typography variant="h6" gutterBottom>{t('profile.cv')}</Typography>
          {p.cvName ? (
            <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center', p: 1.5, borderRadius: '12px', bgcolor: 'action.hover', mb: 2 }}>
              <Description color="primary" />
              <Typography sx={{ flex: 1 }} noWrap>{p.cvName}</Typography>
              <Button size="small" startIcon={<Download />} onClick={() => run('download', () => downloadFile('/profile/cv', p.cvName ?? 'cv'))} loading={isBusy('download')} loadingPosition="start">CV</Button>
            </Stack>
          ) : (
            <Typography color="text.secondary" sx={{ mb: 2 }}>{t('profile.noCv')}</Typography>
          )}
          <Button component="label" variant="outlined" fullWidth startIcon={<UploadFile />} sx={{ py: 1.5, borderStyle: 'dashed' }} loading={isBusy('cv')} loadingPosition="start" disabled={anyBusy && !isBusy('cv')}>
            {t('profile.uploadCv')}
            <input hidden type="file" accept=".pdf,.doc,.docx" onChange={(e) => { uploadCv(e.target.files?.[0]); e.target.value = ''; }} />
          </Button>
          <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 1 }}>PDF / Word · max 4 MB</Typography>
        </Paper>
        <Box sx={{ mt: 3 }}><ChangePasswordCard /></Box>
      </Grid>
    </Grid>
  );
}
