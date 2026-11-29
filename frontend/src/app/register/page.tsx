'use client';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useState } from 'react';
import { Box, Button, Link as MuiLink, Stack, TextField, ToggleButton, ToggleButtonGroup, Typography } from '@mui/material';
import PasswordField from '@/components/PasswordField';
import { useToast } from '@/components/Toast';
import { checkPassword } from '@/lib/password';
import PersonSearch from '@mui/icons-material/PersonSearchOutlined';
import Business from '@mui/icons-material/BusinessCenterOutlined';
import AuthCard from '@/components/AuthCard';
import { homeFor, useAuth } from '@/lib/auth';
import { useI18n } from '@/lib/i18n';
import Loader from '@/components/Loader';

function RegisterForm() {
  const { t, lang } = useI18n();
  const { register } = useAuth();
  const toast = useToast();
  const router = useRouter();
  const params = useSearchParams();
  const [role, setRole] = useState<'SEEKER' | 'EMPLOYER'>(params.get('role') === 'EMPLOYER' ? 'EMPLOYER' : 'SEEKER');
  const [form, setForm] = useState({ name: '', email: '', password: '', phone: '', companyName: '' });
  const [busy, setBusy] = useState(false);
  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) => setForm({ ...form, [k]: e.target.value });

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!checkPassword(form.password, { email: form.email, name: form.name }).valid) return toast(t('pw.notStrong'), 'warning');
    setBusy(true);
    try {
      const user = await register({
        ...form,
        phone: form.phone || undefined,
        companyName: role === 'EMPLOYER' ? form.companyName : undefined,
        role,
        language: lang,
      });
      toast(t('auth.welcomeToast', { name: user.name.split(' ')[0] }));
      router.push(role === 'EMPLOYER' ? '/employer/company?welcome=1' : homeFor(user));
    } catch (err) {
      toast((err as Error).message, 'error');
      setBusy(false);
    }
  };

  return (
    <AuthCard title={t('auth.create')}>
      <Stack component="form" spacing={2} onSubmit={submit}>
        <ToggleButtonGroup exclusive fullWidth value={role} onChange={(_, v) => v && setRole(v)} color="primary">
          <ToggleButton value="SEEKER" sx={{ flexDirection: 'column', gap: 0.5, py: 1.5, borderRadius: 3 }}>
            <PersonSearch />
            <Typography variant="body2" fontWeight={600}>{t('auth.seeker')}</Typography>
          </ToggleButton>
          <ToggleButton value="EMPLOYER" sx={{ flexDirection: 'column', gap: 0.5, py: 1.5, borderRadius: 3 }}>
            <Business />
            <Typography variant="body2" fontWeight={600}>{t('auth.employer')}</Typography>
          </ToggleButton>
        </ToggleButtonGroup>
        <TextField label={t('auth.name')} value={form.name} onChange={set('name')} required autoComplete="name" />
        {role === 'EMPLOYER' && <TextField label={t('auth.company')} value={form.companyName} onChange={set('companyName')} required />}
        <TextField label={t('auth.email')} type="email" value={form.email} onChange={set('email')} required autoComplete="email" />
        <TextField label={t('auth.phone')} value={form.phone} onChange={set('phone')} placeholder="077 123 4567" type="tel" autoComplete="tel" />
        <PasswordField
          label={t('auth.password')}
          value={form.password}
          onChange={(v) => setForm({ ...form, password: v })}
          required
          autoComplete="new-password"
          showStrength
          context={{ email: form.email, name: form.name }}
        />
        <Button type="submit" variant="contained" size="large" loading={busy}>
          {t('nav.register')}
        </Button>
        <Box sx={{ textAlign: 'center' }}>
          <Typography variant="body2">
            {t('auth.haveAccount')} <MuiLink component={Link} href="/login">{t('nav.login')}</MuiLink>
          </Typography>
        </Box>
      </Stack>
    </AuthCard>
  );
}

export default function RegisterPage() {
  return <Suspense fallback={<Loader />}><RegisterForm /></Suspense>;
}
