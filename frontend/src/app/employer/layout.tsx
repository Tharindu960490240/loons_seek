'use client';
import SpaceDashboardOutlined from '@mui/icons-material/SpaceDashboardOutlined';
import AddCircleOutline from '@mui/icons-material/AddCircleOutline';
import ApartmentOutlined from '@mui/icons-material/ApartmentOutlined';
import DashShell from '@/components/DashShell';
import { useI18n } from '@/lib/i18n';

export default function EmployerLayout({ children }: { children: React.ReactNode }) {
  const { t } = useI18n();
  return (
    <DashShell
      role="EMPLOYER"
      title={t('emp.dashboard')}
      tabs={[
        { href: '/employer', label: t('emp.yourJobs'), icon: <SpaceDashboardOutlined /> },
        { href: '/employer/jobs/new', label: t('nav.postJob'), icon: <AddCircleOutline /> },
        { href: '/employer/company', label: t('emp.company'), icon: <ApartmentOutlined /> },
      ]}
    >
      {children}
    </DashShell>
  );
}
