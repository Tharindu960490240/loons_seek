import type { Metadata, Viewport } from 'next';
import { AppRouterCacheProvider } from '@mui/material-nextjs/v15-appRouter';
import InitColorSchemeScript from '@mui/material/InitColorSchemeScript';
import '@fontsource-variable/inter';
import '@fontsource/noto-sans-sinhala/400.css';
import '@fontsource/noto-sans-sinhala/600.css';
import '@fontsource/noto-sans-tamil/400.css';
import '@fontsource/noto-sans-tamil/600.css';
import Providers from '@/components/Providers';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import BottomNav from '@/components/BottomNav';
import MainArea from '@/components/MainArea';
import InstallPrompt from '@/components/InstallPrompt';
import ServiceWorker from '@/components/ServiceWorker';

export const metadata: Metadata = {
  title: { default: 'Loons Seek – Jobs in Sri Lanka', template: '%s | Loons Seek' },
  description: 'Find jobs in Sri Lanka. Search thousands of vacancies in Colombo, Kandy, Galle, Jaffna and island-wide. Apply online in English, Sinhala or Tamil.',
  applicationName: 'Loons Seek',
  appleWebApp: { capable: true, title: 'Loons Seek', statusBarStyle: 'default' },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  themeColor: [{ media: '(prefers-color-scheme: light)', color: '#FFFFFF' }, { media: '(prefers-color-scheme: dark)', color: '#0B1220' }],
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover', // draw under the iPhone notch / home bar; safe areas are padded in CSS
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body>
        <InitColorSchemeScript attribute="class" />
        <AppRouterCacheProvider>
          <Providers>
            <Header />
            <MainArea>{children}</MainArea>
            <Footer />
            <BottomNav />
            <InstallPrompt />
            <ServiceWorker />
          </Providers>
        </AppRouterCacheProvider>
      </body>
    </html>
  );
}
