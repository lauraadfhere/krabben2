import {Account, AppwriteException} from 'node-appwrite';
import {cookies} from 'next/headers';
import {
  createAdminClient,
  createPublicClient,
  sameOrigin,
  sessionCookieName,
  sessionCookieOptions
} from '@/lib/appwrite/server';

export async function POST(request: Request) {
  if (!sameOrigin(request)) {
    return Response.json({error: 'Invalid request origin.'}, {status: 403});
  }

  let input: {email?: unknown; password?: unknown};
  try {
    input = await request.json();
  } catch (error) {
    if (error instanceof SyntaxError) {
      return Response.json({error: 'The request body must be valid JSON.'}, {status: 400});
    }
    throw error;
  }

  const email = typeof input.email === 'string' ? input.email.trim().toLowerCase() : '';
  const password = typeof input.password === 'string' ? input.password : '';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || password.length < 8 || password.length > 256) {
    return Response.json({error: 'Enter a valid email address and password.'}, {status: 400});
  }

  const account = new Account(createAdminClient());
  try {
    const session = await account.createEmailPasswordSession(email, password);
    (await cookies()).set(sessionCookieName, session.secret, sessionCookieOptions());
    const reader = await new Account(createPublicClient().setSession(session.secret)).get();
    return Response.json({ok: true, emailVerified: reader.emailVerification});
  } catch (error) {
    if (error instanceof AppwriteException && error.code === 401) {
      return Response.json({error: 'Email or password is incorrect.'}, {status: 401});
    }
    if (error instanceof AppwriteException && error.code === 400) {
      return Response.json({error: 'Enter a valid email address and password.'}, {status: 400});
    }
    throw error;
  }
}
