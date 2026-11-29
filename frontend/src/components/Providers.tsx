'use client';
import { CssBaseline, ThemeProvider } from '@mui/material';
import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider';
import { AdapterDayjs } from '@mui/x-date-pickers/AdapterDayjs';
import dayjs from 'dayjs';
import utc from 'dayjs/plugin/utc';
import timezone from 'dayjs/plugin/timezone';
import 'dayjs/locale/en-gb';
import 'dayjs/locale/si';
import 'dayjs/locale/ta';
import { theme } from '@/lib/theme';
import { I18nProvider, useI18n } from '@/lib/i18n';
import { AuthProvider } from '@/lib/auth';
import { ToastProvider } from './Toast';

dayjs.extend(utc);
dayjs.extend(timezone);

/** Every date and time on the site is shown and picked in Sri Lanka time, wherever the user is. */
export const LK_TZ = 'Asia/Colombo';

const DAYJS_LOCALE = { EN: 'en-gb', SI: 'si', TA: 'ta' } as const;

/** MUI X date/time pickers follow the selected site language (month & day names, week start). */
function DateProvider({ children }: { children: React.ReactNode }) {
  const { lang } = useI18n();
  dayjs.locale(DAYJS_LOCALE[lang]);
  return (
    <LocalizationProvider dateAdapter={AdapterDayjs} adapterLocale={DAYJS_LOCALE[lang]}>
      {children}
    </LocalizationProvider>
  );
}

export default function Providers({ children }: { children: React.ReactNode }) {
  return (
    <ThemeProvider theme={theme} defaultMode="light">
      <CssBaseline enableColorScheme />
      <I18nProvider>
        <DateProvider>
          <AuthProvider>
            <ToastProvider>{children}</ToastProvider>
          </AuthProvider>
        </DateProvider>
      </I18nProvider>
    </ThemeProvider>
  );
}
