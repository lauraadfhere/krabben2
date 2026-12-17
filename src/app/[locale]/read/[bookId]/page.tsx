import type {Metadata} from 'next';
import {getTranslations, setRequestLocale} from 'next-intl/server';
import {EpubReader, type ReaderMessages} from '@/components/epub-reader';
import {getProductById} from '@/lib/catalog/repository';
import {routing} from '@/i18n/routing';

export const instant = false;

export function generateStaticParams() {
  return routing.locales.map((locale) => ({locale}));
}

export async function generateMetadata({params}: {
  params: Promise<{locale: string; bookId: string}>;
}): Promise<Metadata> {
  const {locale} = await params;
  const t = await getTranslations({locale, namespace: 'Reader'});
  return {title: t('pageTitle'), robots: {index: false, follow: false}};
}

export default async function ReadPage({
  params
}: {
  params: Promise<{locale: string; bookId: string}>;
}) {
  const {locale, bookId} = await params;
  setRequestLocale(locale);
  const t = await getTranslations('Reader');
  const product = await getProductById(bookId).catch(() => null);

  const messages: ReaderMessages = {
    backToAccount: t('backToAccount'),
    contents: t('contents'),
    appearance: t('appearance'),
    fontSize: t('fontSize'),
    decreaseFont: t('decreaseFont'),
    increaseFont: t('increaseFont'),
    fontSerif: t('fontSerif'),
    fontSans: t('fontSans'),
    themeLight: t('themeLight'),
    themeSepia: t('themeSepia'),
    themeDark: t('themeDark'),
    previousPage: t('previousPage'),
    nextPage: t('nextPage'),
    loading: t('loading'),
    purchaseRequired: t('purchaseRequired'),
    purchaseRequiredBody: t('purchaseRequiredBody'),
    loadError: t('loadError'),
    viewBook: t('viewBook'),
    progress: t('progress'),
    timeLeftUnderOne: t('timeLeftUnderOne'),
    timeLeftMinutes: t('timeLeftMinutes'),
    timeLeftHoursMinutes: t('timeLeftHoursMinutes'),
    readingBreakTitle: t('readingBreakTitle'),
    readingBreakBody: t('readingBreakBody'),
    readingBreakContinue: t('readingBreakContinue')
  };

  return (
    <EpubReader
      bookId={bookId}
      bookTitle={product?.title ?? bookId}
      locale={locale}
      messages={messages}
    />
  );
}
