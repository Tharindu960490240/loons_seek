import type { Metadata } from 'next';
import LegalPage from '@/components/LegalPage';

export const metadata: Metadata = {
  title: 'Terms of Use',
  description: 'The terms for using Rassa.lk as a job seeker or employer.',
};

export default function TermsPage() {
  return <LegalPage doc="terms" />;
}
