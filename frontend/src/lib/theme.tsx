'use client';
import { createTheme, alpha } from '@mui/material/styles';
import type {} from '@mui/x-date-pickers/themeAugmentation';
import { Spinner } from '@/components/Loader';

/**
 * Friendly, calm palette: a trustworthy blue, a warm amber accent and soft neutral backgrounds.
 * All text/background pairs meet WCAG AA contrast.
 */
export const brand = {
  blue: '#2563EB',
  blueDark: '#1D4ED8',
  sky: '#0EA5E9',
  teal: '#14B8A6',
  amber: '#F59E0B',
  green: '#059669',
  ink: '#0F172A',
  slate: '#475569',
  bg: '#F6F8FC',
};

const fontStack = [
  '"Inter Variable"',
  '"Noto Sans Sinhala"',
  '"Noto Sans Tamil"',
  'system-ui',
  '-apple-system',
  'Segoe UI',
  'Roboto',
  'sans-serif',
].join(',');

export const theme = createTheme({
  cssVariables: { colorSchemeSelector: 'class' },
  colorSchemes: {
    light: {
      palette: {
        primary: { main: brand.blue, light: '#60A5FA', dark: brand.blueDark, contrastText: '#fff' },
        // Filled chips and buttons always use white text, so every colour is a shade that keeps white readable
        secondary: { main: '#D97706', light: '#FBBF24', dark: '#B45309', contrastText: '#fff' },
        success: { main: brand.green, contrastText: '#fff' },
        info: { main: '#0284C7', contrastText: '#fff' },
        warning: { main: '#D97706', contrastText: '#fff' },
        error: { main: '#E11D48', contrastText: '#fff' },
        background: { default: brand.bg, paper: '#FFFFFF' },
        text: { primary: brand.ink, secondary: brand.slate },
        divider: 'rgba(15,23,42,0.08)',
      },
    },
    dark: {
      palette: {
        // Same rule in dark mode: white text on every filled chip and button
        primary: { main: '#3B82F6', light: '#60A5FA', dark: '#2563EB', contrastText: '#fff' },
        secondary: { main: '#D97706', light: '#FBBF24', dark: '#B45309', contrastText: '#fff' },
        success: { main: '#059669', contrastText: '#fff' },
        info: { main: '#0284C7', contrastText: '#fff' },
        warning: { main: '#D97706', contrastText: '#fff' },
        error: { main: '#E11D48', contrastText: '#fff' },
        background: { default: '#0B1220', paper: '#111A2E' },
        text: { primary: '#E2E8F0', secondary: '#94A3B8' },
        divider: 'rgba(226,232,240,0.08)',
      },
    },
  },
  shape: { borderRadius: 14 },
  typography: {
    fontFamily: fontStack,
    h1: { fontWeight: 800, letterSpacing: '-0.03em' },
    h2: { fontWeight: 800, letterSpacing: '-0.02em' },
    h3: { fontWeight: 700, letterSpacing: '-0.02em' },
    h4: { fontWeight: 700, letterSpacing: '-0.01em' },
    h5: { fontWeight: 700 },
    h6: { fontWeight: 650 },
    button: { textTransform: 'none', fontWeight: 600 },
  },
  components: {
    MuiIconButton: {
      // Icon buttons (save, delete) spin with the same Loons Seek spinner while waiting
      defaultProps: { loadingIndicator: <Spinner size={22} /> },
    },
    MuiButton: {
      // Every <Button loading> shows the Loons Seek spinner
      defaultProps: { disableElevation: true, loadingIndicator: <Spinner size={20} color="inherit" /> },
      styleOverrides: {
        root: ({ theme }) => ({
          borderRadius: 999,
          paddingInline: 20,
          // While loading, keep the brand colour (not disabled grey); the label hides and only the spinner shows
          '&.MuiButton-loading.MuiButton-containedPrimary': { backgroundColor: theme.vars.palette.primary.main, opacity: 0.92, '& .MuiButton-loadingIndicator': { color: theme.vars.palette.primary.contrastText } },
          '&.MuiButton-loading.MuiButton-containedSuccess': { backgroundColor: theme.vars.palette.success.main, opacity: 0.92, '& .MuiButton-loadingIndicator': { color: '#fff' } },
          '&.MuiButton-loading.MuiButton-outlined .MuiButton-loadingIndicator, &.MuiButton-loading.MuiButton-text .MuiButton-loadingIndicator': { color: theme.vars.palette.primary.main },
        }),
        sizeLarge: { paddingBlock: 12, fontSize: '1rem' },
      },
    },
    MuiCard: {
      defaultProps: { elevation: 0 },
      styleOverrides: {
        root: ({ theme }) => ({
          border: `1px solid ${theme.vars.palette.divider}`,
          transition: 'box-shadow .2s ease, transform .2s ease, border-color .2s ease',
        }),
      },
    },
    // backgroundImage: none stops MUI's dark-mode "elevation" tint, so cards keep one consistent colour
    MuiPaper: { styleOverrides: { root: { backgroundImage: 'none' }, rounded: { borderRadius: 18 } } },
    MuiToggleButton: {
      styleOverrides: {
        root: ({ theme }) => ({
          textTransform: 'none',
          fontWeight: 600,
          borderColor: theme.vars.palette.divider,
          color: theme.vars.palette.text.secondary,
          '&.Mui-selected, &.Mui-selected:hover': {
            color: theme.vars.palette.primary.main,
            backgroundColor: 'rgba(37, 99, 235, 0.08)',
          },
        }),
      },
    },
    MuiToggleButtonGroup: {
      styleOverrides: {
        root: { gap: 8, flexWrap: 'wrap' },
        grouped: ({ theme }) => ({
          margin: 0,
          borderRadius: '10px !important',
          border: `1px solid ${theme.vars.palette.divider} !important`,
          '&.Mui-selected': { borderColor: `${theme.vars.palette.primary.main} !important` },
        }),
      },
    },
    MuiAlert: { styleOverrides: { root: { borderRadius: 12 } } },
    MuiTooltip: { styleOverrides: { tooltip: { borderRadius: 8, fontSize: 12 } } },
    MuiMenu: { styleOverrides: { paper: { borderRadius: 14 } } },
    MuiAutocomplete: { styleOverrides: { paper: { borderRadius: 14 }, listbox: { padding: 6, '& .MuiAutocomplete-option': { borderRadius: 8 } } } },
    MuiChip: { styleOverrides: { root: { fontWeight: 500 } } },
    MuiTextField: { defaultProps: { fullWidth: true } },
    MuiOutlinedInput: { styleOverrides: { root: { borderRadius: 12 } } },
    MuiAppBar: {
      styleOverrides: {
        root: ({ theme }) => ({
          backgroundColor: alpha('#FFFFFF', 0.88),
          backdropFilter: 'saturate(180%) blur(16px)',
          color: theme.vars.palette.text.primary,
          borderBottom: `1px solid ${theme.vars.palette.divider}`,
          ...theme.applyStyles('dark', { backgroundColor: alpha('#0B1220', 0.85) }),
        }),
      },
    },
    MuiDialog: { styleOverrides: { paper: { borderRadius: 24 } } },
    MuiTab: { styleOverrides: { root: { textTransform: 'none', fontWeight: 600 } } },
    // Date & time pickers: rounded, friendly day/time cells
    MuiPickersDay: { styleOverrides: { root: { fontWeight: 500, borderRadius: 10 } } },
    MuiDateCalendar: { styleOverrides: { root: { borderRadius: 18 } } },
    MuiMultiSectionDigitalClockSection: { styleOverrides: { item: { borderRadius: 10 } } },
  },
});
