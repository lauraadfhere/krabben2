import {Account, AppwriteException, ID} from 'node-appwrite';
import {cookies} from 'next/headers';
import {issueVerificationEmail} from '@/lib/auth/verification';
import {
  createAdminClient,
  createPublicClient,
  sameOrigin,
  sessionCookieName,
  sessionCookieOptions
} from '@/lib/appwrite/server';

type Registration = {
  name?: unknown;
  email?: unknown;
  password?: unknown;
  locale?: unknown;
};

export async function POST(request: Request) {
  if (!sameOrigin(request)) {
    return Response.json({error: 'Invalid request origin.'}, {status: 403});
  }

  let input: Registration;
  try {
    input = await request.json() as Registration;
  } catch (error) {
    if (error instanceof SyntaxError) {
      return Response.json({error: 'The request body must be valid JSON.'}, {status: 400});
    }
    throw error;
  }

  const name = typeof input.name === 'string' ? input.name.trim() : '';
  const email = typeof input.email === 'string' ? input.email.trim().toLowerCase() : '';
  const password = typeof input.password === 'string' ? input.password : '';
  const locale = input.locale === 'fr' || input.locale === 'ar' ? input.locale : 'en';

  if (!name || name.length > 128 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
      password.length < 8 || password.length > 256) {
    return Response.json(
      {error: 'Enter your name, a valid email address, and a password of at least 8 characters.'},
      {status: 400}
    );
  }

  const account = new Account(createPublicClient());

  try {
    const user = await account.create(ID.unique(), email, password, name);
    const session = await new Account(createAdminClient()).createEmailPasswordSession(email, password);
    (await cookies()).set(sessionCookieName, session.secret, sessionCookieOptions());
    let verificationSent = false;
    try {
      verificationSent = await issueVerificationEmail(user, locale);
    } catch (error) {
      console.error('Unable to send the sign-up verification email.', error);
    }
    return Response.json({ok: true, verificationSent}, {status: 201});
  } catch (error) {
    if (error instanceof AppwriteException && error.code === 409) {
      return Response.json({error: 'An account with that email already exists.'}, {status: 409});
    }
    if (error instanceof AppwriteException && error.code === 400) {
      return Response.json({error: 'Appwrite could not create this account. Check the email and password.'}, {status: 400});
    }
    throw error;
  }
}
