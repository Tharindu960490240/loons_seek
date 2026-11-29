'use client';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useState } from 'react';
import { Box, Button, Stack, Typography } from '@mui/material';
import LinkOff from '@mui/icons-material/LinkOffRounded';
import AuthCard from '@/components/AuthCard';
import PasswordField from '@/components/PasswordField';
import Loader from '@/components/Loader';
import { api } from '@/lib/api';
import { homeFor, useAuth } from '@/lib/auth';
import { checkPassword } from '@/lib/password';
import { useI18n } from '@/lib/i18n';
import { useToast } from '@/components/Toast';

function ResetForm() {
  const { t } = useI18n();
  const toast = useToast();
  const router = useRouter();
  const { applySession } = useAuth();
  const token = useSearchParams().get('token') ?? '';
  const [account, setAccount] = useState<{ email: string; name: string } | null>(null);
  const [invalid, setInvalid] = useState(false);
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!token) return setInvalid(true);
    api('/auth/reset-password/check', { method: 'POST', json: { token } }).then(setAccount).catch(() => setInvalid(true));
  }, [token]);

  const strength = checkPassword(password, account ?? undefined);
  const mismatch = confirm.length > 0 && confirm !== password;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!strength.valid) return toast(t('pw.notStrong'), 'warning');
    if (password !== confirm) return toast(t('pw.mismatch'), 'warning');
    setBusy(true);
    try {
      const user = applySession(await api('/auth/reset-password', { method: 'POST', json: { token, password } }));
      toast(t('auth.resetDone'), 'success');
      router.push(homeFor(user));
    } catch (err) {
      toast((err as Error).message, 'error');
      setBusy(false);
    }
  };

  if (invalid) {
    return (
      <AuthCard title={t('auth.invalidLink')}>
        <Stack spacing={3} sx={{ alignItems: 'center' }}>
          <Box sx={{ width: 72, height: 72, borderRadius: '50%', display: 'grid', placeItems: 'center', bgcolor: '#FFF1F2', color: 'error.main' }}>
            <LinkOff sx={{ fontSize: 36 }} />
          </Box>
          <Button component={Link} href="/forgot-password" variant="contained" fullWidth size="large">{t('auth.requestNew')}</Button>
        </Stack>
      </AuthCard>
    );
  }
  if (!account) return <AuthCard title={t('auth.resetTitle')}><Loader minHeight={200} /></AuthCard>;

  return (
    <AuthCard title={t('auth.resetTitle')}>
      <Stack component="form" spacing={2.5} onSubmit={submit}>
        <Typography color="text.secondary" align="center">{t('auth.resetFor', { email: account.email })}</Typography>
        {/* Hidden username helps password managers save the new password */}
        <input type="email" name="username" autoComplete="username" value={account.email} readOnly hidden />
        <PasswordField label={t('auth.newPassword')} value={password} onChange={setPassword} autoComplete="new-password" required autoFocus showStrength context={account} />
        <PasswordField
          label={t('pw.confirm')}
          value={confirm}
          onChange={setConfirm}
          autoComplete="new-password"
          required
          error={mismatch}
          helperText={mismatch ? t('pw.mismatch') : ' '}
        />
        <Button type="submit" variant="contained" size="large" loading={busy} disabled={!strength.valid || !confirm || mismatch}>
          {t('auth.resetBtn')}
        </Button>
      </Stack>
    </AuthCard>
  );
}

export default function ResetPasswordPage() {
  return <Suspense fallback={<Loader />}><ResetForm /></Suspense>;
}
