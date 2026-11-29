'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { BottomNavigation, BottomNavigationAction, Paper } from '@mui/material';
import HomeRounded from '@mui/icons-material/HomeRounded';
import SearchRounded from '@mui/icons-material/SearchRounded';
import BookmarkRounded from '@mui/icons-material/BookmarkRounded';
import NotificationsRounded from '@mui/icons-material/NotificationsRounded';
import PersonRounded from '@mui/icons-material/PersonRounded';
import ApartmentRounded from '@mui/icons-material/ApartmentRounded';
import WorkRounded from '@mui/icons-material/WorkRounded';
import AddCircleRounded from '@mui/icons-material/AddCircleRounded';
import AdminPanelSettingsRounded from '@mui/icons-material/AdminPanelSettingsRounded';
import LoginRounded from '@mui/icons-material/LoginRounded';
import { useAuth } from '@/lib/auth';
import { useI18n } from '@/lib/i18n';

export const BOTTOM_NAV_HEIGHT = 64;

/** Pages with their own sticky bottom bar hide the tab bar (e.g. the job page's Apply bar). */
export const hidesBottomNav = (path: string) => /^\/jobs\/[^/]+$/.test(path) || ['/login', '/register', '/forgot-password', '/reset-password'].includes(path);

/** App-style tab bar for phones. Items change with the user's role. */
export default function BottomNav() {
  const { t } = useI18n();
  const { user } = useAuth();
  const path = usePathname();
  if (hidesBottomNav(path)) return null;

  const items =
    user?.role === 'EMPLOYER'
      ? [
          { href: '/', label: t('nav.home'), icon: <HomeRounded /> },
          { href: '/employer', label: t('nav.myJobs'), icon: <WorkRounded /> },
          { href: '/employer/jobs/new', label: t('nav.post'), icon: <AddCircleRounded sx={{ fontSize: 34, color: 'primary.main' }} /> },
          { href: '/jobs', label: t('nav.search'), icon: <SearchRounded /> },
          { href: '/employer/company', label: t('nav.company'), icon: <ApartmentRounded /> },
        ]
      : user?.role === 'ADMIN'
        ? [
            { href: '/', label: t('nav.home'), icon: <HomeRounded /> },
            { href: '/jobs', label: t('nav.search'), icon: <SearchRounded /> },
            { href: '/companies', label: t('nav.companies'), icon: <ApartmentRounded /> },
            { href: '/admin', label: t('nav.admin'), icon: <AdminPanelSettingsRounded /> },
          ]
        : user
          ? [
              { href: '/', label: t('nav.home'), icon: <HomeRounded /> },
              { href: '/jobs', label: t('nav.search'), icon: <SearchRounded /> },
              { href: '/dashboard/saved', label: t('job.saved'), icon: <BookmarkRounded /> },
              { href: '/dashboard/alerts', label: t('nav.alerts'), icon: <NotificationsRounded /> },
              { href: '/dashboard', label: t('nav.me'), icon: <PersonRounded /> },
            ]
          : [
              { href: '/', label: t('nav.home'), icon: <HomeRounded /> },
              { href: '/jobs', label: t('nav.search'), icon: <SearchRounded /> },
              { href: '/companies', label: t('nav.companies'), icon: <ApartmentRounded /> },
              { href: '/login', label: t('nav.login'), icon: <LoginRounded /> },
            ];

  // Most specific matching tab wins (so /dashboard/saved doesn't also light up /dashboard)
  const active =
    items
      .map((i) => i.href)
      .filter((h) => (h === '/' ? path === '/' : path === h || path.startsWith(h + '/')))
      .sort((a, b) => b.length - a.length)[0] ?? false;

  return (
    <Paper
      elevation={0}
      sx={{
        display: { xs: 'block', md: 'none' },
        position: 'fixed', left: 0, right: 0, bottom: 0, zIndex: 1100, borderRadius: 0,
        borderTop: 1, borderColor: 'divider',
        bgcolor: 'rgba(255,255,255,.92)', backdropFilter: 'saturate(180%) blur(16px)',
        pb: 'env(safe-area-inset-bottom)',
        '.dark &': { bgcolor: 'rgba(11,18,32,.92)' },
      }}
    >
      <BottomNavigation
        value={active}
        showLabels
        sx={{
          height: BOTTOM_NAV_HEIGHT, bgcolor: 'transparent',
          '& .MuiBottomNavigationAction-root': { minWidth: 0, px: 0.5, color: 'text.secondary', '&.Mui-selected': { color: 'primary.main' } },
          '& .MuiBottomNavigationAction-label': { fontSize: 11, fontWeight: 600, mt: 0.25, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: '100%', '&.Mui-selected': { fontSize: 11 } },
        }}
      >
        {items.map((i) => (
          <BottomNavigationAction key={i.href} value={i.href} label={i.label} icon={i.icon} component={Link} href={i.href} />
        ))}
      </BottomNavigation>
    </Paper>
  );
}

