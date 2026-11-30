'use client';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useState } from 'react';
import { Box, Button, Checkbox, FormControlLabel, FormHelperText, Link as MuiLink, Stack, TextField, ToggleButton, ToggleButtonGroup, Typography } from '@mui/material';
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
  const [agreed, setAgreed] = useState(false);
  const [agreeError, setAgreeError] = useState(false);
  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) => setForm({ ...form, [k]: e.target.value });

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!checkPassword(form.password, { email: form.email, name: form.name }).valid) return toast(t('pw.notStrong'), 'warning');
    if (!agreed) {
      setAgreeError(true);
      return toast(t('auth.agreeRequired'), 'warning');
    }
    setBusy(true);
    try {
      const user = await register({
        ...form,
        phone: form.phone || undefined,
        companyName: role === 'EMPLOYER' ? form.companyName : undefined,
        role,
        language: lang,
        acceptTerms: true,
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
        {/* Two separate cards instead of a joined pill: light 1px border, the chosen one is tinted */}
        <ToggleButtonGroup
          exclusive
          fullWidth
          value={role}
          onChange={(_, v) => v && setRole(v)}
          aria-label={t('auth.create')}
          sx={{
            gap: 1.25,
            '& .MuiToggleButtonGroup-grouped': {
              flex: 1,
              flexDirection: 'column',
              gap: 0.5,
              py: 1.5,
              px: 1,
              m: 0,
              border: '1px solid',
              borderColor: 'divider',
              borderRadius: '12px !important', // override MUI's joined-group corners
              color: 'text.secondary',
              textTransform: 'none',
              lineHeight: 1.3,
              transition: 'border-color .15s ease, background-color .15s ease',
              '&:hover': { borderColor: 'primary.light', bgcolor: 'action.hover' },
              '&.Mui-selected, &.Mui-selected:hover': {
                color: 'primary.main',
                borderColor: 'primary.main',
                bgcolor: 'rgba(37, 99, 235, 0.06)',
              },
              '&:not(:first-of-type)': { borderLeft: '1px solid', borderLeftColor: 'divider', ml: 0 },
              '&.Mui-selected:not(:first-of-type)': { borderLeftColor: 'primary.main' },
            },
          }}
        >
          <ToggleButton value="SEEKER">
            <PersonSearch />
            <Typography variant="body2" fontWeight={600} color="inherit">{t('auth.seeker')}</Typography>
          </ToggleButton>
          <ToggleButton value="EMPLOYER">
            <Business />
            <Typography variant="body2" fontWeight={600} color="inherit">{t('auth.employer')}</Typography>
          </ToggleButton>
        </ToggleButtonGroup>
        <TextField label={t('auth.name')} value={form.name} onChange={set('name')} required autoComplete="name" />
        {role === 'EMPLOYER' && <TextField label={t('auth.company')} value={form.companyName} onChange={set('companyName')} required />}
        <TextField label={t('auth.email')} type="email" value={form.email} onChange={set('email')} required autoComplete="email" />
        <TextField label={t('auth.phone')} value={form.phone} onChange={set('phone')} placeholder="077 123 4567" type="tel" autoComplete="tel" helperText={t('auth.phoneHelp')} />
        <PasswordField
          label={t('auth.password')}
          value={form.password}
          onChange={(v) => setForm({ ...form, password: v })}
          required
          autoComplete="new-password"
          showStrength
          context={{ email: form.email, name: form.name }}
        />
        <Box>
          <FormControlLabel
            sx={{ alignItems: 'flex-start', mx: 0, gap: 0.5 }}
            control={
              <Checkbox
                checked={agreed}
                onChange={(e) => { setAgreed(e.target.checked); if (e.target.checked) setAgreeError(false); }}
                sx={{ p: 0.75, mt: -0.5, ml: -0.75, ...(agreeError && { color: 'error.main' }) }}
                slotProps={{ input: { 'aria-describedby': agreeError ? 'agree-error' : undefined } }}
              />
            }
            label={<Typography variant="body2" sx={{ lineHeight: 1.6 }}><AgreeText /></Typography>}
          />
          {agreeError && <FormHelperText id="agree-error" error sx={{ ml: 4 }}>{t('auth.agreeRequired')}</FormHelperText>}
        </Box>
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

/** "I agree to the {terms} and {privacy}" with both placeholders as links. Word order differs per language, so split on the tokens. */
function AgreeText() {
  const { t } = useI18n();
  // Links open in a new tab so the half-filled form is not lost. Clicking them must not tick the box.
  const link = (href: string, label: string) => (
    <MuiLink key={href} href={href} target="_blank" rel="noopener" fontWeight={600} onClick={(e) => e.stopPropagation()}>{label}</MuiLink>
  );
  return (
    <>
      {t('auth.agree').split(/(\{terms\}|\{privacy\})/).map((part, i) =>
        part === '{terms}' ? link('/terms', t('legal.terms')) : part === '{privacy}' ? link('/privacy', t('legal.privacy')) : <span key={i}>{part}</span>,
      )}
    </>
  );
}

export default function RegisterPage() {
  return <Suspense fallback={<Loader />}><RegisterForm /></Suspense>;
}
