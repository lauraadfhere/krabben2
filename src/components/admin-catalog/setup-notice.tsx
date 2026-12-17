import {getTranslations} from 'next-intl/server';
import {AppwriteException} from 'node-appwrite';
import {AppwriteConfigurationError} from '@/lib/appwrite/server';

/** Shown when the backend is unconfigured or the schema has not been created yet. */
export async function AdminSetupNotice({error}: {error: unknown}) {
  if (!(error instanceof AppwriteConfigurationError || error instanceof AppwriteException)) throw error;
  const t = await getTranslations('Admin');
  return (
    <section className="portal-panel">
      <h2>{t('setupTitle')}</h2>
      <p className="shelf-message">{t('setupBody')}</p>
      <code className="setup-command">npm run appwrite:setup</code>
    </section>
  );
}
