'use client';
import Link from 'next/link';
import { Alert, Box, Card, Container, Link as MuiLink, Stack, Typography } from '@mui/material';
import Translate from '@mui/icons-material/TranslateOutlined';
import Mail from '@mui/icons-material/MailOutlineRounded';
import Policy from '@mui/icons-material/PolicyOutlined';
import Gavel from '@mui/icons-material/GavelOutlined';
import { useI18n } from '@/lib/i18n';
import { DocKey, LEGAL, LEGAL_DOCS, fill } from '@/lib/legal';

const LOCALES = { EN: 'en-GB', SI: 'si-LK', TA: 'ta-LK' } as const;

/** Turns "{email}" inside already-filled text into a mailto link. */
function withEmail(text: string) {
  const parts = text.split(LEGAL.email);
  return parts.flatMap((part, i) =>
    i === 0 ? [part] : [<MuiLink key={i} href={`mailto:${LEGAL.email}`}>{LEGAL.email}</MuiLink>, part],
  );
}

export default function LegalPage({ doc }: { doc: DocKey }) {
  const { t, lang } = useI18n();
  const d = LEGAL_DOCS[doc][lang];
  const other: DocKey = doc === 'privacy' ? 'terms' : 'privacy';
  const effective = new Intl.DateTimeFormat(LOCALES[lang], { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Asia/Colombo' })
    .format(new Date(`${LEGAL.version}T00:00:00+05:30`));

  return (
    <Container maxWidth="lg" sx={{ py: { xs: 3, md: 5 } }}>
      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: '240px 1fr' }, gap: { xs: 2, md: 5 }, alignItems: 'start' }}>
        {/* Contents: sticky sidebar on desktop, hidden on phones (the page is short enough to scroll) */}
        <Box component="nav" aria-label={t('legal.contents')} sx={{ display: { xs: 'none', md: 'block' }, position: 'sticky', top: 88 }}>
          <Typography variant="overline" color="text.secondary">{t('legal.contents')}</Typography>
          <Stack component="ol" spacing={0.25} sx={{ listStyle: 'none', p: 0, m: 0, mt: 1, borderLeft: 1, borderColor: 'divider' }}>
            {d.sections.map((s, i) => (
              <li key={s.id}>
                <MuiLink
                  href={`#${s.id}`}
                  underline="none"
                  color="text.secondary"
                  sx={{ display: 'block', py: 0.6, pl: 1.75, ml: '-1px', borderLeft: '2px solid transparent', fontSize: 14, lineHeight: 1.4, '&:hover': { color: 'primary.main', borderLeftColor: 'primary.main' } }}
                >
                  {i + 1}. {s.h}
                </MuiLink>
              </li>
            ))}
          </Stack>
        </Box>

        <Box component="article" sx={{ minWidth: 0, maxWidth: 760 }}>
          <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center', mb: 1 }}>
            <Box sx={{ width: 44, height: 44, borderRadius: '12px', display: 'grid', placeItems: 'center', bgcolor: 'primary.main', color: 'primary.contrastText', flexShrink: 0 }}>
              {doc === 'privacy' ? <Policy /> : <Gavel />}
            </Box>
            <Typography variant="h4" component="h1" sx={{ fontSize: { xs: '1.6rem', md: '2.125rem' } }}>{d.title}</Typography>
          </Stack>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
            {t('legal.effective', { date: effective })}
          </Typography>

          {lang !== 'EN' && (
            <Alert severity="info" icon={<Translate fontSize="small" />} sx={{ mb: 3, borderRadius: '12px' }}>
              {t('legal.langNote')}
            </Alert>
          )}

          <Typography sx={{ fontSize: { xs: 16, md: 17 }, lineHeight: 1.7, mb: 4 }}>{fill(d.intro)}</Typography>

          {d.sections.map((s, i) => (
            <Box key={s.id} component="section" id={s.id} sx={{ scrollMarginTop: 88, mb: 4 }}>
              <Typography variant="h6" component="h2" sx={{ mb: 1.25, fontWeight: 700 }}>
                {i + 1}. {s.h}
              </Typography>
              {s.p.map((block, j) =>
                Array.isArray(block) ? (
                  <Box key={j} component="ul" sx={{ pl: 2.5, my: 1.25, '& li': { mb: 0.9, lineHeight: 1.7, pl: 0.5 }, '& li::marker': { color: 'primary.main' } }}>
                    {block.map((item, k) => <li key={k}><Typography component="span">{withEmail(fill(item))}</Typography></li>)}
                  </Box>
                ) : (
                  <Typography key={j} sx={{ lineHeight: 1.7, mb: 1.25 }}>{withEmail(fill(block))}</Typography>
                ),
              )}
            </Box>
          ))}

          <Card sx={{ p: { xs: 2, md: 2.5 }, borderRadius: '16px', display: 'flex', gap: 2, alignItems: 'flex-start' }}>
            <Mail color="primary" sx={{ mt: 0.25 }} />
            <Box sx={{ minWidth: 0 }}>
              <Typography fontWeight={700}>{LEGAL.company}</Typography>
              {LEGAL.address && <Typography variant="body2" color="text.secondary">{LEGAL.address}</Typography>}
              <MuiLink href={`mailto:${LEGAL.email}`} variant="body2" sx={{ wordBreak: 'break-all' }}>{LEGAL.email}</MuiLink>
              <Typography variant="body2" sx={{ mt: 1.5 }}>
                <MuiLink component={Link} href={`/${other}`}>{t(`legal.${other}`)}</MuiLink>
              </Typography>
            </Box>
          </Card>
        </Box>
      </Box>
    </Container>
  );
}
