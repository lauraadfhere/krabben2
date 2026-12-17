import {getTranslations, setRequestLocale} from 'next-intl/server';
import {AdminSettings} from '@/components/admin-settings';
import {AdminPageShell} from '@/components/admin/AdminPageShell';
import {AdminAccessDenied} from '@/components/admin/AdminAccessPanels';
import {requireAdminUser} from '@/lib/admin/require-admin';
import {getStoreLogoUrl} from '@/lib/site-branding';
import {routing} from '@/i18n/routing';

export function generateStaticParams() {
  return routing.locales.map((locale) => ({locale}));
}

export default async function AdminSettingsPage({
  params
}: {
  params: Promise<{locale: string}>;
}) {
  const {locale} = await params;
  setRequestLocale(locale);

  const [t, auth, logoUrl] = await Promise.all([
    getTranslations('Admin'),
    requireAdminUser(locale),
    getStoreLogoUrl()
  ]);

  if (!auth.allowed) {
    return (
      <AdminAccessDenied
        locale={locale}
        title={t('accessDeniedTitle')}
        body={t('accessDeniedBody')}
        signOutLabel={t('signOut')}
      />
    );
  }

  return (
    <AdminPageShell
      locale={locale}
      active="settings"
      title={t('settingsTitle')}
      description={t('settingsDescription')}
    >
      <AdminSettings
        embedded
        locale={locale}
        initialLogoUrl={logoUrl}
        messages={{
          dashboardNavigation: t('dashboardNavigation'),
          dashboard: t('dashboard'),
          mediaLibrary: t('mediaLibrary'),
          settings: t('settings'),
          managePages: t('managePages'),
          signOut: t('signOut'),
          settingsTitle: t('settingsTitle'),
          settingsDescription: t('settingsDescription'),
          faviconTitle: t('faviconTitle'),
          faviconHint: t('faviconHint'),
          faviconPreview: t('faviconPreview'),
          faviconUpload: t('faviconUpload'),
          faviconUploading: t('faviconUploading'),
          faviconSave: t('faviconSave'),
          faviconSaving: t('faviconSaving'),
          faviconUseDefault: t('faviconUseDefault'),
          faviconSaved: t('faviconSaved'),
          faviconLoading: t('faviconLoading'),
          faviconError: t('faviconError'),
          brandLogoTitle: t('brandLogoTitle'),
          brandLogoHint: t('brandLogoHint'),
          brandLogoPreview: t('brandLogoPreview'),
          brandLogoUpload: t('brandLogoUpload'),
          brandLogoUploading: t('brandLogoUploading'),
          brandLogoSave: t('brandLogoSave'),
          brandLogoSaving: t('brandLogoSaving'),
          brandLogoUseDefault: t('brandLogoUseDefault'),
          brandLogoSaved: t('brandLogoSaved'),
          brandLogoLoading: t('brandLogoLoading'),
          brandLogoError: t('brandLogoError'),
          fileError: t('fileError'),
          exportTitle: t('exportTitle'),
          exportHint: t('exportHint'),
          exportButton: t('exportButton'),
          exportWorking: t('exportWorking'),
          exportDone: t('exportDone'),
          exportError: t('exportError'),
          socialLinks: t('socialLinks'),
          socialLinksHint: t('socialLinksHint'),
          youtubeUrl: t('youtubeUrl'),
          linkedinUrl: t('linkedinUrl'),
          saveSocialLinks: t('saveSocialLinks'),
          loadingSocialLinks: t('loadingSocialLinks'),
          savingSocialLinks: t('savingSocialLinks'),
          socialLinksSaved: t('socialLinksSaved'),
          socialLinksError: t('socialLinksError'),
          pagesDescription: t('pagesDescription'),
          openPagesEditor: t('openPagesEditor'),
          mediaLibraryHint: t('galleryImagesHint'),
          openMediaLibrary: t('mediaLibrary')
        }}
      />
    </AdminPageShell>
  );
}