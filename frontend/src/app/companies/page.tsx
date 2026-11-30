'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { Box, Card, CardActionArea, Container, Grid, Skeleton, Stack, Typography } from '@mui/material';
import Verified from '@mui/icons-material/Verified';
import { api } from '@/lib/api';
import { CompanyAvatar, EmptyState, PageTitle } from '@/components/ui';
import { useI18n } from '@/lib/i18n';

type Row = { id: string; name: string; slug: string; logoUrl?: string; verified: boolean; industry?: string; jobCount: number };

export default function CompaniesPage() {
  const { t } = useI18n();
  const [rows, setRows] = useState<Row[] | null>(null);
  useEffect(() => {
    api<Row[]>('/companies').then(setRows).catch(() => setRows([]));
  }, []);

  return (
    <Container maxWidth="lg" sx={{ py: { xs: 3, md: 5 } }}>
      <PageTitle title={t('home.companies')} />
      <Grid container spacing={2}>
        {!rows && [0, 1, 2, 3, 4, 5].map((i) => <Grid key={i} size={{ xs: 12, sm: 6, md: 4 }}><Skeleton variant="rounded" height={96} sx={{ borderRadius: '16px' }} /></Grid>)}
        {rows?.map((c) => (
          <Grid key={c.id} size={{ xs: 12, sm: 6, md: 4 }}>
            <Card sx={{ '&:hover': { borderColor: 'primary.main' } }}>
              <CardActionArea component={Link} href={`/companies/${c.slug}`} sx={{ p: 2.5, display: 'flex', gap: 2, justifyContent: 'flex-start' }}>
                <CompanyAvatar company={c} size={56} />
                <Box sx={{ minWidth: 0 }}>
                  <Stack direction="row" spacing={0.5} sx={{ alignItems: 'center' }}>
                    <Typography fontWeight={700} noWrap>{c.name}</Typography>
                    {c.verified && <Verified sx={{ fontSize: 16, color: 'info.main' }} />}
                  </Stack>
                  <Typography variant="body2" color="text.secondary">{c.industry}</Typography>
                  <Typography variant="body2" color="primary" fontWeight={600}>{c.jobCount} open jobs</Typography>
                </Box>
              </CardActionArea>
            </Card>
          </Grid>
        ))}
      </Grid>
      {rows?.length === 0 && <EmptyState title={t('dash.empty')} />}
    </Container>
  );
}
