'use client';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useState } from 'react';
import {
  AppBar, Avatar, Box, Button, Container, Divider, Drawer, IconButton, List, ListItemButton,
  ListItemIcon, ListItemText, Menu, MenuItem, Stack, Toolbar, Tooltip, Typography, useColorScheme,
} from '@mui/material';
import MenuIcon from '@mui/icons-material/Menu';
import TranslateIcon from '@mui/icons-material/Translate';
import DarkModeOutlined from '@mui/icons-material/DarkModeOutlined';
import LightModeOutlined from '@mui/icons-material/LightModeOutlined';
import WorkOutline from '@mui/icons-material/WorkOutline';
import ApartmentOutlined from '@mui/icons-material/ApartmentOutlined';
import AddCircleOutline from '@mui/icons-material/AddCircleOutline';
import DashboardOutlined from '@mui/icons-material/DashboardOutlined';
import Logout from '@mui/icons-material/Logout';
import { useI18n, LANG_LABELS } from '@/lib/i18n';
import { homeFor, useAuth } from '@/lib/auth';
import { api, type Lang } from '@/lib/api';
import { initials } from '@/lib/constants';

export function Logo() {
  return (
    <Box component={Link} href="/" sx={{ display: 'flex', alignItems: 'center', gap: 1, textDecoration: 'none', color: 'inherit' }}>
      <Box
        sx={{
          width: 36, height: 36, borderRadius: '11px', display: 'grid', placeItems: 'center',
          background: 'linear-gradient(135deg, #2563EB 0%, #0EA5E9 60%, #14B8A6 100%)',
          color: '#fff', fontWeight: 900, fontSize: 20, boxShadow: '0 4px 14px rgba(37,99,235,.35)',
        }}
      >
        R
      </Box>
      <Typography variant="h6" sx={{ fontWeight: 800, letterSpacing: '-0.03em' }}>
        Rassa<Box component="span" sx={{ color: 'primary.main' }}>.lk</Box>
      </Typography>
    </Box>
  );
}

export default function Header() {
  const { t, lang, setLang } = useI18n();
  const { user, logout } = useAuth();
  const { mode, setMode } = useColorScheme();
  const router = useRouter();
  const pathname = usePathname();
  const [langEl, setLangEl] = useState<HTMLElement | null>(null);
  const [userEl, setUserEl] = useState<HTMLElement | null>(null);
  const [drawer, setDrawer] = useState(false);

  const changeLang = (l: Lang) => {
    setLang(l);
    setLangEl(null);
    if (user) api('/auth/me', { method: 'PATCH', json: { language: l } }).catch(() => undefined);
  };

  const nav = [
    { href: '/jobs', label: t('nav.findJobs'), icon: <WorkOutline /> },
    { href: '/companies', label: t('nav.companies'), icon: <ApartmentOutlined /> },
    { href: user?.role === 'EMPLOYER' ? '/employer/jobs/new' : '/register?role=EMPLOYER', label: t('nav.postJob'), icon: <AddCircleOutline /> },
  ];

  // "Post a job" points at /register for guests, so it must not light up on the Register page
  const isActive = (href: string) => {
    const path = href.split('?')[0];
    if (path === '/register') return false;
    return pathname === path || pathname.startsWith(path + '/');
  };

  const doLogout = () => {
    logout();
    setUserEl(null);
    setDrawer(false);
    router.push('/');
  };

  return (
    <AppBar position="sticky" elevation={0}>
      <Container maxWidth="lg">
        <Toolbar disableGutters sx={{ gap: { xs: 1, sm: 2 }, minHeight: { xs: 60, md: 68 } }}>
          <IconButton edge="start" sx={{ display: { md: 'none' } }} onClick={() => setDrawer(true)} aria-label="menu">
            <MenuIcon />
          </IconButton>
          <Logo />
          <Stack direction="row" spacing={0.5} sx={{ ml: 3, display: { xs: 'none', md: 'flex' } }}>
            {nav.map((n) => (
              <Button
                key={n.href}
                component={Link}
                href={n.href}
                color="inherit"
                sx={{ fontWeight: isActive(n.href) ? 700 : 500, color: isActive(n.href) ? 'primary.main' : 'text.primary' }}
              >
                {n.label}
              </Button>
            ))}
          </Stack>
          <Box sx={{ flex: 1 }} />

          <Tooltip title="Language / භාෂාව / மொழி">
            <Button color="inherit" startIcon={<TranslateIcon />} onClick={(e) => setLangEl(e.currentTarget)} sx={{ minWidth: 0, px: { xs: 1, sm: 2 } }}>
              <Box component="span" sx={{ display: { xs: 'none', sm: 'inline' } }}>{LANG_LABELS[lang]}</Box>
            </Button>
          </Tooltip>
          <Menu anchorEl={langEl} open={!!langEl} onClose={() => setLangEl(null)}>
            {(Object.keys(LANG_LABELS) as Lang[]).map((l) => (
              <MenuItem key={l} selected={l === lang} onClick={() => changeLang(l)}>
                {LANG_LABELS[l]}
              </MenuItem>
            ))}
          </Menu>

          <IconButton onClick={() => setMode(mode === 'dark' ? 'light' : 'dark')} sx={{ display: { xs: 'none', sm: 'inline-flex' } }} aria-label="toggle dark mode">
            {mode === 'dark' ? <LightModeOutlined /> : <DarkModeOutlined />}
          </IconButton>

          {user ? (
            <>
              <IconButton onClick={(e) => setUserEl(e.currentTarget)} sx={{ p: 0.5 }}>
                <Avatar sx={{ width: 36, height: 36, bgcolor: 'primary.main', fontSize: 15, fontWeight: 700 }}>{initials(user.name)}</Avatar>
              </IconButton>
              <Menu anchorEl={userEl} open={!!userEl} onClose={() => setUserEl(null)} transformOrigin={{ horizontal: 'right', vertical: 'top' }} anchorOrigin={{ horizontal: 'right', vertical: 'bottom' }}>
                <Box sx={{ px: 2, py: 1 }}>
                  <Typography fontWeight={700}>{user.name}</Typography>
                  <Typography variant="body2" color="text.secondary">{user.email}</Typography>
                </Box>
                <Divider />
                <MenuItem component={Link} href={homeFor(user)} onClick={() => setUserEl(null)}>
                  <ListItemIcon><DashboardOutlined fontSize="small" /></ListItemIcon>
                  {user.role === 'ADMIN' ? t('nav.admin') : user.role === 'EMPLOYER' ? t('emp.dashboard') : t('nav.dashboard')}
                </MenuItem>
                <MenuItem onClick={doLogout}>
                  <ListItemIcon><Logout fontSize="small" /></ListItemIcon>
                  {t('nav.logout')}
                </MenuItem>
              </Menu>
            </>
          ) : (
            <Stack direction="row" spacing={1}>
              <Button component={Link} href="/login" color="inherit" sx={{ display: { xs: 'none', sm: 'inline-flex' } }}>
                {t('nav.login')}
              </Button>
              <Button component={Link} href="/register" variant="contained" sx={{ whiteSpace: 'nowrap', px: { xs: 1.5, sm: 2.5 } }}>
                {t('nav.register')}
              </Button>
            </Stack>
          )}
        </Toolbar>
      </Container>

      <Drawer open={drawer} onClose={() => setDrawer(false)} PaperProps={{ sx: { width: 280, borderRadius: '0 24px 24px 0' } }}>
        <Box sx={{ p: 2.5 }}><Logo /></Box>
        <List sx={{ px: 1 }}>
          {nav.map((n) => (
            <ListItemButton key={n.href} component={Link} href={n.href} onClick={() => setDrawer(false)} sx={{ borderRadius: '12px' }}>
              <ListItemIcon>{n.icon}</ListItemIcon>
              <ListItemText primary={n.label} />
            </ListItemButton>
          ))}
          <Divider sx={{ my: 1 }} />
          {user ? (
            <>
              <ListItemButton component={Link} href={homeFor(user)} onClick={() => setDrawer(false)} sx={{ borderRadius: '12px' }}>
                <ListItemIcon><DashboardOutlined /></ListItemIcon>
                <ListItemText primary={t('nav.dashboard')} />
              </ListItemButton>
              <ListItemButton onClick={doLogout} sx={{ borderRadius: '12px' }}>
                <ListItemIcon><Logout /></ListItemIcon>
                <ListItemText primary={t('nav.logout')} />
              </ListItemButton>
            </>
          ) : (
            <ListItemButton component={Link} href="/login" onClick={() => setDrawer(false)} sx={{ borderRadius: '12px' }}>
              <ListItemText primary={t('nav.login')} />
            </ListItemButton>
          )}
          <ListItemButton onClick={() => setMode(mode === 'dark' ? 'light' : 'dark')} sx={{ borderRadius: '12px' }}>
            <ListItemIcon>{mode === 'dark' ? <LightModeOutlined /> : <DarkModeOutlined />}</ListItemIcon>
            <ListItemText primary={mode === 'dark' ? 'Light mode' : 'Dark mode'} />
          </ListItemButton>
        </List>
      </Drawer>
    </AppBar>
  );
}
