'use client';
import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { Box, IconButton, Paper, Portal, Slide, Stack, Typography, keyframes } from '@mui/material';
import CheckCircle from '@mui/icons-material/CheckCircleRounded';
import ErrorIcon from '@mui/icons-material/ErrorRounded';
import Info from '@mui/icons-material/InfoRounded';
import Warning from '@mui/icons-material/WarningRounded';
import Close from '@mui/icons-material/CloseRounded';

type Severity = 'success' | 'error' | 'info' | 'warning';
type Toast = { id: number; msg: string; severity: Severity; title?: string; duration: number };
type ToastFn = (msg: string, severity?: Severity, opts?: { title?: string; duration?: number }) => void;

const STYLES: Record<Severity, { color: string; bg: string; icon: React.ElementType }> = {
  success: { color: '#059669', bg: '#ECFDF5', icon: CheckCircle },
  error: { color: '#E11D48', bg: '#FFF1F2', icon: ErrorIcon },
  info: { color: '#2563EB', bg: '#EFF6FF', icon: Info },
  warning: { color: '#EA580C', bg: '#FFF7ED', icon: Warning },
};

const shrink = keyframes`from { transform: scaleX(1); } to { transform: scaleX(0); }`;
const ToastContext = createContext<ToastFn>(() => undefined);

function ToastItem({ toast, onClose }: { toast: Toast; onClose: () => void }) {
  const [paused, setPaused] = useState(false);
  const [open, setOpen] = useState(true);
  const remaining = useRef(toast.duration);
  const started = useRef(Date.now());
  const s = STYLES[toast.severity];
  const Icon = s.icon;

  useEffect(() => {
    if (paused) return;
    started.current = Date.now();
    const timer = setTimeout(() => setOpen(false), remaining.current);
    return () => {
      clearTimeout(timer);
      remaining.current -= Date.now() - started.current;
    };
  }, [paused]);

  return (
    <Slide direction="up" in={open} appear onExited={onClose} timeout={{ enter: 260, exit: 200 }}>
      <Paper
        role={toast.severity === 'error' ? 'alert' : 'status'}
        onMouseEnter={() => setPaused(true)}
        onMouseLeave={() => setPaused(false)}
        sx={{
          pointerEvents: 'auto', position: 'relative', overflow: 'hidden', width: { xs: 'calc(100vw - 32px)', sm: 400 },
          borderRadius: 4, border: '1px solid', borderColor: 'divider', boxShadow: '0 18px 40px -12px rgba(15,23,42,.28)',
        }}
      >
        <Stack direction="row" spacing={1.5} sx={{ p: 1.75, pr: 1, alignItems: 'flex-start' }}>
          <Box sx={{ width: 36, height: 36, flexShrink: 0, borderRadius: '50%', display: 'grid', placeItems: 'center', bgcolor: s.bg, color: s.color, '.dark &': { bgcolor: 'action.hover' } }}>
            <Icon fontSize="small" />
          </Box>
          <Box sx={{ flex: 1, minWidth: 0, pt: 0.75 }}>
            {toast.title && <Typography fontWeight={700} sx={{ lineHeight: 1.3 }}>{toast.title}</Typography>}
            <Typography variant="body2" color={toast.title ? 'text.secondary' : 'text.primary'} fontWeight={toast.title ? 400 : 500} sx={{ lineHeight: 1.45 }}>
              {toast.msg}
            </Typography>
          </Box>
          <IconButton size="small" onClick={() => setOpen(false)} aria-label="Close"><Close fontSize="small" /></IconButton>
        </Stack>
        <Box
          sx={{
            position: 'absolute', left: 0, right: 0, bottom: 0, height: 3, bgcolor: s.color, transformOrigin: 'left',
            animation: `${shrink} ${toast.duration}ms linear forwards`, animationPlayState: paused ? 'paused' : 'running',
          }}
        />
      </Paper>
    </Slide>
  );
}

/** Rassa.lk snackbar: stacked, coloured by type, pauses on hover, with a countdown bar. */
export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const toast = useCallback<ToastFn>((msg, severity = 'success', opts) => {
    setToasts((list) => [...list.slice(-2), { id: Date.now() + Math.random(), msg, severity, title: opts?.title, duration: opts?.duration ?? (severity === 'error' ? 6000 : 4000) }]);
  }, []);

  return (
    <ToastContext.Provider value={toast}>
      {children}
      <Portal>
        <Stack
          spacing={1.25}
          sx={{
            position: 'fixed', zIndex: 2000, pointerEvents: 'none',
            bottom: { xs: 16, sm: 24 }, left: { xs: 16, sm: 'auto' }, right: { xs: 16, sm: 24 }, alignItems: { xs: 'center', sm: 'flex-end' },
          }}
        >
          {toasts.map((t) => (
            <ToastItem key={t.id} toast={t} onClose={() => setToasts((list) => list.filter((x) => x.id !== t.id))} />
          ))}
        </Stack>
      </Portal>
    </ToastContext.Provider>
  );
}

export const useToast = () => useContext(ToastContext);
