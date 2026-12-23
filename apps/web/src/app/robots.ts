import type { MetadataRoute } from 'next';

import { getSiteUrl } from '@/lib/seo';

const SITE_URL = getSiteUrl();

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: '*',
      allow: '/',
      disallow: [
        '/dashboard',
        '/settings',
        '/billing',
        '/library',
        '/projects',
        '/profile',
        '/create-ai-video',
      ],
    },
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
