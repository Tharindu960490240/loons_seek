'use client';
import Link from 'next/link';
import { Box, Container, Grid, Link as MuiLink, Stack, Typography } from '@mui/material';
import { Logo } from './Header';
import { useI18n } from '@/lib/i18n';

export default function Footer() {
  const { t } = useI18n();
  const cols = [
    { title: t('nav.findJobs'), links: [['/jobs', t('nav.findJobs')], ['/jobs?workMode=REMOTE', t('job.REMOTE')], ['/jobs?type=INTERNSHIP', t('job.INTERNSHIP')], ['/companies', t('nav.companies')]] },
    { title: t('nav.employers'), links: [['/register?role=EMPLOYER', t('nav.postJob')], ['/employer', t('emp.dashboard')]] },
    { title: 'Districts', links: [['/jobs?district=Colombo', 'Colombo'], ['/jobs?district=Kandy', 'Kandy'], ['/jobs?district=Galle', 'Galle'], ['/jobs?district=Jaffna', 'Jaffna']] },
  ];
  return (
    <Box component="footer" sx={{ mt: { xs: 6, md: 10 }, borderTop: 1, borderColor: 'divider', bgcolor: 'background.paper', pb: { xs: 'calc(76px + env(safe-area-inset-bottom))', md: 0 } }}>
      <Container maxWidth="lg" sx={{ py: { xs: 3, md: 6 } }}>
        <Grid container spacing={4}>
          <Grid size={{ xs: 12, md: 4 }}>
            <Logo />
            <Typography color="text.secondary" sx={{ mt: 2, maxWidth: 300, display: { xs: 'none', md: 'block' } }}>{t('brand.tagline')}</Typography>
          </Grid>
          {cols.map((c) => (
            <Grid key={c.title} size={{ xs: 6, md: 2.66 }} sx={{ display: { xs: 'none', md: 'block' } }}>
              <Typography fontWeight={700} gutterBottom>{c.title}</Typography>
              <Stack spacing={1}>
                {c.links.map(([href, label]) => (
                  <MuiLink key={href} component={Link} href={href} color="text.secondary" underline="hover">{label}</MuiLink>
                ))}
              </Stack>
            </Grid>
          ))}
        </Grid>
        <Stack
          direction={{ xs: 'column', sm: 'row' }}
          spacing={{ xs: 1, sm: 3 }}
          sx={{ mt: { xs: 2, md: 5 }, pt: { md: 3 }, borderTop: { md: 1 }, borderColor: { md: 'divider' }, justifyContent: 'space-between', alignItems: { sm: 'center' } }}
        >
          <Typography variant="body2" color="text.secondary">
            © {new Date().getFullYear()} Loons Seek · {t('footer.rights')}
          </Typography>
          <Stack direction="row" spacing={2.5}>
            <MuiLink component={Link} href="/privacy" variant="body2" color="text.secondary" underline="hover">{t('legal.privacy')}</MuiLink>
            <MuiLink component={Link} href="/terms" variant="body2" color="text.secondary" underline="hover">{t('legal.terms')}</MuiLink>
          </Stack>
        </Stack>
      </Container>
    </Box>
  );
}
