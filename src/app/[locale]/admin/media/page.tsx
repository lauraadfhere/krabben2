import {getTranslations, setRequestLocale} from 'next-intl/server';
import {MediaLibrary} from '@/components/media-library';
import {AdminPageShell} from '@/components/admin/AdminPageShell';
import {AdminAccessDenied} from '@/components/admin/AdminAccessPanels';
import {requireAdminUser} from '@/lib/admin/require-admin';
import {routing} from '@/i18n/routing';

export function generateStaticParams() {
  return routing.locales.map((locale) => ({locale}));
}

export default async function AdminMediaPage({
  params
}: {
  params: Promise<{locale: string}>;
}) {
  const {locale} = await params;
  setRequestLocale(locale);

  const [t, mediaT, auth] = await Promise.all([
    getTranslations('Admin'),
    getTranslations('Media'),
    requireAdminUser(locale)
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
      active="media"
      title={mediaT('title')}
      description={mediaT('description')}
    >
      <MediaLibrary labels={{
        upload: mediaT('upload'),
        uploading: mediaT('uploading'),
        remove: mediaT('remove'),
        removing: mediaT('removing'),
        empty: mediaT('empty'),
        loading: mediaT('loading'),
        loadMore: mediaT('loadMore'),
        error: mediaT('error'),
        uploaded: mediaT('uploaded'),
        fileSize: mediaT('fileSize'),
        fileLabel: mediaT('library')
      }} />
    </AdminPageShell>
  );
}