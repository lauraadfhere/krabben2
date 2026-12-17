import type {MetadataRoute} from 'next';

import {SITE_URL} from '@/lib/seo';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Krabben Books',
    short_name: 'Krabben',
    description: 'Ebooks, paperbacks, and notebooks from Krabben Books.',
    start_url: '/en',
    scope: '/',
    display: 'browser',
    background_color: '#fbfaf6',
    theme_color: '#f2cc0d',
    lang: 'en-GB',
    icons: [
      {
        src: '/api/site-icon',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'any'
      }
    ],
    id: SITE_URL
  };
}