'use client';
import { useEffect, useState } from 'react';
import { Box, Button, IconButton, Paper, Slide, Stack, Typography } from '@mui/material';
import Close from '@mui/icons-material/CloseRounded';
import IosShare from '@mui/icons-material/IosShareRounded';
import { useI18n } from '@/lib/i18n';
import { BOTTOM_NAV_HEIGHT } from './BottomNav';

type BIPEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> };
const KEY = 'rassa_install_dismissed';

/**
 * "Add to home screen" banner for phones. Android/Chrome gets a one-tap Install button;
 * iPhone (Safari has no install API) gets a short Share → Add to Home Screen hint.
 */
export default function InstallPrompt() {
  const { t } = useI18n();
  const [event, setEvent] = useState<BIPEvent | null>(null);
  const [ios, setIos] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    try {
      if (localStorage.getItem(KEY) || window.matchMedia('(display-mode: standalone)').matches) return;
    } catch {
      return;
    }
    const onPrompt = (e: Event) => {
      e.preventDefault();
      setEvent(e as BIPEvent);
      setTimeout(() => setOpen(true), 4000);
    };
    window.addEventListener('beforeinstallprompt', onPrompt);
    const isIos = /iphone|ipad|ipod/i.test(navigator.userAgent) && !('MSStream' in window);
    if (isIos) {
      setIos(true);
      setTimeout(() => setOpen(true), 6000);
    }
    return () => window.removeEventListener('beforeinstallprompt', onPrompt);
  }, []);

  const dismiss = () => {
    setOpen(false);
    try {
      localStorage.setItem(KEY, '1');
    } catch {
      /* ignore */
    }
  };

  const install = async () => {
    if (!event) return;
    await event.prompt();
    await event.userChoice;
    dismiss();
  };

  if (!event && !ios) return null;

  return (
    <Slide direction="up" in={open} mountOnEnter unmountOnExit>
      <Paper
        sx={{
          display: { md: 'none' }, position: 'fixed', zIndex: 1200, left: 12, right: 12,
          bottom: `calc(${BOTTOM_NAV_HEIGHT + 12}px + env(safe-area-inset-bottom))`,
          p: 2, borderRadius: '16px', border: 1, borderColor: 'divider', boxShadow: '0 18px 40px -12px rgba(15,23,42,.35)',
        }}
      >
        <Stack direction="row" spacing={1.5} sx={{ alignItems: 'flex-start' }}>
          <Box sx={{ width: 44, height: 44, flexShrink: 0, borderRadius: '12px', display: 'grid', placeItems: 'center', color: '#fff', fontWeight: 900, fontSize: 22, background: 'linear-gradient(135deg,#2563EB,#0EA5E9 60%,#14B8A6)' }}>R</Box>
          <Box sx={{ flex: 1 }}>
            <Typography fontWeight={700}>{t('pwa.install')}</Typography>
            <Typography variant="body2" color="text.secondary">
              {ios ? <>Tap <IosShare sx={{ fontSize: 16, verticalAlign: 'text-bottom' }} /> then “Add to Home Screen”.</> : t('pwa.installText')}
            </Typography>
            {!ios && (
              <Stack direction="row" spacing={1} sx={{ mt: 1.5 }}>
                <Button variant="contained" size="small" onClick={install}>{t('pwa.installBtn')}</Button>
                <Button size="small" onClick={dismiss}>{t('pwa.later')}</Button>
              </Stack>
            )}
          </Box>
          <IconButton size="small" onClick={dismiss} aria-label="Close"><Close fontSize="small" /></IconButton>
        </Stack>
      </Paper>
    </Slide>
  );
}
