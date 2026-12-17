import type {MetadataRoute} from 'next';

import {routing} from '@/i18n/routing';
import {SITE_URL} from '@/lib/seo';

const privatePrefixes = [
  '/admin',
  '/account',
  '/read',
  '/sample',
  '/cart',
  '/checkout',
  '/login',
  '/signup'
] as const;

function localizedDisallows(): string[] {
  return routing.locales.flatMap((locale) =>
    privatePrefixes.map((segment) => `/${locale}${segment}`)
  );
}

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: '*',
      allow: '/',
      disallow: ['/api/', '/go/', ...localizedDisallows()]
    },
    host: SITE_URL,
    sitemap: `${SITE_URL}/sitemap.xml`
  };
}