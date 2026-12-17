import 'server-only';

import {cookies} from 'next/headers';
import {Account, AppwriteException, Client, Databases, Models, Storage} from 'node-appwrite';

const endpoint = process.env.APPWRITE_ENDPOINT;
const projectId = process.env.APPWRITE_PROJECT_ID;
const apiKey = process.env.APPWRITE_API_KEY;

export class AppwriteConfigurationError extends Error {}

export const appwriteConfig = {
  get endpoint(): string {
    if (!endpoint) throw new AppwriteConfigurationError('APPWRITE_ENDPOINT is not configured.');
    return endpoint;
  },
  get projectId(): string {
    if (!projectId) throw new AppwriteConfigurationError('APPWRITE_PROJECT_ID is not configured.');
    return projectId;
  },
  get databaseId(): string {
    return process.env.APPWRITE_DATABASE_ID ?? 'krabben-store';
  },
  get booksCollectionId(): string {
    return process.env.APPWRITE_BOOKS_COLLECTION_ID ?? 'books';
  },
  get bookReviewsCollectionId(): string {
    return process.env.APPWRITE_BOOK_REVIEWS_COLLECTION_ID ?? 'book-reviews';
  },
  get bookGroupsCollectionId(): string {
    return process.env.APPWRITE_BOOK_GROUPS_COLLECTION_ID ?? 'book-groups';
  },
  get ordersCollectionId(): string {
    return process.env.APPWRITE_ORDERS_COLLECTION_ID ?? 'orders';
  },
  get orderItemsCollectionId(): string {
    return process.env.APPWRITE_ORDER_ITEMS_COLLECTION_ID ?? 'order-items';
  },
  get siteSettingsCollectionId(): string {
    return process.env.APPWRITE_SITE_SETTINGS_COLLECTION_ID ?? 'site-settings';
  },
  get sitePagesCollectionId(): string {
    return process.env.APPWRITE_SITE_PAGES_COLLECTION_ID ?? 'site-pages';
  },
  get bookCoversBucketId(): string {
    return process.env.APPWRITE_BOOK_COVERS_BUCKET_ID ?? 'book-covers';
  },
  get ebookFilesBucketId(): string {
    return process.env.APPWRITE_EBOOK_FILES_BUCKET_ID ?? 'ebook-files';
  },
  get analyticsEventsCollectionId(): string {
    return process.env.APPWRITE_ANALYTICS_EVENTS_COLLECTION_ID ?? 'analytics-events';
  },
  get auditLogsCollectionId(): string {
    return process.env.APPWRITE_AUDIT_LOGS_COLLECTION_ID ?? 'audit-logs';
  }
};

// Catalog collections share their IDs with src/lib/catalog/entities.ts; each
// can be overridden with APPWRITE_<COLLECTION_ID>_COLLECTION_ID.
export function catalogCollectionId(defaultId: string): string {
  if (defaultId === 'books') return appwriteConfig.booksCollectionId;
  const envKey = `APPWRITE_${defaultId.toUpperCase().replaceAll('-', '_')}_COLLECTION_ID`;
  return process.env[envKey] ?? defaultId;
}

export const storeAdminLabel = 'storeadmin';
export const sessionCookieName = projectId
  ? `a_session_${projectId}`
  : 'a_session';

export function createPublicClient(): Client {
  return new Client()
    .setEndpoint(appwriteConfig.endpoint)
    .setProject(appwriteConfig.projectId);
}

export async function createSessionAccount(): Promise<Account | null> {
  const sessionSecret = (await cookies()).get(sessionCookieName)?.value;
  if (!sessionSecret) return null;

  const client = createPublicClient().setSession(sessionSecret);
  return new Account(client);
}

export async function getCurrentUser(): Promise<Models.User<Models.Preferences> | null> {
  const account = await createSessionAccount();
  if (!account) return null;

  try {
    return await account.get();
  } catch (error) {
    if (error instanceof AppwriteException && error.code === 401) {
      return null;
    }
    throw error;
  }
}

export function createAdminClient(): Client {
  if (!apiKey) throw new AppwriteConfigurationError('APPWRITE_API_KEY is not configured.');
  return createPublicClient().setKey(apiKey);
}

export function createAdminDatabases(): Databases {
  return new Databases(createAdminClient());
}

export function createAdminStorage(): Storage {
  return new Storage(createAdminClient());
}

export async function requireUser(
  request: Request,
  requireAdmin = false
): Promise<Models.User<Models.Preferences> | Response> {
  if (requireAdmin && request.method !== 'GET' && request.method !== 'HEAD' && !sameOrigin(request)) {
    return Response.json({error: 'The request origin could not be verified.'}, {status: 403});
  }
  const sessionSecret = (await cookies()).get(sessionCookieName)?.value;
  if (!sessionSecret) {
    return Response.json({error: 'Sign in to continue.'}, {status: 401});
  }

  try {
    const account = new Account(createPublicClient().setSession(sessionSecret));
    const user = await account.get();
    if (requireAdmin && !user.labels.includes(storeAdminLabel)) {
      return Response.json({error: 'Administrator access is required.'}, {status: 403});
    }
    return user;
  } catch (error) {
    if (error instanceof AppwriteException && error.code === 401) {
      return Response.json({error: 'Your session has expired. Please sign in again.'}, {status: 401});
    }
    throw error;
  }
}

export function isUserResponse(
  user: Models.User<Models.Preferences> | Response
): user is Response {
  return user instanceof Response;
}

export function sameOrigin(request: Request): boolean {
  const origin = request.headers.get('origin');
  if (!origin) return false;
  return new URL(origin).origin === new URL(request.url).origin;
}

export function sessionCookieOptions() {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax' as const,
    path: '/',
    maxAge: 60 * 60 * 24 * 365
  };
}
