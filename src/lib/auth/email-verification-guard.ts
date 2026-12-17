import type {Models} from 'node-appwrite';

export const EMAIL_NOT_VERIFIED = 'email_not_verified';

/** Blocks sensitive account actions until the reader confirms their email in Appwrite. */
export function requireEmailVerified(user: Models.User<Models.Preferences>): Response | null {
  if (user.emailVerification) return null;
  return Response.json(
    {
      error: EMAIL_NOT_VERIFIED,
      message: 'Confirm your email address before continuing.'
    },
    {status: 403}
  );
}