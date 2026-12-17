import {after} from 'next/server';
import {ID} from 'node-appwrite';
import {routing} from '@/i18n/routing';
import {appwriteConfig, createAdminDatabases, sameOrigin} from '@/lib/appwrite/server';
import {entityCollectionId} from '@/lib/catalog/admin';
import {catalogEntities} from '@/lib/catalog/entities';
import {apiError, clientKey, handleBackendError, rateLimit, readJson} from '@/lib/catalog/server';
import {validateFields} from '@/lib/catalog/validation';
import {sendStaffNotification} from '@/lib/email/oqumail';

/**
 * Public contact channel for general questions, listing corrections,
 * copyright/takedown notices, publisher profile claims and privacy requests.
 * Messages land in the admin inbox with status `new`.
 */
export async function POST(request: Request) {
  if (!sameOrigin(request)) return apiError(403, 'cross_origin', 'Cross-origin requests are not allowed.');
  if (!rateLimit(`contact:${clientKey(request)}`, 5, 10 * 60_000)) {
    return apiError(429, 'rate_limited', 'Too many messages. Please try again later.');
  }
  const input = await readJson<Record<string, unknown>>(request);
  if (input instanceof Response) return input;
  if (typeof input.website === 'string' && input.website) return Response.json({ok: true}, {status: 201});

  const locale = typeof input.locale === 'string' && (routing.locales as readonly string[]).includes(input.locale)
    ? input.locale
    : routing.defaultLocale;
  const {data, errors} = validateFields(
    catalogEntities['contact-messages'].fields.filter((field) => field.key !== 'status' && field.key !== 'adminNotes'),
    {...input, locale},
    {includeReadonly: true}
  );
  if (Object.keys(errors).length > 0) {
    return apiError(400, 'validation_failed', 'Check the highlighted fields.', {fields: errors});
  }

  try {
    await createAdminDatabases().createDocument(
      appwriteConfig.databaseId,
      entityCollectionId('contact-messages'),
      ID.unique(),
      {...data, status: 'new', adminNotes: ''}
    );
    after(() => sendStaffNotification({
      subject: `New ${String(data.topic)} message`,
      lines: [`Topic: ${String(data.topic)}`, `From: ${String(data.name)} <${String(data.email)}>`, String(data.message).slice(0, 1000)]
    }));
    return Response.json({ok: true}, {status: 201});
  } catch (error) {
    return handleBackendError(error, 'Unable to save a contact message.');
  }
}
