import {getTranslations, setRequestLocale} from 'next-intl/server';
import {redirect} from 'next/navigation';
import {Suspense} from 'react';
import {AccountDashboard} from '@/components/account-dashboard';
import {getCurrentUser, storeAdminLabel} from '@/lib/appwrite/server';
import {normalizeCloudinaryImageUrl} from '@/lib/store/types';
import {routing} from '@/i18n/routing';

export function generateStaticParams() {
  return routing.locales.map((locale) => ({locale}));
}

async function AccountContent({locale}: {locale: string}) {
  const [t, homeT] = await Promise.all([
    getTranslations('Account'),
    getTranslations('HomePage')
  ]);
  const user = await getCurrentUser();
  if (!user) redirect(`/${locale}/account/access`);

  const messages = {
    account: t('account'),
    greeting: t('greeting'),
    profile: t('profile'),
    displayName: t('displayName'),
    email: t('email'),
    saveProfile: t('saveProfile'),
    savingProfile: t('savingProfile'),
    profileSaved: t('profileSaved'),
    profileError: t('profileError'),
    profileNameInvalid: t('profileNameInvalid'),
    profileAvatar: t('profileAvatar'),
    changeAvatar: t('changeAvatar'),
    uploadingAvatar: t('uploadingAvatar'),
    avatarSaved: t('avatarSaved'),
    avatarError: t('avatarError'),
    avatarFileInvalid: t('avatarFileInvalid'),
    orders: t('orders'),
    noOrders: t('noOrders'),
    loading: t('loading'),
    unavailable: t('unavailable'),
    order: t('order'),
    signOut: t('signOut'),
    backToStore: t('backToStore'),
    download: t('download'),
    read: t('read'),
    savedBooks: t('savedBooks'),
    savedBooksEmpty: t('savedBooksEmpty'),
    viewSavedBook: t('viewSavedBook'),
    removeSavedBook: t('removeSavedBook'),
    adminDashboard: t('adminDashboard'),
    verifyBannerTitle: t('verifyBannerTitle'),
    verifyBannerBody: t('verifyBannerBody', {email: '{email}'}),
    resendVerification: t('resendVerification'),
    resendingVerification: t('resendingVerification'),
    verificationResent: t('verificationResent'),
    verificationCooldown: t('verificationCooldown', {seconds: '{seconds}'}),
    verificationUnavailable: t('verificationUnavailable'),
    emailVerified: t('emailVerified'),
    emailNotVerified: t('emailNotVerified'),
    libraryTitle: t('libraryTitle'),
    libraryIntro: t('libraryIntro'),
    readingPace: t('readingPace'),
    readingPaceValue: t('readingPaceValue'),
    readingTimeTotal: t('readingTimeTotal'),
    readingTimeValue: t('readingTimeValue'),
    readingTimeValueHours: t('readingTimeValueHours'),
    readingTimeEmpty: t('readingTimeEmpty'),
    readingTimeBook: t('readingTimeBook'),
    readingChapterStage: t('readingChapterStage'),
    readingChapterFallback: t('readingChapterFallback'),
    booksInProgress: t('booksInProgress'),
    booksInProgressValue: t('booksInProgressValue'),
    booksInProgressZero: t('booksInProgressZero'),
    readingProgressTitle: t('readingProgressTitle'),
    readingProgressEmpty: t('readingProgressEmpty'),
    continueReading: t('continueReading'),
    continueProgress: t('continueProgress'),
    resumeReading: t('resumeReading'),
    myEbooks: t('myEbooks'),
    myEbooksEmpty: t('myEbooksEmpty'),
    viewBook: t('viewBook'),
    unavailableLibrary: t('unavailableLibrary'),
    notificationsTitle: t('notificationsTitle'),
    notificationsEmpty: t('notificationsEmpty'),
    notificationsViewAll: t('notificationsViewAll'),
    languageLabel: homeT('languageLabel'),
    languageEnglish: homeT('english'),
    languageFrench: homeT('french'),
    languageArabic: homeT('arabic')
  };

  return (
    <AccountDashboard
      locale={locale}
      userName={user.name || user.email}
      userEmail={user.email}
      emailVerified={user.emailVerification}
      isAdmin={user.labels.includes(storeAdminLabel)}
      profileAvatarUrl={
        normalizeCloudinaryImageUrl(
          'profileAvatarUrl' in user.prefs ? user.prefs.profileAvatarUrl : ''
        ) || ''
      }
      messages={messages}
    />
  );
}

export default async function AccountPage({
  params
}: {
  params: Promise<{locale: string}>;
}) {
  const {locale} = await params;
  setRequestLocale(locale);
  const t = await getTranslations('Account');

  return (
    <Suspense fallback={<main className="portal-page"><p className="shelf-message">{t('loading')}</p></main>}>
      <AccountContent locale={locale} />
    </Suspense>
  );
}
