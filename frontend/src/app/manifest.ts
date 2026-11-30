import type { MetadataRoute } from 'next';

/** Makes Loons Seek installable on phones ("Add to Home Screen") and opens it full-screen like an app. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Loons Seek – Jobs in Sri Lanka',
    short_name: 'Loons Seek',
    description: 'Find jobs in Sri Lanka. Apply in English, Sinhala or Tamil.',
    start_url: '/?source=pwa',
    scope: '/',
    display: 'standalone',
    orientation: 'portrait',
    background_color: '#F6F8FC',
    theme_color: '#2563EB',
    categories: ['business', 'productivity'],
    icons: [
      { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' },
      { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png' },
      { src: '/icons/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
    shortcuts: [
      { name: 'Search jobs', url: '/jobs', icons: [{ src: '/icons/icon-192.png', sizes: '192x192' }] },
      { name: 'My applications', url: '/dashboard', icons: [{ src: '/icons/icon-192.png', sizes: '192x192' }] },
    ],
  };
}
