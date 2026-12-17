import {getCurrentUser, sameOrigin} from '@/lib/appwrite/server';
import {issueVerificationEmail, verificationCooldown} from '@/lib/auth/verification';

export async function POST(request: Request) {
  if (!sameOrigin(request)) {
    return Response.json({error: 'Invalid request origin.'}, {status: 403});
  }

  const user = await getCurrentUser();
  if (!user) return Response.json({error: 'Sign in to continue.'}, {status: 401});
  if (user.emailVerification) return Response.json({ok: true, alreadyVerified: true});

  const wait = verificationCooldown(user);
  if (wait > 0) {
    return Response.json(
      {error: 'cooldown', retryAfter: wait},
      {status: 429, headers: {'Retry-After': String(wait)}}
    );
  }

  const body = await request.json().catch(() => ({})) as {locale?: unknown};
  const locale = body.locale === 'fr' || body.locale === 'ar' ? body.locale : 'en';
  const sent = await issueVerificationEmail(user, locale);
  if (!sent) return Response.json({error: 'unavailable'}, {status: 503});
  return Response.json({ok: true});
}
