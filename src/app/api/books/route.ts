import {AppwriteException} from 'node-appwrite';
import {AppwriteConfigurationError} from '@/lib/appwrite/server';
import {getPublishedCatalogBooks} from '@/lib/catalog/public-book';

export async function GET() {
  try {
    return Response.json({books: await getPublishedCatalogBooks()});
  } catch (error) {
    if (error instanceof AppwriteConfigurationError) {
      return Response.json(
        {error: 'The store is not configured. Add the Appwrite server API key to .env.local.'},
        {status: 503}
      );
    }
    if (error instanceof AppwriteException && error.code === 401) {
      return Response.json(
        {error: 'The store database is not configured. Check the Appwrite API key scopes.'},
        {status: 503}
      );
    }
    console.error('Unable to load the public book catalog.', {
      errorName: error instanceof Error ? error.name : 'UnknownError',
      errorMessage: error instanceof Error ? error.message : String(error),
      errorCode: error instanceof AppwriteException ? error.code : undefined,
    });
    throw error;
  }
}
