'use client';
import { usePathname } from 'next/navigation';
import { Box } from '@mui/material';
import { hidesBottomNav } from './BottomNav';

/**
 * Main content area. The footer below it carries the bottom padding for the phone tab bar,
 * so the last bit of every page stays visible above the bar.
 */
export default function MainArea({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  return (
    <Box component="main" data-tabbar={hidesBottomNav(path) ? 'hidden' : 'shown'} sx={{ minHeight: '70vh', overflowX: 'clip' }}>
      {children}
    </Box>
  );
}
