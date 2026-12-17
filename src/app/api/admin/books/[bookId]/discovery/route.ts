import {Query, type Models} from 'node-appwrite';
import {appwriteConfig, createAdminDatabases} from '@/lib/appwrite/server';
import {entityCollectionId, listAllOrEmpty, validateReferences} from '@/lib/catalog/admin';
import {bookDiscoveryFields, bookWorkflowStatuses} from '@/lib/catalog/entities';
import {editorStatuses, hasPermission} from '@/lib/catalog/permissions';
import {assessListing} from '@/lib/catalog/quality';
import {
  apiError,
  handleBackendError,
  readJson,
  requestIdFor,
  requirePermission,
  revalidateCatalog,
  writeAuditLog
} from '@/lib/catalog/server';
import {isDocumentId, validateFields} from '@/lib/catalog/validation';
import {sanitizeRichContent} from '@/lib/rich-content';
import type {BookDocument, BookStatus} from '@/lib/store/types';

type Params = {params: Promise<{bookId: string}>};

/**
 * Updates discovery metadata and moves a product through the editorial
 * workflow (draft → pending review → approved → published, or rejected /
 * archived). Editors may only save drafts and submit for review; reviewers
 * and catalog admins approve, publish, reject and archive.
 */
export async function PATCH(request: Request, {params}: Params) {
  const user = await requirePermission(request, 'catalog:write');
  if (user instanceof Response) return user;
  const {bookId} = await params;
  if (!isDocumentId(bookId)) return apiError(404, 'not_found', 'Product not found.');
  const input = await readJson<Record<string, unknown> & {status?: unknown; markReviewed?: unknown}>(request);
  if (input instanceof Response) return input;

  const {data, errors} = validateFields(bookDiscoveryFields, input, {partial: true});
  for (const field of bookDiscoveryFields) {
    if (field.type === 'html' && typeof data[field.key] === 'string') {
      const clean = sanitizeRichContent(data[field.key], {maxLength: field.max});
      if (clean === null) errors[field.key] = 'tooLong';
      else data[field.key] = clean;
    }
  }
  if (typeof data.sampleFileId === 'string' && data.sampleFileId && !/^[a-zA-Z0-9._-]{1,36}$/.test(data.sampleFileId)) {
    errors.sampleFileId = 'invalid';
  }
  if (Object.keys(errors).length > 0) {
    return apiError(400, 'validation_failed', 'Check the highlighted fields.', {fields: errors});
  }

  let status: BookStatus | undefined;
  if (input.status !== undefined) {
    if (typeof input.status !== 'string' || !(bookWorkflowStatuses as readonly string[]).includes(input.status)) {
      return apiError(400, 'validation_failed', 'Select a valid workflow status.', {fields: {status: 'invalidOption'}});
    }
    status = input.status as BookStatus;
    if (!(editorStatuses as readonly string[]).includes(status) && !hasPermission(user.labels, 'catalog:publish')) {
      return apiError(403, 'forbidden', 'Only reviewers and catalog admins can approve, publish, reject or archive.');
    }
  }

  try {
    const databases = createAdminDatabases();
    const current = await databases.getDocument<BookDocument>(
      appwriteConfig.databaseId, appwriteConfig.booksCollectionId, bookId
    );
    const merged = {...current, ...data} as BookDocument;
    const ageMin = merged.ageMin ?? null;
    const ageMax = merged.ageMax ?? null;
    if (ageMin !== null && ageMax !== null && ageMin > ageMax) {
      return apiError(400, 'validation_failed', 'The minimum age must not exceed the maximum age.', {
        fields: {ageMin: 'invalidNumber'}
      });
    }
    if (Boolean(merged.sampleFileId) !== Boolean(merged.sampleFileType)) {
      return apiError(400, 'validation_failed', 'Upload the sample file again.', {fields: {sampleFileId: 'invalid'}});
    }
    if (merged.sampleFileId && (!merged.samplePermission || merged.samplePermission === 'none')) {
      return apiError(400, 'validation_failed', 'Choose a sample permission before publishing a sample file.', {
        fields: {samplePermission: 'required'}
      });
    }
    const badReference = await validateReferences(databases, bookDiscoveryFields, data);
    if (badReference) {
      return apiError(400, 'validation_failed', 'A selected linked record no longer exists.', {
        fields: {[badReference]: 'invalidReference'}
      });
    }

    const updates: Record<string, unknown> = {...data};
    if (status) {
      updates.status = status;
      if (status === 'published') {
        const [links, editions] = await Promise.all([
          listAllOrEmpty<Models.Document>(databases, entityCollectionId('provider-links'), [
            Query.equal('bookId', [bookId]), Query.equal('linkStatus', ['active']), Query.select(['$id'])
          ], 50),
          listAllOrEmpty<Models.Document>(databases, entityCollectionId('editions'), [
            Query.equal('bookId', [bookId]), Query.select(['$id'])
          ], 50)
        ]);
        const legacyLinks = (merged.retailerLinks ?? []).length;
        const report = assessListing(merged, {
          activeLinkCount: links.length + legacyLinks,
          editionCount: editions.length
        });
        if (report.blocking.length > 0) {
          return apiError(422, 'not_ready', 'This product is missing information required for publication.', {
            blocking: report.blocking
          });
        }
        if (current.status !== 'published') updates.publishedAt = new Date().toISOString();
      }
    }
    if (input.markReviewed === true) updates.lastReviewedAt = new Date().toISOString();
    if (Object.keys(updates).length === 0) return apiError(400, 'empty_update', 'Supply at least one change.');

    const book = await databases.updateDocument<BookDocument>(
      appwriteConfig.databaseId, appwriteConfig.booksCollectionId, bookId, updates
    );
    await writeAuditLog({
      user,
      action: status ? `book.${status}` : 'book.metadata',
      entityType: 'books',
      entityId: bookId,
      before: Object.fromEntries(Object.keys(updates).map((key) => [key, (current as Record<string, unknown>)[key]])),
      after: updates,
      requestId: requestIdFor(request)
    });
    revalidateCatalog();
    return Response.json({book});
  } catch (error) {
    return handleBackendError(error, 'Unable to update product discovery metadata.');
  }
}
