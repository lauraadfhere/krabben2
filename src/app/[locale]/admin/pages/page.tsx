import {getTranslations, setRequestLocale} from 'next-intl/server';
import {redirect} from 'next/navigation';
import {AdminPages} from '@/components/admin-pages';
import {getCurrentUser, storeAdminLabel} from '@/lib/appwrite/server';
import {getDefaultPolicyContent, policySlugs, type PolicySlug} from '@/lib/policy-content';
import {accountSignInPath} from '@/lib/account-redirect';
import {getStoreLogoUrl} from '@/lib/site-branding';

const localeCodes = ['en', 'fr', 'ar'] as const;
type Locale = typeof localeCodes[number];

export default async function AdminPagesRoute({
  params,
  searchParams
}: {
  params: Promise<{locale: string}>;
  searchParams: Promise<{policy?: string}>;
}) {
  const {locale} = await params;
  const {policy: requestedPolicy} = await searchParams;
  const selectedPolicy = policySlugs.includes(requestedPolicy as PolicySlug)
    ? requestedPolicy as PolicySlug
    : 'privacy';
  if (!localeCodes.includes(locale as Locale)) redirect('/en/admin/pages');
  setRequestLocale(locale);

  const [user, admin, policies, discovery, home, initialContent, logoUrl] = await Promise.all([
    getCurrentUser(),
    getTranslations('Admin'),
    getTranslations('Policies'),
    getTranslations('Discovery'),
    getTranslations('HomePage'),
    getDefaultPolicyContent(locale, selectedPolicy),
    getStoreLogoUrl()
  ]);
  if (!user) redirect(accountSignInPath(locale, `/${locale}/admin`));
  if (!user.labels.includes(storeAdminLabel)) {
    redirect(`/${locale}/admin`);
  }

  return (
    <AdminPages
      locale={locale as Locale}
      initialPolicy={selectedPolicy}
      initialContent={initialContent}
      logoUrl={logoUrl}
      policyLabels={{
        privacy: policies('privacy.title'),
        terms: policies('terms.title'),
        'shipping-returns': policies('shipping-returns.title'),
        about: discovery('info_about_title'),
        'affiliate-disclosure': discovery('info_affiliate_title'),
        contact: discovery('info_contact_title'),
        newsletter: discovery('info_newsletter_title')
      }}
      localeLabels={{
        en: home('english'),
        fr: home('french'),
        ar: home('arabic')
      }}
      messages={{
        dashboardNavigation: admin('dashboardNavigation'),
        dashboard: admin('dashboard'),
        pages: admin('managePages'),
        settings: admin('settings'),
        signOut: admin('signOut'),
        title: admin('pagesTitle'),
        description: admin('pagesDescription'),
        selectPage: admin('selectPolicyPage'),
        selectLanguage: admin('selectPageLanguage'),
        pageTitle: admin('pageTitle'),
        intro: admin('pageIntroduction'),
        formattedContent: admin('pageFormattedContent'),
        contentHint: admin('pageContentHint'),
        save: admin('savePage'),
        saving: admin('savingPage'),
        loading: admin('loadingPage'),
        saved: admin('pageSaved'),
        error: admin('pageSaveError'),
        editorBold: admin('editorBold'),
        editorItalic: admin('editorItalic'),
        editorHeading: admin('editorHeading'),
        editorSubheading: admin('editorSubheading'),
        editorBulletList: admin('editorBulletList'),
        editorNumberedList: admin('editorNumberedList'),
        editorQuote: admin('editorQuote'),
        editorLinkUrl: admin('editorLinkUrl'),
        editorInsertLink: admin('editorInsertLink'),
        insertImage: admin('insertImage'),
        uploadingImage: admin('uploadingImage'),
        fileError: admin('fileError')
      }}
    />
  );
}
