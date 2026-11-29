'use client';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useState } from 'react';
import { Alert, Box, Button, Link as MuiLink, Stack, TextField, Typography } from '@mui/material';
import PasswordField from '@/components/PasswordField';
import { useToast } from '@/components/Toast';
import AuthCard from '@/components/AuthCard';
import { homeFor, useAuth } from '@/lib/auth';
import { useI18n } from '@/lib/i18n';
import Loader from '@/components/Loader';

function LoginForm() {
  const { t } = useI18n();
  const toast = useToast();
  const { login } = useAuth();
  const router = useRouter();
  const next = useSearchParams().get('next');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      const user = await login(email, password);
      toast(t('auth.welcomeToast', { name: user.name.split(' ')[0] }));
      router.push(next && next.startsWith('/') ? next : homeFor(user));
    } catch (err) {
      toast((err as Error).message, 'error');
      setBusy(false);
    }
  };

  return (
    <AuthCard title={t('auth.welcome')}>
      <Stack component="form" spacing={2} onSubmit={submit}>
        <TextField label={t('auth.email')} type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
        <Box>
          <PasswordField label={t('auth.password')} autoComplete="current-password" value={password} onChange={setPassword} required />
          <Box sx={{ textAlign: 'right', mt: 0.75 }}>
            <MuiLink component={Link} href="/forgot-password" variant="body2" fontWeight={600}>{t('auth.forgot')}</MuiLink>
          </Box>
        </Box>
        <Button type="submit" variant="contained" size="large" loading={busy}>
          {t('nav.login')}
        </Button>
        <Typography variant="body2" align="center">
          {t('auth.noAccount')} <MuiLink component={Link} href="/register">{t('nav.register')}</MuiLink>
        </Typography>
        <Alert severity="info" variant="outlined" sx={{ fontSize: 13 }}>{t('auth.demo')}</Alert>
      </Stack>
    </AuthCard>
  );
}

export default function LoginPage() {
  return <Suspense fallback={<Loader />}><LoginForm /></Suspense>;
}
