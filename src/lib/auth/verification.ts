import {Users, type Models} from 'node-appwrite';
import {sendVerificationEmail} from '@/lib/email/oqumail';
import {createAdminClient} from '@/lib/appwrite/server';

export const VERIFICATION_RESEND_SECONDS = 60;
const TOKEN_LIFETIME_SECONDS = 3600;

type VerificationUser = Pick<Models.User<Models.Preferences>, '$id' | 'email' | 'name' | 'prefs'>;

/** Seconds the reader still has to wait before another link can be sent. */
export function verificationCooldown(user: VerificationUser, now = Date.now()): number {
  const sentAt = Number((user.prefs as Record<string, unknown>).verificationSentAt ?? 0);
  if (!Number.isFinite(sentAt) || sentAt <= 0) return 0;
  return Math.max(0, Math.ceil((sentAt + VERIFICATION_RESEND_SECONDS * 1000 - now) / 1000));
}

/**
 * Creates a one-time token and emails it as a confirmation link. The send time
 * is kept in prefs (merged, since updatePrefs replaces the whole object) so
 * resends can be throttled across Worker isolates.
 */
export async function issueVerificationEmail(user: VerificationUser, locale: string): Promise<boolean> {
  const users = new Users(createAdminClient());
  const token = await users.createToken(user.$id, 64, TOKEN_LIFETIME_SECONDS);
  await users.updatePrefs(user.$id, {...user.prefs, verificationSentAt: Date.now()});
  return sendVerificationEmail({
    email: user.email,
    name: user.name || 'reader',
    locale,
    userId: user.$id,
    secret: token.secret
  });
}
