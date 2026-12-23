import type { Metadata, Viewport } from 'next';
import { Manrope, Sora } from 'next/font/google';

import { Analytics } from '@/components/studio/Analytics';
import { getSiteUrl } from '@/lib/seo';
import './globals.css';

const sora = Sora({ subsets: ['latin'], display: 'swap', variable: '--font-display' });
const manrope = Manrope({ subsets: ['latin'], display: 'swap', variable: '--font-body' });

export const metadata: Metadata = {
  metadataBase: new URL(getSiteUrl()),
  title: { default: 'RangManch AI', template: '%s | RangManch AI' },
  description: 'Clean up singing, instrument and song recordings in your browser. Free, private and no sign-up.',
  applicationName: 'RangManch AI',
  icons: { icon: '/brand/logo-mark-light.svg' },
};

export const viewport: Viewport = { width: 'device-width', initialScale: 1, themeColor: '#fff8e9' };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${sora.variable} ${manrope.variable}`}>
      <body>
        {children}
        <Analytics />
      </body>
    </html>
  );
}
