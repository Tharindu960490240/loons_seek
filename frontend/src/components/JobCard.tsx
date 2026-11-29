'use client';
import Link from 'next/link';
import { Box, Card, CardActionArea, Chip, Stack, Typography } from '@mui/material';
import PlaceOutlined from '@mui/icons-material/PlaceOutlined';
import Verified from '@mui/icons-material/Verified';
import BoltRounded from '@mui/icons-material/BoltRounded';
import PaymentsOutlined from '@mui/icons-material/PaymentsOutlined';
import type { Job } from '@/lib/api';
import { salaryText, timeAgo } from '@/lib/constants';
import { useI18n } from '@/lib/i18n';
import { CompanyAvatar } from './ui';

export default function JobCard({ job, compact = false }: { job: Job; compact?: boolean }) {
  const { t } = useI18n();
  const salary = salaryText(job.salaryMin, job.salaryMax);

  return (
    <Card
      sx={{
        position: 'relative',
        overflow: 'hidden',
        borderColor: job.featured ? 'secondary.main' : undefined,
        '&:hover': { boxShadow: '0 12px 32px -12px rgba(15,23,42,.18)', transform: 'translateY(-2px)', borderColor: 'primary.light' },
        ...(job.featured && {
          '&::before': { content: '""', position: 'absolute', inset: '0 auto 0 0', width: 4, bgcolor: 'secondary.main' },
        }),
      }}
    >
      <CardActionArea component={Link} href={`/jobs/${job.id}`} sx={{ p: { xs: 2, sm: 2.5 }, alignItems: 'flex-start' }}>
        <Stack direction="row" spacing={2}>
          <CompanyAvatar company={job.company} size={compact ? 44 : 52} />
          <Box sx={{ flex: 1, minWidth: 0 }}>
            <Stack direction="row" spacing={1} sx={{ alignItems: 'center', mb: 0.5, flexWrap: 'wrap', rowGap: 0.5 }}>
              {job.featured && (
                <Chip icon={<BoltRounded />} label={t('job.featured')} size="small" color="secondary" sx={{ height: 22, fontWeight: 700 }} />
              )}
              <Typography variant="caption" color="text.secondary">{timeAgo(job.createdAt, t)}</Typography>
            </Stack>
            <Typography variant={compact ? 'subtitle1' : 'h6'} sx={{ fontWeight: 700, lineHeight: 1.3 }} noWrap={compact}>
              {job.title}
            </Typography>
            <Stack direction="row" spacing={0.5} sx={{ alignItems: 'center', mt: 0.25 }}>
              <Typography color="text.secondary" fontWeight={500} noWrap>{job.company?.name}</Typography>
              {job.company?.verified && <Verified sx={{ fontSize: 16, color: 'info.main' }} />}
            </Stack>

            <Stack direction="row" spacing={2} sx={{ mt: 1.25, flexWrap: 'wrap', rowGap: 0.5, color: 'text.secondary' }}>
              <Stack direction="row" spacing={0.5} sx={{ alignItems: 'center' }}>
                <PlaceOutlined sx={{ fontSize: 18 }} />
                <Typography variant="body2">{job.city ? `${job.city}, ` : ''}{job.district}</Typography>
              </Stack>
              {salary && (
                <Stack direction="row" spacing={0.5} sx={{ alignItems: 'center', color: 'success.main' }}>
                  <PaymentsOutlined sx={{ fontSize: 18 }} />
                  <Typography variant="body2" fontWeight={600}>{salary}</Typography>
                </Stack>
              )}
            </Stack>

            {!compact && (
              <Typography variant="body2" color="text.secondary" sx={{ mt: 1.25, display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                {job.description}
              </Typography>
            )}

            <Stack direction="row" spacing={1} sx={{ mt: 1.5 }}>
              <Chip size="small" label={t(`job.${job.type}`)} variant="outlined" />
              <Chip size="small" label={t(`job.${job.workMode}`)} variant="outlined" />
            </Stack>
          </Box>
        </Stack>
      </CardActionArea>
    </Card>
  );
}
