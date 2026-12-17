'use client';

import Image from 'next/image';
import Link from 'next/link';
import {useLocale, useTranslations} from 'next-intl';

export function NotFoundPage() {
  const locale = useLocale();
  const t = useTranslations('NotFound');

  return (
    <>
      <header className="store-header-wrap">
        <div className="page-width not-found-header">
          <Link href={`/${locale}`} aria-label={t('home')}>
            <Image
              src="/krabben-books-horizontal.png"
              alt="Krabben Books"
              width={7880}
              height={1865}
              sizes="190px"
              unoptimized
              loading="eager"
              fetchPriority="high"
            />
          </Link>
          <Link className="not-found-header-link" href={`/${locale}/catalog`}>
            {t('browse')}
          </Link>
        </div>
      </header>
      <main className="page-width not-found-page">
        <p className="not-found-code" aria-hidden="true">404</p>
        <h1>{t('title')}</h1>
        <p className="not-found-description">{t('description')}</p>
        <div className="not-found-actions">
          <Link className="not-found-primary" href={`/${locale}`}>{t('home')}</Link>
          <Link className="not-found-secondary" href={`/${locale}/catalog`}>{t('browse')}</Link>
        </div>
      </main>
    </>
  );
}
