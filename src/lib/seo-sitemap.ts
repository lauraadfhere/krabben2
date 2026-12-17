import 'server-only';

import type {MetadataRoute} from 'next';
import {getCatalogSnapshot} from '@/lib/catalog/repository';
import {policySlugs} from '@/lib/policy-content';
import {routing} from '@/i18n/routing';
import {hreflangAlternates, SITE_URL} from '@/lib/seo';

type Frequency = NonNullable<MetadataRoute.Sitemap[number]['changeFrequency']>;

function pushLocalized(
  entries: MetadataRoute.Sitemap,
  path: string,
  options: {
    lastModified?: Date;
    changeFrequency?: Frequency;
    priority?: number;
  }
) {
  const normalized = path.startsWith('/') || path === '' ? path : `/${path}`;
  for (const locale of routing.locales) {
    entries.push({
      url: `${SITE_URL}/${locale}${normalized}`,
      lastModified: options.lastModified ?? new Date(),
      changeFrequency: options.changeFrequency ?? 'weekly',
      priority: options.priority,
      alternates: {languages: hreflangAlternates(normalized)}
    });
  }
}

export async function buildSitemap(): Promise<MetadataRoute.Sitemap> {
  const snapshot = await getCatalogSnapshot();
  const entries: MetadataRoute.Sitemap = [];
  const now = new Date();

  pushLocalized(entries, '', {
    lastModified: now,
    changeFrequency: 'daily',
    priority: 1
  });

  pushLocalized(entries, '/catalog', {
    lastModified: now,
    changeFrequency: 'daily',
    priority: 0.9
  });

  for (const slug of policySlugs) {
    pushLocalized(entries, `/${slug}`, {
      lastModified: now,
      changeFrequency: 'monthly',
      priority: 0.45
    });
  }

  for (const product of snapshot.products) {
    if (product.isDemo) continue;
    const path = `/books/${encodeURIComponent(product.id)}`;
    const stamp = product.updatedAt || product.publishedAt;
    const lastModified = stamp ? new Date(stamp) : now;
    pushLocalized(entries, path, {
      lastModified: Number.isNaN(lastModified.getTime()) ? now : lastModified,
      changeFrequency: 'weekly',
      priority: product.featured ? 0.85 : 0.75
    });
  }

  return entries;
}