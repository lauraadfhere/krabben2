import type {Metadata} from 'next';
import {routing} from '@/i18n/routing';

export const SITE_HOST = new URL(process.env.SITE_URL ?? 'https://krabben.co.uk').host;

export const SITE_URL = new URL(process.env.SITE_URL ?? 'https://krabben.co.uk').origin;

/** Public path without locale prefix, e.g. `/catalog` or `/books/abc`. */
export function absoluteSiteUrl(locale: string, path = ''): string {
  const suffix = path.startsWith('/') ? path : path ? `/${path}` : '';
  return `${SITE_URL}/${locale}${suffix}`;
}

export function localizedPath(locale: string, path = ''): string {
  const suffix = path.startsWith('/') ? path : path ? `/${path}` : '';
  return `/${locale}${suffix}`;
}

export function hreflangAlternates(path = ''): Record<string, string> {
  const suffix = path.startsWith('/') ? path : path ? `/${path}` : '';
  const languages = Object.fromEntries(
    routing.locales.map((locale) => [locale, `${SITE_URL}/${locale}${suffix}`])
  );
  languages['x-default'] = `${SITE_URL}/en${suffix}`;
  return languages;
}

export function siteOrganizationJsonLd() {
  return {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name: 'Krabben Books',
    url: SITE_URL,
    logo: `${SITE_URL}/krabben-books-horizontal.png`,
    sameAs: [] as string[]
  };
}

export function siteWebSiteJsonLd(locale: string) {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: 'Krabben Books',
    url: `${SITE_URL}/${locale}`,
    inLanguage: locale,
    publisher: {'@type': 'Organization', name: 'Krabben Books', url: SITE_URL},
    potentialAction: {
      '@type': 'SearchAction',
      target: {
        '@type': 'EntryPoint',
        urlTemplate: `${SITE_URL}/${locale}/catalog?q={search_term_string}`
      },
      'query-input': 'required name=search_term_string'
    }
  };
}

const openGraphLocales: Record<string, string> = {
  en: 'en_GB',
  fr: 'fr_FR',
  ar: 'ar'
};

type PageMetadataInput = {
  locale: string;
  path: string;
  title: string;
  description: string;
  keywords: string[];
  index?: boolean;
};

export function createPageMetadata({
  locale,
  path,
  title,
  description,
  keywords,
  index = true
}: PageMetadataInput): Metadata {
  const canonical = localizedPath(locale, path);
  const languages = hreflangAlternates(path);
  const fullTitle = `${title} | Krabben Books`;
  const ogImage = `${SITE_URL}/krabben-books-horizontal.png`;

  return {
    title: {absolute: fullTitle},
    description,
    keywords,
    metadataBase: new URL(SITE_URL),
    alternates: {
      canonical,
      languages
    },
    openGraph: {
      title: fullTitle,
      description,
      url: canonical,
      siteName: 'Krabben Books',
      locale: openGraphLocales[locale] ?? locale,
      type: 'website',
      images: [{url: ogImage, alt: 'Krabben Books'}]
    },
    twitter: {
      card: 'summary_large_image',
      title: fullTitle,
      description,
      images: ['/krabben-books-horizontal.png']
    },
    robots: {
      index,
      follow: true
    }
  };
}
