import type { Metadata } from 'next';
import LegalPage from '@/components/LegalPage';

export const metadata: Metadata = {
  title: 'Privacy Policy',
  description: 'How Rassa.lk collects, uses and protects your personal information.',
};

export default function PrivacyPage() {
  return <LegalPage doc="privacy" />;
}
