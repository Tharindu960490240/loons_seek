'use client';
import Link from 'next/link';
import { useState } from 'react';
import { Box, Button, Stack, TextField, Typography } from '@mui/material';
import MarkEmailRead from '@mui/icons-material/MarkEmailReadOutlined';
import ArrowBack from '@mui/icons-material/ArrowBack';
import AuthCard from '@/components/AuthCard';
import { api } from '@/lib/api';
import { useI18n } from '@/lib/i18n';
import { useToast } from '@/components/Toast';

export default function ForgotPasswordPage() {
  const { t } = useI18n();
  const toast = useToast();
  const [email, setEmail] = useState('');
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      await api('/auth/forgot-password', { method: 'POST', json: { email } });
      setSent(true);
    } catch (err) {
      toast((err as Error).message, 'error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthCard title={sent ? t('auth.linkSentTitle') : t('auth.forgotTitle')}>
      {sent ? (
        <Stack spacing={3} sx={{ alignItems: 'center', textAlign: 'center' }}>
          <Box sx={{ width: 72, height: 72, borderRadius: '50%', display: 'grid', placeItems: 'center', bgcolor: '#ECFDF5', color: 'success.main' }}>
            <MarkEmailRead sx={{ fontSize: 36 }} />
          </Box>
          <Typography color="text.secondary">{t('auth.linkSent', { email })}</Typography>
          <Button component={Link} href="/login" variant="contained" fullWidth size="large">{t('auth.backToLogin')}</Button>
          <Button onClick={() => setSent(false)}>{t('auth.requestNew')}</Button>
        </Stack>
      ) : (
        <Stack component="form" spacing={2.5} onSubmit={submit}>
          <Typography color="text.secondary" align="center">{t('auth.forgotText')}</Typography>
          <TextField label={t('auth.email')} type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} required autoFocus />
          <Button type="submit" variant="contained" size="large" loading={busy}>{t('auth.sendLink')}</Button>
          <Button component={Link} href="/login" startIcon={<ArrowBack />}>{t('auth.backToLogin')}</Button>
        </Stack>
      )}
    </AuthCard>
  );
}
