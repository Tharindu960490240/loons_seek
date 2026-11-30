'use client';
// Custom snackbar (ported from the AFC portal's CustomSnackbar).
// Same look and props:  <CustomSnackbar open severity message onClose anchorOrigin />
// Plus a provider so any screen can call either:
//   const { enqueueSnackbar } = useSnackbar();  enqueueSnackbar('Saved', { variant: 'success' });
//   const toast = useToast();                    toast('Saved');            // existing Loons Seek API
import { createContext, useCallback, useContext, useMemo, useRef, useState } from 'react';
import Snackbar, { type SnackbarCloseReason, type SnackbarOrigin } from '@mui/material/Snackbar';
import Slide, { type SlideProps } from '@mui/material/Slide';
import IconButton from '@mui/material/IconButton';
import CheckCircleRounded from '@mui/icons-material/CheckCircleRounded';
import ErrorRounded from '@mui/icons-material/ErrorRounded';
import WarningAmberRounded from '@mui/icons-material/WarningAmberRounded';
import InfoRounded from '@mui/icons-material/InfoRounded';
import CloseRounded from '@mui/icons-material/CloseRounded';
import { useI18n } from '@/lib/i18n';

import '@/styles/customSnackbar.css';

const AUTO_HIDE = 4000;

export type Severity = 'success' | 'error' | 'warning' | 'info';

const VARIANTS: Record<Severity, { titleKey: string; Icon: typeof InfoRounded }> = {
  success: { titleKey: 'toast.success', Icon: CheckCircleRounded },
  error: { titleKey: 'toast.error', Icon: ErrorRounded },
  warning: { titleKey: 'toast.warning', Icon: WarningAmberRounded },
  info: { titleKey: 'toast.info', Icon: InfoRounded },
};

const SlideFromRight = (props: SlideProps) => <Slide {...props} direction="left" />;

interface CustomSnackbarProps {
  open: boolean;
  severity?: Severity;
  title?: string;
  message: React.ReactNode;
  onClose?: (event: React.SyntheticEvent | Event | null, reason?: SnackbarCloseReason | 'closeButton') => void;
  onExited?: () => void;
  autoHideDuration?: number;
  anchorOrigin?: SnackbarOrigin;
}

const CustomSnackbar = ({
  open,
  severity = 'info',
  title,
  message,
  onClose,
  onExited,
  autoHideDuration = AUTO_HIDE,
  anchorOrigin = { vertical: 'top', horizontal: 'right' },
}: CustomSnackbarProps) => {
  const { t } = useI18n();
  const v = VARIANTS[severity] || VARIANTS.info;
  const Icon = v.Icon;

  const handleClose = (event: React.SyntheticEvent | Event | null, reason?: SnackbarCloseReason | 'closeButton') => {
    if (reason === 'clickaway') return; // a stray click should not hide the message
    if (onClose) onClose(event, reason);
  };

  return (
    <Snackbar
      anchorOrigin={anchorOrigin}
      open={open}
      autoHideDuration={autoHideDuration}
      onClose={handleClose}
      slots={{ transition: SlideFromRight }}
      slotProps={{ transition: { onExited } }}
      sx={{ displayPrint: 'none', top: { xs: 72, sm: 80 } }}
    >
      <div className={`afc-toast afc-toast-${severity}`} role={severity === 'error' ? 'alert' : 'status'}>
        <span className="afc-toast-icon">
          <Icon fontSize="small" />
        </span>

        <div className="afc-toast-body">
          <strong className="afc-toast-title">{title || t(v.titleKey)}</strong>
          <span className="afc-toast-message">{message}</span>
        </div>

        <IconButton size="small" className="afc-toast-close" aria-label="Close" onClick={(e) => handleClose(e, 'closeButton')}>
          <CloseRounded fontSize="small" />
        </IconButton>

        {/* shrinking bar = time left before the message hides */}
        <span className="afc-toast-progress" style={{ animationDuration: `${autoHideDuration}ms` }} />
      </div>
    </Snackbar>
  );
};

export default CustomSnackbar;

// ---------------------------------------------------------------------------
// App-wide provider: shows one toast at a time, queues the rest.
// ---------------------------------------------------------------------------
type EnqueueOptions = { variant?: Severity; title?: string; autoHideDuration?: number };
type QueueItem = { key: number; message: string; severity: Severity; title?: string; autoHideDuration?: number };

const SnackbarContext = createContext<{ enqueueSnackbar: (message: string, opts?: EnqueueOptions) => void; closeSnackbar: () => void }>({
  enqueueSnackbar: () => {},
  closeSnackbar: () => {},
});

export function SnackbarProvider({ children }: { children: React.ReactNode }) {
  const queue = useRef<QueueItem[]>([]);
  const currentRef = useRef<QueueItem | null>(null);
  const [current, setCurrent] = useState<QueueItem | null>(null);
  const [open, setOpen] = useState(false);

  const display = useCallback((item: QueueItem | null) => {
    currentRef.current = item;
    setCurrent(item);
    setOpen(!!item);
  }, []);
  const showNext = useCallback(() => display(queue.current.shift() || null), [display]);

  const enqueueSnackbar = useCallback(
    (message: string, opts: EnqueueOptions = {}) => {
      const item: QueueItem = {
        key: Date.now() + Math.random(),
        message: String(message),
        severity: opts.variant || 'info',
        title: opts.title,
        // errors stay a little longer so people can read them
        autoHideDuration: opts.autoHideDuration ?? (opts.variant === 'error' ? 6000 : AUTO_HIDE),
      };
      // Ignore an exact repeat of what is showing or waiting (e.g. the same error fired twice).
      if (currentRef.current?.message === item.message || queue.current.some((q) => q.message === item.message)) return;
      if (!currentRef.current) return display(item);
      queue.current.push(item);
      setOpen(false); // hide the current one; onExited shows the next
    },
    [display],
  );

  const closeSnackbar = useCallback(() => setOpen(false), []);
  const value = useMemo(() => ({ enqueueSnackbar, closeSnackbar }), [enqueueSnackbar, closeSnackbar]);

  return (
    <SnackbarContext.Provider value={value}>
      {children}
      {current && (
        <CustomSnackbar
          key={current.key}
          open={open}
          severity={current.severity}
          title={current.title}
          message={current.message}
          autoHideDuration={current.autoHideDuration}
          onClose={() => setOpen(false)}
          onExited={showNext}
        />
      )}
    </SnackbarContext.Provider>
  );
}

export const useSnackbar = () => useContext(SnackbarContext);

// ---------------------------------------------------------------------------
// Loons Seek shorthand used across the app:  toast(message, severity = 'success', { title, duration })
// ---------------------------------------------------------------------------
export const ToastProvider = SnackbarProvider;

export function useToast() {
  const { enqueueSnackbar } = useSnackbar();
  return useCallback(
    (msg: string, severity: Severity = 'success', opts?: { title?: string; duration?: number }) =>
      enqueueSnackbar(msg, { variant: severity, title: opts?.title, autoHideDuration: opts?.duration }),
    [enqueueSnackbar],
  );
}
