'use client';
import Link from 'next/link';
import { Avatar, Box, Button, Chip, Paper, Stack, Switch, Typography, type ChipProps, type SwitchProps } from '@mui/material';
import { Spinner } from '@/components/Loader';
import Computer from '@mui/icons-material/Computer';
import AccountBalance from '@mui/icons-material/AccountBalance';
import Savings from '@mui/icons-material/Savings';
import TrendingUp from '@mui/icons-material/TrendingUp';
import Hotel from '@mui/icons-material/Hotel';
import LocalHospital from '@mui/icons-material/LocalHospital';
import Engineering from '@mui/icons-material/Engineering';
import School from '@mui/icons-material/School';
import Factory from '@mui/icons-material/Factory';
import LocalShipping from '@mui/icons-material/LocalShipping';
import Badge from '@mui/icons-material/Badge';
import SupportAgent from '@mui/icons-material/SupportAgent';
import WorkOutline from '@mui/icons-material/WorkOutline';
import SearchOff from '@mui/icons-material/SearchOff';
import { assetUrl, type CompanyLite } from '@/lib/api';
import { initials } from '@/lib/constants';
import { useI18n } from '@/lib/i18n';

const ICONS: Record<string, React.ElementType> = {
  Computer, AccountBalance, Savings, TrendingUp, Hotel, LocalHospital, Engineering, School, Factory, LocalShipping, Badge, SupportAgent,
};

export function CategoryIcon({ name, ...props }: { name?: string | null } & React.ComponentProps<typeof WorkOutline>) {
  const Icon = (name && ICONS[name]) || WorkOutline;
  return <Icon {...props} />;
}

const PALETTE = ['#2563EB', '#0D9488', '#7C3AED', '#EA580C', '#0284C7', '#DB2777', '#16A34A', '#CA8A04'];
const colorFor = (s: string) => PALETTE[[...s].reduce((a, c) => a + c.charCodeAt(0), 0) % PALETTE.length];

export function CompanyAvatar({ company, size = 48 }: { company?: Pick<CompanyLite, 'name' | 'logoUrl'> | null; size?: number }) {
  const name = company?.name ?? '?';
  return (
    <Avatar
      variant="rounded"
      src={assetUrl(company?.logoUrl)}
      alt={name}
      sx={{ width: size, height: size, borderRadius: size > 60 ? '16px' : '12px', bgcolor: colorFor(name), color: '#fff', fontWeight: 700, fontSize: size * 0.36 }}
    >
      {initials(name)}
    </Avatar>
  );
}

const STATUS_COLORS: Record<string, ChipProps['color']> = {
  SUBMITTED: 'default', VIEWED: 'info', SHORTLISTED: 'secondary', REJECTED: 'error', HIRED: 'success',
  PENDING: 'warning', APPROVED: 'success', CLOSED: 'default',
};

export function StatusChip({ status, ...props }: { status: string } & ChipProps) {
  const { t } = useI18n();
  return <Chip size="small" label={t(`status.${status}`)} color={STATUS_COLORS[status] ?? 'default'} variant={status === 'SUBMITTED' || status === 'CLOSED' ? 'outlined' : 'filled'} {...props} />;
}

export function EmptyState({ title, text, action }: { title: string; text?: string; action?: { href: string; label: string } }) {
  return (
    <Paper variant="outlined" sx={{ p: { xs: 4, md: 6 }, textAlign: 'center', borderStyle: 'dashed', bgcolor: 'transparent' }}>
      <SearchOff sx={{ fontSize: 48, color: 'text.disabled' }} />
      <Typography variant="h6" sx={{ mt: 1 }}>{title}</Typography>
      {text && <Typography color="text.secondary" sx={{ mt: 0.5 }}>{text}</Typography>}
      {action && (
        <Button component={Link} href={action.href} variant="contained" sx={{ mt: 3 }}>
          {action.label}
        </Button>
      )}
    </Paper>
  );
}

export function StatCard({ label, value, icon, color = 'primary.main' }: { label: string; value: React.ReactNode; icon: React.ReactNode; color?: string }) {
  return (
    <Paper variant="outlined" sx={{ p: 2.5, display: 'flex', alignItems: 'center', gap: 2 }}>
      <Box sx={{ width: 48, height: 48, borderRadius: '12px', display: 'grid', placeItems: 'center', bgcolor: 'action.hover', color }}>{icon}</Box>
      <Box>
        <Typography variant="h5" fontWeight={800}>{value}</Typography>
        <Typography variant="body2" color="text.secondary">{label}</Typography>
      </Box>
    </Paper>
  );
}

export function PageTitle({ title, subtitle, action }: { title: string; subtitle?: string; action?: React.ReactNode }) {
  return (
    <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} sx={{ mb: 3, alignItems: { sm: 'center' }, justifyContent: 'space-between' }}>
      <Box>
        <Typography variant="h4" component="h1" sx={{ fontSize: { xs: '1.6rem', md: '2.125rem' } }}>{title}</Typography>
        {subtitle && <Typography color="text.secondary" sx={{ mt: 0.5 }}>{subtitle}</Typography>}
      </Box>
      {action}
    </Stack>
  );
}

/** A Switch that shows a spinner over its knob while the server confirms the change. */
export function BusySwitch({ loading, ...props }: SwitchProps & { loading?: boolean }) {
  return (
    <Box sx={{ position: 'relative', display: 'inline-flex' }}>
      <Switch {...props} disabled={props.disabled || loading} />
      {loading && (
        <Box sx={{ position: 'absolute', inset: 0, display: 'grid', placeItems: 'center', pointerEvents: 'none' }}>
          <Spinner size={22} />
        </Box>
      )}
    </Box>
  );
}
