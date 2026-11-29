'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Box, Chip, Container, Tab, Tabs, Typography } from '@mui/material';
import { useRequireRole } from '@/lib/auth';
import type { Role } from '@/lib/api';
import Loader from './Loader';

export default function DashShell({ role, title, tabs, children }: {
  role: Role;
  title: string;
  tabs: { href: string; label: string; icon: React.ReactElement }[];
  children: React.ReactNode;
}) {
  const { user, ready } = useRequireRole(role);
  const pathname = usePathname();
  if (!ready) return <Loader />;

  // Pick the longest tab href that matches the current path
  const current = tabs.map((t) => t.href).filter((h) => pathname === h || pathname.startsWith(h + '/')).sort((a, b) => b.length - a.length)[0];

  return (
    <Box>
      <Box sx={{ bgcolor: 'background.paper', borderBottom: 1, borderColor: 'divider' }}>
        <Container maxWidth="lg" sx={{ pt: { xs: 2, md: 4 }, pb: { xs: 1.5, md: 0 } }}>
          <Typography variant="body2" color="text.secondary">{title}</Typography>
          <Typography variant="h4" component="h1" sx={{ mb: 1, fontSize: { xs: '1.5rem', md: '2.125rem' } }} noWrap>{user?.company?.name ?? user?.name}</Typography>
          {/* On phones the bottom tab bar does this job, so the tabs only show from tablet size up */}
          <Tabs value={current ?? false} variant="scrollable" scrollButtons="auto" allowScrollButtonsMobile sx={{ display: { xs: 'none', md: 'flex' } }}>
            {tabs.map((t) => (
              <Tab key={t.href} value={t.href} label={t.label} icon={t.icon} iconPosition="start" component={Link} href={t.href} sx={{ minHeight: { xs: 48, md: 56 }, px: { xs: 1.5, md: 2 } }} />
            ))}
          </Tabs>
          {/* Phones: compact pill switcher for sections that aren't in the bottom bar */}
          <Box sx={{ display: { xs: 'flex', md: 'none' }, gap: 1, overflowX: 'auto', pb: 0.5, mx: -2, px: 2, scrollbarWidth: 'none', '&::-webkit-scrollbar': { display: 'none' } }}>
            {tabs.map((t) => (
              <Chip
                key={t.href} component={Link} href={t.href} clickable label={t.label} icon={t.icon}
                color={current === t.href ? 'primary' : 'default'} variant={current === t.href ? 'filled' : 'outlined'}
                sx={{ flexShrink: 0, height: 36, '& .MuiChip-icon': { fontSize: 18 } }}
              />
            ))}
          </Box>
        </Container>
      </Box>
      <Container maxWidth="lg" sx={{ py: { xs: 2, md: 4 }, px: { xs: 1.5, sm: 2, md: 3 } }}>{children}</Container>
    </Box>
  );
}
