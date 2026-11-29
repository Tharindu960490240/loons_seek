'use client';
import AssignmentOutlined from '@mui/icons-material/AssignmentOutlined';
import BookmarkBorder from '@mui/icons-material/BookmarkBorder';
import NotificationsOutlined from '@mui/icons-material/NotificationsOutlined';
import PersonOutline from '@mui/icons-material/PersonOutline';
import DashShell from '@/components/DashShell';
import { useI18n } from '@/lib/i18n';

export default function SeekerLayout({ children }: { children: React.ReactNode }) {
  const { t } = useI18n();
  return (
    <DashShell
      role="SEEKER"
      title={t('nav.dashboard')}
      tabs={[
        { href: '/dashboard', label: t('dash.applications'), icon: <AssignmentOutlined /> },
        { href: '/dashboard/saved', label: t('dash.saved'), icon: <BookmarkBorder /> },
        { href: '/dashboard/alerts', label: t('dash.alerts'), icon: <NotificationsOutlined /> },
        { href: '/dashboard/profile', label: t('dash.profile'), icon: <PersonOutline /> },
      ]}
    >
      {children}
    </DashShell>
  );
}
