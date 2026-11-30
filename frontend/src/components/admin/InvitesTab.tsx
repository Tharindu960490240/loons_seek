'use client';
import { useCallback, useEffect, useState } from 'react';
import {
  Alert, Box, Button, Card, Checkbox, Chip, FormControl, FormControlLabel, Grid, IconButton, InputAdornment, InputLabel, MenuItem,
  Pagination, Select, Skeleton, Stack, TextField, Typography,
} from '@mui/material';
import SearchRounded from '@mui/icons-material/SearchRounded';
import CloseRounded from '@mui/icons-material/CloseRounded';
import Send from '@mui/icons-material/SendRounded';
import Replay from '@mui/icons-material/ReplayRounded';
import Block from '@mui/icons-material/BlockRounded';
import MailOutline from '@mui/icons-material/MailOutlineRounded';
import { useToast } from '@/components/Toast';
import { api, type Lang } from '@/lib/api';
import { useI18n } from '@/lib/i18n';

type InviteFilter = 'PENDING' | 'ACCEPTED' | 'EXPIRED' | 'REVOKED' | 'ALL';
type Invite = {
  id: string; companyName: string; contactName: string | null; email: string; language: Lang; note: string | null; autoVerify: boolean;
  status: Exclude<InviteFilter, 'ALL'>; expiresAt: string; acceptedAt: string | null; sendCount: number; lastSentAt: string; createdAt: string;
  invitedByName: string | null; canResend: boolean; sendsLeft: number;
};
type InvitePage = { items: Invite[]; total: number; page: number; pageSize: number; counts: Record<InviteFilter, number> };

const FILTERS: InviteFilter[] = ['PENDING', 'ACCEPTED', 'EXPIRED', 'REVOKED', 'ALL'];
// Solid colours that keep white text readable in light and dark mode (same rule as the job filters)
const FILL: Record<InviteFilter, string> = { PENDING: '#D97706', ACCEPTED: '#059669', EXPIRED: '#475569', REVOKED: '#E11D48', ALL: '#2563EB' };
const PAGE_SIZE = 10;
const EMPTY = { companyName: '', email: '', contactName: '', language: 'EN' as Lang, note: '', autoVerify: false };

export default function InvitesTab() {
  const { t, lang } = useI18n();
  const toast = useToast();
  const [form, setForm] = useState(EMPTY);
  const [sending, setSending] = useState(false);
  const [data, setData] = useState<InvitePage | null>(null);
  const [filter, setFilter] = useState<InviteFilter>('ALL');
  const [query, setQuery] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [busy, setBusy] = useState<string | null>(null);

  const fmt = (d: string) =>
    new Date(d).toLocaleDateString(({ EN: 'en-GB', SI: 'si-LK', TA: 'ta-LK' } as const)[lang], { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Asia/Colombo' });

  const load = useCallback(() => {
    const qs = new URLSearchParams({ status: filter, page: String(page), pageSize: String(PAGE_SIZE) });
    if (search) qs.set('q', search);
    return api<InvitePage>(`/admin/invites?${qs}`)
      .then((res) => (res.items.length === 0 && res.page > 1 ? setPage(res.page - 1) : setData(res)))
      .catch((e) => toast((e as Error).message, 'error'));
  }, [filter, page, search, toast]);

  useEffect(() => { load(); }, [load]);
  useEffect(() => {
    const id = setTimeout(() => { setSearch(query.trim()); setPage(1); }, 350);
    return () => clearTimeout(id);
  }, [query]);

  const set = (k: 'companyName' | 'email' | 'contactName' | 'note') => (e: React.ChangeEvent<HTMLInputElement>) => setForm({ ...form, [k]: e.target.value });

  const send = async (e: React.FormEvent) => {
    e.preventDefault();
    setSending(true);
    try {
      await api('/admin/invites', { method: 'POST', json: { ...form, contactName: form.contactName || undefined, note: form.note || undefined } });
      toast(t('invites.sent', { email: form.email }), 'success', { title: form.companyName });
      setForm(EMPTY);
      setFilter('ALL');
      setPage(1);
      load();
    } catch (err) {
      toast((err as Error).message, 'error');
    } finally {
      setSending(false);
    }
  };

  const act = async (i: Invite, action: 'resend' | 'revoke') => {
    setBusy(`${action}:${i.id}`);
    try {
      await api(`/admin/invites/${i.id}/${action}`, { method: 'POST' });
      toast(action === 'resend' ? t('invites.resent', { email: i.email }) : t('invites.revoked'), 'success', { title: i.companyName });
      load();
    } catch (err) {
      toast((err as Error).message, 'error');
    } finally {
      setBusy(null);
    }
  };

  return (
    <Grid container spacing={3}>
      {/* New invite */}
      <Grid size={{ xs: 12, md: 4 }}>
        <Card component="form" onSubmit={send} sx={{ p: { xs: 2, md: 2.5 }, position: { md: 'sticky' }, top: { md: 88 } }}>
          <Typography variant="h6" sx={{ mb: 0.5 }}>{t('invites.new')}</Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>{t('invites.newHelp')}</Typography>
          <Stack spacing={2}>
            <TextField label={t('auth.company')} value={form.companyName} onChange={set('companyName')} required size="small" />
            <TextField label={t('invites.email')} type="email" value={form.email} onChange={set('email')} required size="small" />
            <TextField label={t('invites.contact')} value={form.contactName} onChange={set('contactName')} size="small" helperText={t('invites.contactHelp')} />
            <FormControl size="small">
              <InputLabel>{t('invites.language')}</InputLabel>
              <Select label={t('invites.language')} value={form.language} onChange={(e) => setForm({ ...form, language: e.target.value as Lang })}>
                <MenuItem value="EN">English</MenuItem>
                <MenuItem value="SI">සිංහල</MenuItem>
                <MenuItem value="TA">தமிழ்</MenuItem>
              </Select>
            </FormControl>
            <TextField label={t('invites.note')} value={form.note} onChange={set('note')} multiline minRows={2} maxRows={5} size="small" slotProps={{ htmlInput: { maxLength: 500 } }} helperText={t('invites.noteHelp')} />
            <FormControlLabel
              sx={{ alignItems: 'flex-start', mx: 0, gap: 0.5 }}
              control={<Checkbox checked={form.autoVerify} onChange={(e) => setForm({ ...form, autoVerify: e.target.checked })} sx={{ p: 0.75, mt: -0.5, ml: -0.75 }} />}
              label={<Box><Typography variant="body2" fontWeight={600}>{t('invites.autoVerify')}</Typography><Typography variant="caption" color="text.secondary">{t('invites.autoVerifyHelp')}</Typography></Box>}
            />
            <Button type="submit" variant="contained" startIcon={<Send />} loading={sending}>{t('invites.send')}</Button>
          </Stack>
        </Card>
      </Grid>

      {/* Sent invites */}
      <Grid size={{ xs: 12, md: 8 }}>
        <Stack spacing={2}>
          <Stack direction={{ xs: 'column', lg: 'row' }} spacing={1.5} sx={{ alignItems: { lg: 'center' }, justifyContent: 'space-between' }}>
            <Stack direction="row" spacing={1} sx={{ overflowX: 'auto', pb: { xs: 0.5, lg: 0 }, scrollbarWidth: 'none' }}>
              {FILTERS.map((f) => {
                const on = filter === f;
                return (
                  <Chip
                    key={f}
                    clickable
                    aria-pressed={on}
                    onClick={() => { setFilter(f); setPage(1); }}
                    variant={on ? 'filled' : 'outlined'}
                    label={`${t(`invites.filter.${f}`)}${data ? ` · ${data.counts[f]}` : ''}`}
                    sx={{ fontWeight: 600, flexShrink: 0, ...(on ? { bgcolor: FILL[f], color: '#fff', borderColor: FILL[f], '&:hover': { bgcolor: FILL[f], filter: 'brightness(1.08)' } } : { color: 'text.primary' }) }}
                  />
                );
              })}
            </Stack>
            <TextField
              size="small"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t('invites.search')}
              sx={{ width: { xs: '100%', lg: 280 } }}
              slotProps={{
                input: {
                  startAdornment: <InputAdornment position="start"><SearchRounded fontSize="small" /></InputAdornment>,
                  endAdornment: query ? <InputAdornment position="end"><IconButton size="small" aria-label={t('common.clear')} onClick={() => setQuery('')}><CloseRounded fontSize="small" /></IconButton></InputAdornment> : undefined,
                },
              }}
            />
          </Stack>

          {!data && [0, 1].map((i) => <Skeleton key={i} variant="rounded" height={110} sx={{ borderRadius: '16px' }} />)}
          {data && data.items.length === 0 && (
            <Card sx={{ p: 4, textAlign: 'center' }}>
              <MailOutline sx={{ fontSize: 40, color: 'text.secondary', mb: 1 }} />
              <Typography fontWeight={700}>{search ? t('admin.noMatch') : t('invites.empty')}</Typography>
              <Typography variant="body2" color="text.secondary">{search ? t('admin.noMatchText', { q: search }) : t('invites.emptyText')}</Typography>
            </Card>
          )}

          {data?.items.map((i) => (
            <Card key={i.id} sx={{ p: { xs: 2, md: 2.5 } }}>
              <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} sx={{ justifyContent: 'space-between' }}>
                <Box sx={{ minWidth: 0 }}>
                  <Stack direction="row" spacing={1} sx={{ alignItems: 'center', flexWrap: 'wrap', rowGap: 0.5, mb: 0.5 }}>
                    <Chip size="small" label={t(`invites.filter.${i.status}`)} sx={{ fontWeight: 600, bgcolor: FILL[i.status], color: '#fff' }} />
                    {i.autoVerify && <Chip size="small" variant="outlined" label={t('invites.verifiedOnJoin')} />}
                  </Stack>
                  <Typography variant="h6" sx={{ overflowWrap: 'anywhere' }}>{i.companyName}</Typography>
                  <Typography variant="body2" color="text.secondary" sx={{ overflowWrap: 'anywhere' }}>
                    {i.contactName ? `${i.contactName} · ` : ''}{i.email}
                  </Typography>
                  <Typography variant="caption" color="text.secondary" component="p" sx={{ mt: 0.75 }}>
                    {i.status === 'ACCEPTED' && i.acceptedAt
                      ? t('invites.joinedOn', { date: fmt(i.acceptedAt) })
                      : t('invites.sentInfo', { date: fmt(i.lastSentAt), n: i.sendCount, by: i.invitedByName ?? '—' })}
                    {i.status === 'PENDING' && ` · ${t('invites.expires', { date: fmt(i.expiresAt) })}`}
                  </Typography>
                </Box>
                {(i.status === 'PENDING' || i.status === 'EXPIRED') && (
                  <Stack direction={{ xs: 'row', sm: 'column' }} spacing={1} sx={{ minWidth: { sm: 170 }, flexShrink: 0 }}>
                    <Button
                      size="small" variant="outlined" startIcon={<Replay />} fullWidth
                      disabled={!i.canResend || (!!busy && busy !== `resend:${i.id}`)} loading={busy === `resend:${i.id}`}
                      onClick={() => act(i, 'resend')}
                    >
                      {i.canResend ? t('invites.resend', { n: i.sendsLeft }) : t('invites.noMoreSends')}
                    </Button>
                    <Button
                      size="small" color="error" startIcon={<Block />} fullWidth
                      disabled={!!busy && busy !== `revoke:${i.id}`} loading={busy === `revoke:${i.id}`}
                      onClick={() => act(i, 'revoke')}
                    >
                      {t('invites.revoke')}
                    </Button>
                  </Stack>
                )}
              </Stack>
            </Card>
          ))}

          {data && data.total > data.pageSize && (
            <Stack direction="row" sx={{ justifyContent: 'center', pt: 1 }}>
              <Pagination count={Math.ceil(data.total / data.pageSize)} page={data.page} onChange={(_, p) => setPage(p)} color="primary" shape="rounded" siblingCount={0} />
            </Stack>
          )}
          <Alert severity="info" variant="outlined" sx={{ borderRadius: '12px' }}>{t('invites.policy')}</Alert>
        </Stack>
      </Grid>
    </Grid>
  );
}
