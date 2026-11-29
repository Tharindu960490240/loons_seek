'use client';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import {
  Alert, Box, Button, FormControl, FormControlLabel, Grid, InputLabel, MenuItem, Paper,
  Select, Stack, Switch, TextField, ToggleButton, ToggleButtonGroup, Typography,
} from '@mui/material';
import { DatePicker } from '@mui/x-date-pickers/DatePicker';
import dayjs, { type Dayjs } from 'dayjs';
import { api, type Category, type Job } from '@/lib/api';
import { LK_TZ } from './Providers';
import { DISTRICTS, JOB_TYPES, WORK_MODES } from '@/lib/constants';
import { useI18n } from '@/lib/i18n';
import { useToast } from './Toast';

const empty = {
  title: '', description: '', requirements: '', categoryId: '', district: 'Colombo', city: '',
  type: 'FULL_TIME', workMode: 'ONSITE', salaryMin: '', salaryMax: '', showSalary: true,
};

export default function JobForm({ job }: { job?: Job }) {
  const { t, catName } = useI18n();
  const router = useRouter();
  const toast = useToast();
  const [categories, setCategories] = useState<Category[]>([]);
  const [f, setF] = useState(() =>
    job
      ? { ...empty, ...job, requirements: job.requirements ?? '', city: job.city ?? '', salaryMin: job.salaryMin?.toString() ?? '', salaryMax: job.salaryMax?.toString() ?? '' }
      : empty,
  );
  const [closing, setClosing] = useState<Dayjs | null>(job ? dayjs(job.expiresAt).tz(LK_TZ) : dayjs().tz(LK_TZ).add(30, 'day'));
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api<Category[]>('/meta/categories').then(setCategories);
  }, []);

  const set = (k: keyof typeof empty) => (e: { target: { value: unknown } }) => setF({ ...f, [k]: e.target.value });

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    const body = {
      title: f.title, description: f.description, requirements: f.requirements || undefined,
      categoryId: f.categoryId, district: f.district, city: f.city || undefined,
      type: f.type, workMode: f.workMode, showSalary: f.showSalary,
      salaryMin: f.salaryMin ? Number(f.salaryMin) : undefined,
      salaryMax: f.salaryMax ? Number(f.salaryMax) : undefined,
      closingDate: closing?.isValid() ? closing.format('YYYY-MM-DD') : undefined,
    };
    try {
      const saved = await api<Job>(job ? `/jobs/${job.id}` : '/jobs', { method: job ? 'PATCH' : 'POST', json: body });
      toast(saved.status === 'PENDING' ? t('emp.pendingNote') : t('common.saved'), saved.status === 'PENDING' ? 'info' : 'success');
      router.push('/employer');
    } catch (err) {
      toast((err as Error).message, 'error');
      setBusy(false);
    }
  };

  return (
    <Paper variant="outlined" component="form" onSubmit={submit} sx={{ p: { xs: 2.5, md: 4 } }}>
      <Stack spacing={2.5}>
        <TextField label={t('form.title')} value={f.title} onChange={set('title')} required placeholder="e.g. Accounts Executive" />
        <Grid container spacing={2}>
          <Grid size={{ xs: 12, sm: 6 }}>
            <FormControl fullWidth required>
              <InputLabel>{t('filters.category')}</InputLabel>
              <Select label={t('filters.category')} value={f.categoryId} onChange={set('categoryId')}>
                {categories.map((c) => <MenuItem key={c.id} value={c.id}>{catName(c)}</MenuItem>)}
              </Select>
            </FormControl>
          </Grid>
          <Grid size={{ xs: 6, sm: 3 }}>
            <FormControl fullWidth required>
              <InputLabel>{t('filters.district')}</InputLabel>
              <Select label={t('filters.district')} value={f.district} onChange={set('district')}>
                {DISTRICTS.map((d) => <MenuItem key={d} value={d}>{d}</MenuItem>)}
              </Select>
            </FormControl>
          </Grid>
          <Grid size={{ xs: 6, sm: 3 }}>
            <TextField label={t('form.city')} value={f.city} onChange={set('city')} />
          </Grid>
        </Grid>

        <Box>
          <Typography variant="subtitle2" gutterBottom>{t('filters.type')}</Typography>
          <ToggleButtonGroup exclusive color="primary" value={f.type} onChange={(_, v) => v && setF({ ...f, type: v })} sx={{ flexWrap: 'wrap' }}>
            {JOB_TYPES.map((v) => <ToggleButton key={v} value={v} size="small">{t(`job.${v}`)}</ToggleButton>)}
          </ToggleButtonGroup>
        </Box>
        <Box>
          <Typography variant="subtitle2" gutterBottom>{t('filters.workMode')}</Typography>
          <ToggleButtonGroup exclusive color="primary" value={f.workMode} onChange={(_, v) => v && setF({ ...f, workMode: v })}>
            {WORK_MODES.map((v) => <ToggleButton key={v} value={v} size="small">{t(`job.${v}`)}</ToggleButton>)}
          </ToggleButtonGroup>
        </Box>

        <TextField label={t('form.description')} value={f.description} onChange={set('description')} required multiline minRows={8} helperText={`${f.description.length} / 30+`} />
        <TextField label={t('form.requirements')} value={f.requirements} onChange={set('requirements')} multiline minRows={4} />

        <Grid container spacing={2} sx={{ alignItems: 'center' }}>
          <Grid size={{ xs: 6, sm: 4 }}><TextField type="number" label={t('form.salaryMin')} value={f.salaryMin} onChange={set('salaryMin')} /></Grid>
          <Grid size={{ xs: 6, sm: 4 }}><TextField type="number" label={t('form.salaryMax')} value={f.salaryMax} onChange={set('salaryMax')} /></Grid>
          <Grid size={{ xs: 12, sm: 4 }}>
            <FormControlLabel control={<Switch checked={f.showSalary} onChange={(e) => setF({ ...f, showSalary: e.target.checked })} />} label={t('form.showSalary')} />
          </Grid>
        </Grid>

        <DatePicker
          label={t('form.closingDate')}
          value={closing}
          onChange={setClosing}
          disablePast
          timezone={LK_TZ}
          minDate={dayjs().add(1, 'day')}
          maxDate={dayjs().add(90, 'day')}
          format="DD MMM YYYY"
          slotProps={{ textField: { required: true, sx: { maxWidth: 320 }, helperText: closing?.isValid() ? `${closing.diff(dayjs().startOf('day'), 'day')} days` : ' ' } }}
        />

        <Box>
          <Button type="submit" variant="contained" size="large" loading={busy}>
            {job ? t('form.saveChanges') : t('form.publish')}
          </Button>
        </Box>
      </Stack>
    </Paper>
  );
}
