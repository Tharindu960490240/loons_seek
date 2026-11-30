'use client';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useMemo, useState } from 'react';
import {
  Box, Button, Chip, Container, Drawer, FormControl, FormControlLabel, Grid, IconButton, InputLabel, MenuItem,
  Pagination, Paper, Radio, RadioGroup, Select, Skeleton, Slider, Stack, Typography,
} from '@mui/material';
import TuneRounded from '@mui/icons-material/TuneRounded';
import Close from '@mui/icons-material/Close';
import NotificationsActiveOutlined from '@mui/icons-material/NotificationsActiveOutlined';
import SearchBar from '@/components/SearchBar';
import JobCard from '@/components/JobCard';
import { EmptyState } from '@/components/ui';
import { api, type Category, type Job, type Paged } from '@/lib/api';
import { DISTRICTS, JOB_TYPES, WORK_MODES, formatLkr } from '@/lib/constants';
import { useI18n } from '@/lib/i18n';

const FILTER_KEYS = ['category', 'district', 'type', 'workMode', 'salaryMin', 'sort'] as const;

export default function JobsView() {
  const { t, catName } = useI18n();
  const router = useRouter();
  const params = useSearchParams();
  const [data, setData] = useState<Paged<Job> | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [drawer, setDrawer] = useState(false);

  const query = params.toString();
  useEffect(() => {
    setData(null);
    api<Paged<Job>>(`/jobs?${query}`).then(setData).catch(() => setData({ items: [], total: 0, page: 1, pages: 0 }));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [query]);

  useEffect(() => {
    api<Category[]>('/meta/categories').then(setCategories).catch(() => undefined);
  }, []);

  const update = (changes: Record<string, string | null>) => {
    const p = new URLSearchParams(params.toString());
    for (const [k, v] of Object.entries(changes)) (v ? p.set(k, v) : p.delete(k));
    if (!('page' in changes)) p.delete('page');
    router.push(`/jobs?${p}`, { scroll: false });
  };

  const active = useMemo(() => FILTER_KEYS.filter((k) => params.get(k) && k !== 'sort'), [params]);
  const alertHref = `/dashboard/alerts?${new URLSearchParams({ ...(params.get('q') ? { keywords: params.get('q')! } : {}), ...(params.get('district') ? { district: params.get('district')! } : {}) })}`;

  const filters = (
    <Stack spacing={3}>
      <FormControl size="small">
        <InputLabel>{t('filters.category')}</InputLabel>
        <Select label={t('filters.category')} value={params.get('category') ?? ''} onChange={(e) => update({ category: e.target.value || null })}>
          <MenuItem value="">{t('filters.any')}</MenuItem>
          {categories.map((c) => <MenuItem key={c.id} value={c.slug}>{catName(c)} ({c.jobCount})</MenuItem>)}
        </Select>
      </FormControl>
      <FormControl size="small">
        <InputLabel>{t('filters.district')}</InputLabel>
        <Select label={t('filters.district')} value={params.get('district') ?? ''} onChange={(e) => update({ district: e.target.value || null })}>
          <MenuItem value="">{t('filters.any')}</MenuItem>
          {DISTRICTS.map((d) => <MenuItem key={d} value={d}>{d}</MenuItem>)}
        </Select>
      </FormControl>
      <Box>
        <Typography variant="subtitle2" gutterBottom>{t('filters.type')}</Typography>
        <Stack direction="row" sx={{ flexWrap: 'wrap', gap: 1 }}>
          {JOB_TYPES.map((v) => (
            <Chip key={v} label={t(`job.${v}`)} clickable color={params.get('type') === v ? 'primary' : 'default'} variant={params.get('type') === v ? 'filled' : 'outlined'} onClick={() => update({ type: params.get('type') === v ? null : v })} />
          ))}
        </Stack>
      </Box>
      <Box>
        <Typography variant="subtitle2" gutterBottom>{t('filters.workMode')}</Typography>
        <Stack direction="row" sx={{ flexWrap: 'wrap', gap: 1 }}>
          {WORK_MODES.map((v) => (
            <Chip key={v} label={t(`job.${v}`)} clickable color={params.get('workMode') === v ? 'primary' : 'default'} variant={params.get('workMode') === v ? 'filled' : 'outlined'} onClick={() => update({ workMode: params.get('workMode') === v ? null : v })} />
          ))}
        </Stack>
      </Box>
      <Box>
        <Typography variant="subtitle2">{t('filters.salary')}</Typography>
        <Typography variant="body2" color="primary" fontWeight={700}>
          {params.get('salaryMin') ? `Rs. ${formatLkr(Number(params.get('salaryMin')))}+` : t('filters.any')}
        </Typography>
        <Slider
          key={params.get('salaryMin') ?? '0'}
          defaultValue={Number(params.get('salaryMin') ?? 0)}
          min={0} max={500000} step={25000}
          onChangeCommitted={(_, v) => update({ salaryMin: (v as number) > 0 ? String(v) : null })}
          valueLabelDisplay="auto"
          valueLabelFormat={(v) => `Rs. ${formatLkr(v)}`}
          sx={{ mx: 1, width: 'calc(100% - 16px)' }}
        />
      </Box>
      <Box>
        <Typography variant="subtitle2">{t('filters.sort')}</Typography>
        <RadioGroup value={params.get('sort') ?? 'newest'} onChange={(e) => update({ sort: e.target.value === 'newest' ? null : e.target.value })}>
          <FormControlLabel value="newest" control={<Radio size="small" />} label={t('filters.newest')} />
          <FormControlLabel value="salary" control={<Radio size="small" />} label={t('filters.salarySort')} />
        </RadioGroup>
      </Box>
      {active.length > 0 && (
        <Button onClick={() => router.push(params.get('q') ? `/jobs?q=${encodeURIComponent(params.get('q')!)}` : '/jobs')}>{t('filters.clear')}</Button>
      )}
    </Stack>
  );

  return (
    <Box>
      <Box sx={{ bgcolor: 'background.paper', borderBottom: 1, borderColor: 'divider', py: { xs: 2, md: 3 } }}>
        <Container maxWidth="lg">
          <SearchBar
            key={query}
            initialQ={params.get('q') ?? ''}
            initialDistrict={params.get('district') ?? ''}
            onSearch={(q, district) => update({ q: q || null, district: district || null })}
          />
        </Container>
      </Box>

      <Container maxWidth="lg" sx={{ mt: 3 }}>
        <Grid container spacing={3}>
          <Grid size={{ md: 3.5 }} sx={{ display: { xs: 'none', md: 'block' } }}>
            <Paper variant="outlined" sx={{ p: 2.5, position: 'sticky', top: 88 }}>
              <Typography variant="h6" sx={{ mb: 2 }}>{t('filters.title')}</Typography>
              {filters}
            </Paper>
          </Grid>

          <Grid size={{ xs: 12, md: 8.5 }}>
            <Stack direction="row" sx={{ mb: 2, alignItems: 'center', justifyContent: 'space-between', gap: 1 }}>
              <Typography variant="h6" component="h1">
                {data ? t('search.results', { n: data.total.toLocaleString() }) : t('common.loading')}
              </Typography>
              <Stack direction="row" spacing={1}>
                <Button size="small" variant="outlined" component={Link} href={alertHref} startIcon={<NotificationsActiveOutlined />} sx={{ display: { xs: 'none', sm: 'inline-flex' } }}>
                  {t('search.createAlert')}
                </Button>
                <Button size="small" variant="outlined" startIcon={<TuneRounded />} onClick={() => setDrawer(true)} sx={{ display: { md: 'none' } }}>
                  {t('filters.title')}{active.length ? ` (${active.length})` : ''}
                </Button>
              </Stack>
            </Stack>

            <Stack spacing={2}>
              {!data && [0, 1, 2, 3].map((i) => <Skeleton key={i} variant="rounded" height={170} sx={{ borderRadius: '16px' }} />)}
              {data?.items.map((j) => <JobCard key={j.id} job={j} />)}
              {data && data.items.length === 0 && (
                <EmptyState title={t('search.noResults')} text={t('search.noResultsHint')} action={{ href: alertHref, label: t('search.createAlert') }} />
              )}
            </Stack>

            {data && data.pages > 1 && (
              <Pagination
                sx={{ mt: 4, display: 'flex', justifyContent: 'center' }}
                count={data.pages}
                page={data.page}
                color="primary"
                shape="rounded"
                onChange={(_, page) => update({ page: page > 1 ? String(page) : null })}
              />
            )}
          </Grid>
        </Grid>
      </Container>

      <Drawer anchor="bottom" open={drawer} onClose={() => setDrawer(false)} PaperProps={{ sx: { borderRadius: '24px 24px 0 0', maxHeight: '85vh', p: 3 } }}>
        <Stack direction="row" sx={{ mb: 2, alignItems: 'center', justifyContent: 'space-between' }}>
          <Typography variant="h6">{t('filters.title')}</Typography>
          <IconButton onClick={() => setDrawer(false)}><Close /></IconButton>
        </Stack>
        {filters}
        <Button variant="contained" size="large" sx={{ mt: 3 }} onClick={() => setDrawer(false)}>
          {data ? t('search.results', { n: data.total }) : t('search.button')}
        </Button>
      </Drawer>
    </Box>
  );
}
