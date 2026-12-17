import {Account, AppwriteException} from 'node-appwrite';
import {cookies} from 'next/headers';
import {
  createPublicClient,
  sameOrigin,
  sessionCookieName
} from '@/lib/appwrite/server';

export async function POST(request: Request) {
  if (!sameOrigin(request)) {
    return Response.json({error: 'Invalid request origin.'}, {status: 403});
  }

  const cookieStore = await cookies();
  const sessionSecret = cookieStore.get(sessionCookieName)?.value;

  if (sessionSecret) {
    const account = new Account(createPublicClient().setSession(sessionSecret));
    try {
      await account.deleteSession('current');
    } catch (error) {
      if (!(error instanceof AppwriteException && error.code === 401)) {
        throw error;
      }
    }
  }

  cookieStore.delete(sessionCookieName);
  return Response.json({ok: true});
}
