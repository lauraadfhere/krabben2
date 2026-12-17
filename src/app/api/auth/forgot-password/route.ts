import {after} from 'next/server';
import {Query, Users} from 'node-appwrite';
import {sendPasswordResetEmail} from '@/lib/email/oqumail';
import {createAdminClient, sameOrigin} from '@/lib/appwrite/server';

type ResetRequest = {
  email?: unknown;
  locale?: unknown;
};

// Always answers {ok:true} — the response must not reveal whether the
// address has an account.
export async function POST(request: Request) {
  if (!sameOrigin(request)) {
    return Response.json({error: 'Invalid request origin.'}, {status: 403});
  }

  let input: ResetRequest;
  try {
    input = await request.json() as ResetRequest;
  } catch (error) {
    if (error instanceof SyntaxError) {
      return Response.json({error: 'The request body must be valid JSON.'}, {status: 400});
    }
    throw error;
  }

  const email = typeof input.email === 'string' ? input.email.trim().toLowerCase() : '';
  const locale = input.locale === 'fr' || input.locale === 'ar' ? input.locale : 'en';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return Response.json({error: 'Enter a valid email address.'}, {status: 400});
  }

  const users = new Users(createAdminClient());
  const list = await users.list([Query.equal('email', [email]), Query.limit(1)]);
  const user = list.users[0];
  if (!user) {
    return Response.json({ok: true});
  }

  const token = await users.createToken(user.$id, 64, 3600);
  after(() => sendPasswordResetEmail({
    email,
    name: user.name || 'reader',
    locale,
    userId: user.$id,
    secret: token.secret
  }));
  return Response.json({ok: true});
}
