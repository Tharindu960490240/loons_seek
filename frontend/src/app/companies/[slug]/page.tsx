'use client';
import { use, useEffect, useState } from 'react';
import { Box, Chip, Container, Link as MuiLink, Paper, Stack, Typography } from '@mui/material';
import Verified from '@mui/icons-material/Verified';
import PlaceOutlined from '@mui/icons-material/PlaceOutlined';
import Groups from '@mui/icons-material/GroupsOutlined';
import Language from '@mui/icons-material/Language';
import { api, type CompanyLite, type Job, type Paged } from '@/lib/api';
import { CompanyAvatar, EmptyState } from '@/components/ui';
import JobCard from '@/components/JobCard';
import { useI18n } from '@/lib/i18n';
import Loader from '@/components/Loader';

export default function CompanyPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = use(params);
  const { t } = useI18n();
  const [company, setCompany] = useState<CompanyLite | null>(null);
  const [jobs, setJobs] = useState<Job[]>([]);
  const [missing, setMissing] = useState(false);

  useEffect(() => {
    api<CompanyLite>(`/companies/${slug}`).then(setCompany).catch(() => setMissing(true));
    api<Paged<Job>>(`/jobs?company=${slug}&pageSize=50`).then((r) => setJobs(r.items)).catch(() => undefined);
  }, [slug]);

  if (missing) return <Container sx={{ py: 8 }}><EmptyState title="Company not found" /></Container>;
  if (!company) return <Loader />;

  return (
    <>
      <Box sx={{ height: { xs: 120, md: 180 }, background: 'linear-gradient(135deg, #DBEAFE 0%, #E0F2FE 50%, #CCFBF1 100%)' }} />
      <Container maxWidth="lg" sx={{ mt: { xs: -6, md: -8 } }}>
        <Paper sx={{ p: { xs: 3, md: 4 }, boxShadow: '0 20px 40px -25px rgba(0,0,0,.3)' }}>
          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={3} sx={{ alignItems: { sm: 'center' } }}>
            <CompanyAvatar company={company} size={96} />
            <Box>
              <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
                <Typography variant="h4" component="h1">{company.name}</Typography>
                {company.verified && <Verified color="info" />}
              </Stack>
              <Stack direction="row" spacing={2} sx={{ mt: 1, color: 'text.secondary', flexWrap: 'wrap', rowGap: 1 }}>
                {company.industry && <Chip label={company.industry} size="small" />}
                {company.district && <Stack direction="row" spacing={0.5} sx={{ alignItems: 'center' }}><PlaceOutlined fontSize="small" /><span>{company.district}</span></Stack>}
                {company.size && <Stack direction="row" spacing={0.5} sx={{ alignItems: 'center' }}><Groups fontSize="small" /><span>{company.size}</span></Stack>}
                {company.website && <Stack direction="row" spacing={0.5} sx={{ alignItems: 'center' }}><Language fontSize="small" /><MuiLink href={company.website} target="_blank" rel="noopener">{company.website.replace(/^https?:\/\//, '')}</MuiLink></Stack>}
              </Stack>
            </Box>
          </Stack>
          {company.about && <Typography sx={{ mt: 3, whiteSpace: 'pre-line' }} color="text.secondary">{company.about}</Typography>}
        </Paper>

        <Typography variant="h5" sx={{ mt: 5, mb: 2 }}>{t('search.results', { n: jobs.length })}</Typography>
        <Stack spacing={2}>
          {jobs.map((j) => <JobCard key={j.id} job={j} />)}
          {jobs.length === 0 && <EmptyState title={t('dash.empty')} />}
        </Stack>
      </Container>
    </>
  );
}
