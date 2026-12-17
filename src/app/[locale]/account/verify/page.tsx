import Image from 'next/image';
import {getTranslations, setRequestLocale} from 'next-intl/server';
import Link from 'next/link';
import {VerifyEmailPanel, type VerifyMessages} from '@/components/verify-email-panel';
import {routing} from '@/i18n/routing';

export function generateStaticParams() {
  return routing.locales.map((locale) => ({locale}));
}

export default async function AccountVerifyPage({
  params,
  searchParams
}: {
  params: Promise<{locale: string}>;
  searchParams: Promise<{userId?: string; secret?: string}>;
}) {
  const [{locale}, query] = await Promise.all([params, searchParams]);
  setRequestLocale(locale);
  const t = await getTranslations('Auth');
  const footerT = await getTranslations('Footer');

  const userId = typeof query.userId === 'string' && /^[a-zA-Z0-9._-]{1,36}$/.test(query.userId) ? query.userId : '';
  const secret = typeof query.secret === 'string' && query.secret.length <= 256 ? query.secret : '';

  const messages: VerifyMessages = {
    verifyTitle: t('verifyTitle'),
    verifying: t('verifying'),
    verifyDone: t('verifyDone'),
    verifyDoneBody: t('verifyDoneBody'),
    verifyExpired: t('verifyExpired'),
    verifyInvalid: t('verifyInvalid'),
    goToAccount: t('goToAccount'),
    tryAgain: t('tryAgain')
  };

  return (
    <main className="portal-page auth-entry-page">
      <header className="portal-header auth-entry-header">
        <Link className="portal-brand-logo" href={`/${locale}`} aria-label={t('backToStore')}>
          <Image
            src="/krabben-books-horizontal.png"
            alt="Krabben Books"
            width={7880}
            height={1865}
            sizes="(max-width: 600px) 155px, 220px"
            unoptimized
          />
        </Link>
        <Link className="portal-back-link" href={`/${locale}`}>{t('backToStore')}</Link>
      </header>
      <div className="auth-entry-layout">
        <VerifyEmailPanel locale={locale} userId={userId} secret={secret} messages={messages} />
      </div>
      <footer className="auth-entry-footer">
        <Link href={`/${locale}/privacy`}>{footerT('privacy')}</Link>
        <span aria-hidden="true">·</span>
        <Link href={`/${locale}/terms`}>{footerT('terms')}</Link>
      </footer>
    </main>
  );
}
