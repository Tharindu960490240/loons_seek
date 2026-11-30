'use client';
import { useState } from 'react';
import { Box, Button, Paper, Stack, Typography } from '@mui/material';
import LockReset from '@mui/icons-material/LockResetRounded';
import PasswordField from './PasswordField';
import { api } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { checkPassword } from '@/lib/password';
import { useI18n } from '@/lib/i18n';
import { useToast } from './Toast';

/** "Password & security" card for seeker and employer settings pages. */
export default function ChangePasswordCard() {
  const { t } = useI18n();
  const toast = useToast();
  const { user, applySession } = useAuth();
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [confirm, setConfirm] = useState('');
  const [busy, setBusy] = useState(false);

  const ctx = { email: user?.email, name: user?.name };
  const strength = checkPassword(next, ctx);
  const mismatch = confirm.length > 0 && confirm !== next;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!strength.valid) return toast(t('pw.notStrong'), 'warning');
    if (mismatch) return toast(t('pw.mismatch'), 'warning');
    setBusy(true);
    try {
      applySession(await api('/auth/change-password', { method: 'POST', json: { currentPassword: current, newPassword: next } }));
      toast(t('security.changed'), 'success', { title: t('security.change') });
      setCurrent('');
      setNext('');
      setConfirm('');
    } catch (err) {
      toast((err as Error).message, 'error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Paper variant="outlined" component="form" onSubmit={submit} sx={{ p: 3 }}>
      <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center', mb: 0.5 }}>
        <Box sx={{ width: 40, height: 40, borderRadius: '12px', display: 'grid', placeItems: 'center', bgcolor: 'rgba(37,99,235,.08)', color: 'primary.main' }}>
          <LockReset />
        </Box>
        <Typography variant="h6">{t('security.title')}</Typography>
      </Stack>
      <Typography variant="body2" color="text.secondary" sx={{ mb: 2.5 }}>{t('security.text')}</Typography>
      <input type="email" name="username" autoComplete="username" value={user?.email ?? ''} readOnly hidden />
      <Stack spacing={2}>
        <PasswordField label={t('security.current')} value={current} onChange={setCurrent} autoComplete="current-password" required />
        <PasswordField label={t('auth.newPassword')} value={next} onChange={setNext} autoComplete="new-password" required showStrength context={ctx} />
        <PasswordField label={t('pw.confirm')} value={confirm} onChange={setConfirm} autoComplete="new-password" required error={mismatch} helperText={mismatch ? t('pw.mismatch') : undefined} />
        <Box>
          <Button type="submit" variant="contained" loading={busy} disabled={!current || !strength.valid || !confirm || mismatch}>
            {t('security.change')}
          </Button>
        </Box>
      </Stack>
    </Paper>
  );
}
