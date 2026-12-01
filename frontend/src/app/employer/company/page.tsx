'use client';
import { useEffect, useState } from 'react';
import { Alert, Box, Button, FormControl, Grid, InputLabel, MenuItem, Paper, Select, Stack, TextField, Typography } from '@mui/material';
import UploadFile from '@mui/icons-material/UploadFile';
import Verified from '@mui/icons-material/Verified';
import { api, type CompanyLite } from '@/lib/api';
import { DISTRICTS } from '@/lib/constants';
import { CompanyAvatar } from '@/components/ui';
import { useI18n } from '@/lib/i18n';
import { useAuth } from '@/lib/auth';
import { useToast } from '@/components/Toast';
import { useBusy } from '@/lib/useBusy';
import ChangePasswordCard from '@/components/ChangePasswordCard';
import Loader from '@/components/Loader';

const SIZES = ['1-10', '11-50', '51-200', '201-1000', '1000+'];

export default function CompanyProfilePage() {
  const { t } = useI18n();
  const { refresh } = useAuth();
  const toast = useToast();
  const [c, setC] = useState<CompanyLite | null>(null);
  const { run, isBusy, anyBusy } = useBusy();

  useEffect(() => {
    api<CompanyLite>('/companies/me/profile').then(setC);
  }, []);

  if (!c) return <Loader />;
  const set = (k: keyof CompanyLite) => (e: { target: { value: string } }) => setC({ ...c, [k]: e.target.value });

  const save = () =>
    run('save', async () => {
      await api('/companies/me/profile', {
        method: 'PUT',
        json: { name: c.name, website: c.website || undefined, about: c.about || undefined, industry: c.industry || undefined, district: c.district || undefined, size: c.size || undefined },
      });
      await refresh();
      toast(t('common.saved'));
    });

  const uploadLogo = (file?: File) => {
    if (!file) return;
    const fd = new FormData();
    fd.append('logo', file);
    return run('logo', async () => {
      setC(await api('/companies/me/logo', { method: 'POST', body: fd }));
      toast(t('common.saved'));
    });
  };

  return (
    <Stack spacing={3}>
    <Paper variant="outlined" sx={{ p: { xs: 2.5, md: 4 } }}>
      <Stack spacing={3}>
        <Stack direction="row" spacing={3} sx={{ alignItems: 'center' }}>
          <CompanyAvatar company={c} size={88} />
          <Box>
            <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
              <Typography variant="h6">{c.name}</Typography>
              {c.verified && <Verified color="info" />}
            </Stack>
            <Button component="label" startIcon={<UploadFile />} size="small" sx={{ mt: 1 }} loading={isBusy('logo')} loadingPosition="start" disabled={anyBusy && !isBusy('logo')}>
              {t('form.logo')}
              <input hidden type="file" accept="image/png,image/jpeg,image/webp" onChange={(e) => { uploadLogo(e.target.files?.[0]); e.target.value = ''; }} />
            </Button>
          </Box>
        </Stack>
        {!c.verified && <Alert severity="info">{t('emp.pendingNote')}</Alert>}
        <Grid container spacing={2}>
          <Grid size={{ xs: 12, sm: 6 }}><TextField label={t('auth.company')} value={c.name} onChange={set('name')} /></Grid>
          <Grid size={{ xs: 12, sm: 6 }}><TextField label={t('form.website')} value={c.website ?? ''} onChange={set('website')} placeholder="https://" /></Grid>
          <Grid size={{ xs: 12, sm: 4 }}><TextField label={t('form.industry')} value={c.industry ?? ''} onChange={set('industry')} /></Grid>
          <Grid size={{ xs: 6, sm: 4 }}>
            <FormControl fullWidth>
              <InputLabel>{t('filters.district')}</InputLabel>
              <Select label={t('filters.district')} value={c.district ?? ''} onChange={set('district')}>
                {DISTRICTS.map((d) => <MenuItem key={d} value={d}>{d}</MenuItem>)}
              </Select>
            </FormControl>
          </Grid>
          <Grid size={{ xs: 6, sm: 4 }}>
            <FormControl fullWidth>
              <InputLabel>{t('form.size')}</InputLabel>
              <Select label={t('form.size')} value={c.size ?? ''} onChange={set('size')}>
                {SIZES.map((s) => <MenuItem key={s} value={s}>{s}</MenuItem>)}
              </Select>
            </FormControl>
          </Grid>
        </Grid>
        <TextField label={t('form.about')} value={c.about ?? ''} onChange={set('about')} multiline minRows={5} />
        <Box><Button variant="contained" size="large" onClick={save} loading={isBusy('save')} disabled={anyBusy && !isBusy('save')}>{t('common.save')}</Button></Box>
      </Stack>
    </Paper>
    <Box sx={{ maxWidth: 560 }}><ChangePasswordCard /></Box>
    </Stack>
  );
}
