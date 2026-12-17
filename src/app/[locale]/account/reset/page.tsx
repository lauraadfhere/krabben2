import Image from 'next/image';
import {getTranslations, setRequestLocale} from 'next-intl/server';
import Link from 'next/link';
import {ResetPasswordForm, type ResetMessages} from '@/components/reset-password-form';
import {routing} from '@/i18n/routing';

export function generateStaticParams() {
  return routing.locales.map((locale) => ({locale}));
}

export default async function AccountResetPage({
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

  const userId = typeof query.userId === 'string' ? query.userId : '';
  const secret = typeof query.secret === 'string' ? query.secret : '';
  const linkValid = /^[a-zA-Z0-9._-]{1,36}$/.test(userId) && secret.length > 0 && secret.length <= 256;

  const messages: ResetMessages = {
    resetTitle: t('resetTitle'),
    newPassword: t('newPassword'),
    showPassword: t('showPassword'),
    hidePassword: t('hidePassword'),
    resetPassword: t('resetPassword'),
    resetting: t('resetting'),
    resetDone: t('resetDone'),
    resetDoneBody: t('resetDoneBody'),
    invalidResetLink: t('invalidResetLink'),
    backToSignIn: t('backToSignIn'),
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
        {linkValid ? (
          <ResetPasswordForm
            locale={locale}
            userId={userId}
            secret={secret}
            messages={messages}
          />
        ) : (
          <section className="portal-panel auth-entry-card">
            <h1>{messages.resetTitle}</h1>
            <p className="portal-error" role="alert">{messages.invalidResetLink}</p>
            <p className="portal-switch">
              <Link className="portal-text-button" href={`/${locale}/account/access`}>
                {messages.backToSignIn}
              </Link>
            </p>
          </section>
        )}
      </div>
      <footer className="auth-entry-footer">
        <Link href={`/${locale}/privacy`}>{footerT('privacy')}</Link>
        <span aria-hidden="true">·</span>
        <Link href={`/${locale}/terms`}>{footerT('terms')}</Link>
      </footer>
    </main>
  );
}
