import type { Metadata, Viewport } from 'next';

import { Analytics } from '@/components/studio/Analytics';
import { ThemeBoot } from '@/components/ui/ThemeBoot';
import { ToastProvider } from '@/components/ui/Toast';
import { getSiteUrl } from '@/lib/seo';

import './globals.css';

export const metadata: Metadata = {
  metadataBase: new URL(getSiteUrl()),
  title: {
    default: 'RangManch AI',
    template: '%s | RangManch AI',
  },
  description: 'Clean up singing, instrument and song recordings in your browser. Free, private and no sign-up.',
  applicationName: 'RangManch AI',
  icons: {
    icon: '/brand/logo-mark-light.svg',
  },
  openGraph: {
    type: 'website',
    url: getSiteUrl(),
    siteName: 'RangManch AI',
    title: 'RangManch AI',
    description: 'Clean up singing, instrument and song recordings in your browser.',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'RangManch AI',
    description: 'Clean up singing, instrument and song recordings in your browser.',
  },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 5,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <link rel="icon" href="/brand/logo-mark-light.svg" data-rangmanch-favicon />
      </head>
      <body>
        <ToastProvider>
          <ThemeBoot />
          {children}
        </ToastProvider>
        <Analytics />
      </body>
    </html>
  );
}
