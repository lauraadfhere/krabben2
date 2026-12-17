import {Account, AppwriteException, Users} from 'node-appwrite';
import {cookies} from 'next/headers';
import {
  createAdminClient,
  createPublicClient,
  sameOrigin,
  sessionCookieName,
  sessionCookieOptions
} from '@/lib/appwrite/server';

type ResetConfirm = {
  userId?: unknown;
  secret?: unknown;
  password?: unknown;
};

export async function POST(request: Request) {
  if (!sameOrigin(request)) {
    return Response.json({error: 'Invalid request origin.'}, {status: 403});
  }

  let input: ResetConfirm;
  try {
    input = await request.json() as ResetConfirm;
  } catch (error) {
    if (error instanceof SyntaxError) {
      return Response.json({error: 'The request body must be valid JSON.'}, {status: 400});
    }
    throw error;
  }

  const userId = typeof input.userId === 'string' ? input.userId.trim() : '';
  const secret = typeof input.secret === 'string' ? input.secret : '';
  const password = typeof input.password === 'string' ? input.password : '';
  if (!/^[a-zA-Z0-9._-]{1,36}$/.test(userId) || !secret || secret.length > 256 ||
      password.length < 8 || password.length > 256) {
    return Response.json({error: 'This reset link is invalid or has expired.'}, {status: 400});
  }

  const account = new Account(createPublicClient());
  const users = new Users(createAdminClient());

  // Consuming the token proves the request came from the emailed link. The
  // throwaway session is removed once the password is updated.
  let proofSessionId = '';
  try {
    const proof = await account.createSession({userId, secret});
    proofSessionId = proof.$id;
  } catch (error) {
    if (error instanceof AppwriteException && (error.code === 401 || error.code === 404)) {
      return Response.json(
        {error: 'This reset link is invalid or has expired. Request a new one.'},
        {status: 401}
      );
    }
    throw error;
  }

  await users.updatePassword(userId, password);
  try {
    await users.deleteSession(userId, proofSessionId);
  } catch {
    // The proof session may already be gone after the password change.
  }

  // Sign the reader straight back in with the new credentials.
  try {
    const user = await users.get(userId);
    const session = await account.createEmailPasswordSession(user.email, password);
    (await cookies()).set(sessionCookieName, session.secret, sessionCookieOptions());
    return Response.json({ok: true});
  } catch {
    return Response.json({ok: true, signedIn: false});
  }
}
