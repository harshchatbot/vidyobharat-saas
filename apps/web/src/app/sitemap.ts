import type { MetadataRoute } from 'next';

import { HOME, TOOLS } from '@/components/studio/content';
import { getSiteUrl } from '@/lib/seo';

export default function sitemap(): MetadataRoute.Sitemap {
  return [HOME, ...TOOLS].map((page) => ({
    url: `${getSiteUrl()}${page.path}`,
    changeFrequency: page.path === '/' ? 'weekly' : 'monthly',
    priority: page.path === '/' ? 1 : 0.8,
  }));
}
