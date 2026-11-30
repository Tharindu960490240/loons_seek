'use client';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useState } from 'react';
import { Alert, Box, Button, Stack, TextField, Typography } from '@mui/material';
import LinkOff from '@mui/icons-material/LinkOffRounded';
import Business from '@mui/icons-material/BusinessRounded';
import AuthCard from '@/components/AuthCard';
import ConsentCheckbox from '@/components/ConsentCheckbox';
import PasswordField from '@/components/PasswordField';
import Loader from '@/components/Loader';
import { useToast } from '@/components/Toast';
import { api, type Lang } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { checkPassword } from '@/lib/password';
import { useI18n } from '@/lib/i18n';

type Invite = { companyName: string; contactName: string | null; email: string; language: Lang };

/** Where an invited company sets up its own account: its own password, its own consent to the Terms. */
function JoinForm() {
  const { t, lang, setLang } = useI18n();
  const toast = useToast();
  const router = useRouter();
  const { applySession } = useAuth();
  const token = useSearchParams().get('token') ?? '';
  const [invite, setInvite] = useState<Invite | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const [form, setForm] = useState({ name: '', companyName: '', phone: '', password: '' });
  const [agreed, setAgreed] = useState(false);
  const [agreeError, setAgreeError] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!token) return setProblem(t('join.noToken'));
    api<Invite>('/auth/invite/check', { method: 'POST', json: { token } })
      .then((i) => {
        setInvite(i);
        setForm((f) => ({ ...f, name: i.contactName ?? '', companyName: i.companyName }));
        // Show the page in the language the invite was written in, unless they already picked one
        if (!window.localStorage.getItem('loons_seek_lang')) setLang(i.language);
      })
      .catch((e) => setProblem((e as Error).message));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) => setForm({ ...form, [k]: e.target.value });

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!invite) return;
    if (!checkPassword(form.password, { email: invite.email, name: form.name }).valid) return toast(t('pw.notStrong'), 'warning');
    if (!agreed) {
      setAgreeError(true);
      return toast(t('auth.agreeRequired'), 'warning');
    }
    setBusy(true);
    try {
      applySession(
        await api('/auth/invite/accept', {
          method: 'POST',
          json: { token, ...form, phone: form.phone || undefined, language: lang as Lang, acceptTerms: true },
        }),
      );
      toast(t('join.done', { company: form.companyName }), 'success', { title: t('join.doneTitle') });
      router.push('/employer');
    } catch (err) {
      toast((err as Error).message, 'error');
      setBusy(false);
    }
  };

  if (problem) {
    return (
      <AuthCard title={t('join.problemTitle')}>
        <Stack spacing={3} sx={{ alignItems: 'center', textAlign: 'center' }}>
          <Box sx={{ width: 72, height: 72, borderRadius: '50%', display: 'grid', placeItems: 'center', bgcolor: 'error.main', color: '#fff' }}>
            <LinkOff sx={{ fontSize: 36 }} />
          </Box>
          <Typography color="text.secondary">{problem}</Typography>
          <Stack direction="row" spacing={1.5} sx={{ width: '100%' }}>
            <Button component={Link} href="/login" variant="outlined" fullWidth>{t('nav.login')}</Button>
            <Button component={Link} href="/register?role=EMPLOYER" variant="contained" fullWidth>{t('join.registerInstead')}</Button>
          </Stack>
        </Stack>
      </AuthCard>
    );
  }
  if (!invite) return <AuthCard title={t('join.title')}><Loader minHeight={200} /></AuthCard>;

  return (
    <AuthCard title={t('join.title')}>
      <Stack component="form" spacing={2.25} onSubmit={submit}>
        <Alert icon={<Business fontSize="small" />} severity="info" sx={{ borderRadius: '12px' }}>
          {t('join.intro', { company: invite.companyName })}
        </Alert>
        {/* The invite was sent to this address, so it can't be changed here */}
        <TextField label={t('auth.email')} value={invite.email} slotProps={{ input: { readOnly: true }, htmlInput: { autoComplete: 'username' } }} helperText={t('join.emailFixed')} />
        <TextField label={t('auth.name')} value={form.name} onChange={set('name')} required autoComplete="name" autoFocus={!form.name} />
        <TextField label={t('auth.company')} value={form.companyName} onChange={set('companyName')} required autoComplete="organization" />
        <TextField label={t('auth.phone')} value={form.phone} onChange={set('phone')} autoComplete="tel" inputMode="tel" helperText={t('auth.phoneHelpEmployer')} />
        <PasswordField
          label={t('auth.password')}
          value={form.password}
          onChange={(v) => setForm({ ...form, password: v })}
          autoComplete="new-password"
          required
          autoFocus={!!form.name}
          showStrength
          context={{ email: invite.email, name: form.name }}
        />
        <ConsentCheckbox checked={agreed} onChange={(v) => { setAgreed(v); if (v) setAgreeError(false); }} error={agreeError} />
        <Button type="submit" variant="contained" size="large" loading={busy}>{t('join.cta')}</Button>
      </Stack>
    </AuthCard>
  );
}

export default function JoinPage() {
  return <Suspense fallback={<Loader />}><JoinForm /></Suspense>;
}
