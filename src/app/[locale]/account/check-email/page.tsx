import Image from 'next/image';
import {getTranslations, setRequestLocale} from 'next-intl/server';
import Link from 'next/link';
import {redirect} from 'next/navigation';

import {VerifyEmailBanner, type VerifyBannerMessages} from '@/components/verify-email-banner';
import {getCurrentUser} from '@/lib/appwrite/server';
import {routing} from '@/i18n/routing';

export function generateStaticParams() {
  return routing.locales.map((locale) => ({locale}));
}

export default async function CheckEmailPage({params}: {params: Promise<{locale: string}>}) {
  const {locale} = await params;
  setRequestLocale(locale);
  const user = await getCurrentUser();
  if (!user) redirect(`/${locale}/account/access`);
  if (user.emailVerification) redirect(`/${locale}/account`);

  const [t, footerT, accountT] = await Promise.all([
    getTranslations('Auth'),
    getTranslations('Footer'),
    getTranslations('Account')
  ]);

  const bannerMessages: VerifyBannerMessages = {
    verifyBannerTitle: accountT('verifyBannerTitle'),
    verifyBannerBody: accountT('verifyBannerBody', {email: '{email}'}),
    resendVerification: accountT('resendVerification'),
    resendingVerification: accountT('resendingVerification'),
    verificationResent: accountT('verificationResent'),
    verificationCooldown: accountT('verificationCooldown', {seconds: '{seconds}'}),
    verificationUnavailable: accountT('verificationUnavailable')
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
        <section className="portal-panel auth-entry-card verify-email-card">
          <p className="portal-eyebrow">{t('checkEmailEyebrow')}</p>
          <h1>{t('checkEmailTitle')}</h1>
          <p className="auth-forgot-intro">{t('checkEmailIntro', {email: user.email})}</p>
          <p className="auth-forgot-intro">{t('checkEmailSpam')}</p>
          <VerifyEmailBanner email={user.email} locale={locale} messages={bannerMessages} />
          <p className="portal-switch">
            <Link className="portal-text-button" href={`/${locale}/account`}>
              {t('goToAccount')}
            </Link>
          </p>
        </section>
      </div>
      <footer className="auth-entry-footer">
        <Link href={`/${locale}/privacy`}>{footerT('privacy')}</Link>
        <span aria-hidden="true">·</span>
        <Link href={`/${locale}/terms`}>{footerT('terms')}</Link>
      </footer>
    </main>
  );
}