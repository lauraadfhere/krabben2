import {after} from 'next/server';
import {Account, AppwriteException, Users} from 'node-appwrite';
import {createAdminClient, createPublicClient, sameOrigin} from '@/lib/appwrite/server';
import {sendStaffNotification, sendWelcomeEmail} from '@/lib/email/oqumail';

const locales = new Set(['en', 'fr', 'ar']);

export async function POST(request: Request) {
  if (!sameOrigin(request)) {
    return Response.json({error: 'Invalid request origin.'}, {status: 403});
  }

  let input: {userId?: unknown; secret?: unknown; locale?: unknown};
  try {
    input = await request.json();
  } catch (error) {
    if (error instanceof SyntaxError) {
      return Response.json({error: 'The request body must be valid JSON.'}, {status: 400});
    }
    throw error;
  }

  const userId = typeof input.userId === 'string' ? input.userId.trim() : '';
  const secret = typeof input.secret === 'string' ? input.secret : '';
  const locale = typeof input.locale === 'string' && locales.has(input.locale) ? input.locale : 'en';
  if (!/^[a-zA-Z0-9._-]{1,36}$/.test(userId) || !secret || secret.length > 256) {
    return Response.json({error: 'invalid'}, {status: 400});
  }

  const users = new Users(createAdminClient());
  const user = await users.get(userId).catch(() => null);
  if (!user) return Response.json({error: 'invalid'}, {status: 400});
  if (user.emailVerification) return Response.json({ok: true, alreadyVerified: true});

  // Consuming the one-time token proves the reader opened the emailed link.
  // The throwaway session it creates is removed straight away.
  let proofSessionId = '';
  try {
    const proof = await new Account(createPublicClient()).createSession({userId, secret});
    proofSessionId = proof.$id;
  } catch (error) {
    if (error instanceof AppwriteException && (error.code === 401 || error.code === 404)) {
      return Response.json({error: 'expired'}, {status: 401});
    }
    throw error;
  }

  await users.updateEmailVerification(userId, true);
  await users.deleteSession(userId, proofSessionId).catch(() => undefined);

  after(async () => {
    await Promise.allSettled([
      sendWelcomeEmail({email: user.email, name: user.name, locale}),
      sendStaffNotification({
        subject: 'New confirmed customer',
        lines: [`${user.name || 'A new customer'} (${user.email}) confirmed their email address.`, `Language: ${locale}`]
      })
    ]);
  });
  return Response.json({ok: true});
}
