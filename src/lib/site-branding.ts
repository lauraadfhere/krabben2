import 'server-only';

import {cacheLife, cacheTag} from 'next/cache';
import {AppwriteException} from 'node-appwrite';
import {
  appwriteConfig,
  AppwriteConfigurationError,
  createAdminDatabases
} from '@/lib/appwrite/server';
import {normalizeFaviconUrl} from '@/lib/favicon';

export const SITE_BRANDING_TAG = 'site-branding';

/** Cached so every page can render the logo without a database round trip; admin settings invalidate it. */
export async function getStoreLogoUrl(): Promise<string> {
  'use cache';
  cacheTag(SITE_BRANDING_TAG);
  cacheLife('hours');
  try {
    const settings = await createAdminDatabases().getDocument(
      appwriteConfig.databaseId,
      appwriteConfig.siteSettingsCollectionId,
      'social-links'
    );
    return normalizeFaviconUrl(settings.logoUrl) ?? '/krabben-books-horizontal.png';
  } catch (error) {
    if (error instanceof AppwriteException && error.code === 404) {
      return '/krabben-books-horizontal.png';
    }
    if (error instanceof AppwriteConfigurationError) {
      return '/krabben-books-horizontal.png';
    }
    throw error;
  }
}
