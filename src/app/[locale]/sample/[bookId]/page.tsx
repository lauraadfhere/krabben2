import type {Metadata} from 'next';
import {notFound} from 'next/navigation';
import {getTranslations, setRequestLocale} from 'next-intl/server';

import {SampleReaderPage} from '@/components/sample-reader';
import {routing} from '@/i18n/routing';
import {loadSample} from '@/lib/catalog/sample';
import {createPageMetadata} from '@/lib/seo';

export const instant = false;

type Props = {
  params: Promise<{locale: string; bookId: string}>;
};

export function generateStaticParams() {
  return routing.locales.map((locale) => ({locale}));
}

export async function generateMetadata({params}: Props): Promise<Metadata> {
  const {locale, bookId} = await params;
  const [t, sample] = await Promise.all([
    getTranslations({locale, namespace: 'Reader'}),
    loadSample(bookId)
  ]);
  if (!sample) {
    return {title: t('unavailable'), robots: {index: false, follow: false}};
  }
  return createPageMetadata({
    locale,
    path: `/sample/${encodeURIComponent(bookId)}`,
    title: t('samplePageTitle', {title: sample.title}),
    description: t('sampleBanner'),
    keywords: [sample.title, sample.author, 'Krabben Books'],
    index: false
  });
}

export default async function BookSamplePage({params}: Props) {
  const {locale, bookId} = await params;
  setRequestLocale(locale);
  const sample = await loadSample(bookId);
  if (!sample) notFound();

  return <SampleReaderPage bookId={bookId} locale={locale} title={sample.title} />;
}