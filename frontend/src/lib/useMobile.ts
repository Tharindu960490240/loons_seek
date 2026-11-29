'use client';
import { useMediaQuery, useTheme } from '@mui/material';

/** True on phones (< 600px). Used to make dialogs full-screen and tweak layouts. */
export function useMobile() {
  const theme = useTheme();
  return useMediaQuery(theme.breakpoints.down('sm'), { noSsr: true });
}
