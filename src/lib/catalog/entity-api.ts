import 'server-only';

import {ID, Query, type Databases, type Models} from 'node-appwrite';
import {appwriteConfig, createAdminDatabases} from '@/lib/appwrite/server';
import {
  entityCollectionId,
  listAllOrEmpty,
  syncBookEditionFacets,
  validateEntityRules,
  validateReferences
} from '@/lib/catalog/admin';
import {catalogEntities, isEntityKey, type EntityDef, type EntityKey} from '@/lib/catalog/entities';
import type {Permission} from '@/lib/catalog/permissions';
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

type Doc = Models.Document & Record<string, unknown>;

export function resolveEntity(key: string): EntityDef | null {
  return isEntityKey(key) ? catalogEntities[key] : null;
}

function writePermission(key: EntityKey): Permission {
  if (key === 'providers') return 'providers:manage';
  if (key === 'contact-messages' || key === 'newsletter-subscribers' || key === 'product-questions') return 'inbox:manage';
  return 'catalog:write';
}

export function readPermission(key: EntityKey): Permission {
  return key === 'contact-messages' || key === 'newsletter-subscribers' ? 'inbox:manage' : 'catalog:read';
}

/** Removes secret fields (e.g. unsubscribe tokens) before sending documents to the admin UI. */
export function toAdminDocument(entity: EntityDef, document: Doc): Record<string, unknown> {
  const copy: Record<string, unknown> = {...document};
  for (const field of entity.fields) if (field.secret) delete copy[field.key];
  delete copy.$permissions;
  return copy;
}

async function cleanInput(
  databases: Databases,
  entity: EntityDef,
  input: Record<string, unknown>,
  current: Doc | null
): Promise<{data: Record<string, unknown>} | Response> {
  const {data, errors} = validateFields(entity.fields, input, {partial: current !== null});
  for (const field of entity.fields) {
    if (field.type === 'html' && typeof data[field.key] === 'string') {
      const clean = sanitizeRichContent(data[field.key], {maxLength: field.max ?? 20000});
      if (clean === null) errors[field.key] = 'tooLong';
      else data[field.key] = clean;
    }
  }
  if (Object.keys(errors).length > 0) {
    return apiError(400, 'validation_failed', 'Check the highlighted fields.', {fields: errors});
  }
  const badReference = await validateReferences(databases, entity.fields, data);
  if (badReference) {
    return apiError(400, 'validation_failed', 'A selected linked record no longer exists.', {
      fields: {[badReference]: 'invalidReference'}
    });
  }
  const ruleError = await validateEntityRules(databases, entity.key, data, current);
  if (ruleError) return apiError(400, 'rule_failed', ruleError);
  return {data};
}

async function afterMutation(databases: Databases, entity: EntityDef, bookId?: unknown) {
  if (entity.key === 'editions' && typeof bookId === 'string' && bookId) {
    await syncBookEditionFacets(databases, bookId);
  }
  revalidateCatalog();
}

export async function listEntity(request: Request, key: string) {
  const entity = resolveEntity(key);
  if (!entity) return apiError(404, 'unknown_entity', 'Unknown catalog entity.');
  const user = await requirePermission(request, readPermission(entity.key));
  if (user instanceof Response) return user;

  const url = new URL(request.url);
  const queries: string[] = [];
  const bookId = url.searchParams.get('bookId');
  if (entity.parentField && bookId) {
    if (!isDocumentId(bookId)) return apiError(400, 'invalid_parent', 'Invalid product identifier.');
    queries.push(Query.equal(entity.parentField, [bookId]));
  }
  queries.push(entity.orderField ? Query.orderAsc(entity.orderField) : Query.orderDesc('$createdAt'));
  try {
    const documents = await listAllOrEmpty<Doc>(createAdminDatabases(), entityCollectionId(entity.key), queries, 1000);
    return Response.json({documents: documents.map((document) => toAdminDocument(entity, document))});
  } catch (error) {
    return handleBackendError(error, `Unable to list ${entity.key}.`);
  }
}

export async function createEntity(request: Request, key: string) {
  const entity = resolveEntity(key);
  if (!entity || !entity.creatable) return apiError(404, 'unknown_entity', 'This record type cannot be created here.');
  const user = await requirePermission(request, writePermission(entity.key));
  if (user instanceof Response) return user;
  const input = await readJson<Record<string, unknown>>(request);
  if (input instanceof Response) return input;

  try {
    const databases = createAdminDatabases();
    const cleaned = await cleanInput(databases, entity, input, null);
    if (cleaned instanceof Response) return cleaned;
    const created = await databases.createDocument<Doc>(
      appwriteConfig.databaseId, entityCollectionId(entity.key), ID.unique(), cleaned.data
    );
    await writeAuditLog({
      user, action: 'create', entityType: entity.key, entityId: created.$id,
      after: cleaned.data, requestId: requestIdFor(request)
    });
    await afterMutation(databases, entity, created.bookId);
    return Response.json({document: toAdminDocument(entity, created)}, {status: 201});
  } catch (error) {
    return handleBackendError(error, `Unable to create ${entity.key}.`);
  }
}

export async function updateEntity(request: Request, key: string, id: string) {
  const entity = resolveEntity(key);
  if (!entity || !isDocumentId(id)) return apiError(404, 'unknown_entity', 'Record not found.');
  const user = await requirePermission(request, writePermission(entity.key));
  if (user instanceof Response) return user;
  const input = await readJson<Record<string, unknown>>(request);
  if (input instanceof Response) return input;
  if (entity.parentField) delete input[entity.parentField];

  try {
    const databases = createAdminDatabases();
    const collectionId = entityCollectionId(entity.key);
    const current = await databases.getDocument<Doc>(appwriteConfig.databaseId, collectionId, id);
    const cleaned = await cleanInput(databases, entity, input, current);
    if (cleaned instanceof Response) return cleaned;
    if (Object.keys(cleaned.data).length === 0) return apiError(400, 'empty_update', 'Supply at least one change.');
    const updated = await databases.updateDocument<Doc>(appwriteConfig.databaseId, collectionId, id, cleaned.data);
    const before = Object.fromEntries(Object.keys(cleaned.data).map((field) => [field, current[field]]));
    await writeAuditLog({
      user, action: 'update', entityType: entity.key, entityId: id,
      before, after: cleaned.data, requestId: requestIdFor(request)
    });
    await afterMutation(databases, entity, current.bookId);
    return Response.json({document: toAdminDocument(entity, updated)});
  } catch (error) {
    return handleBackendError(error, `Unable to update ${entity.key}.`);
  }
}

// Records that would be orphaned when a referenced record is deleted.
const dependentsByEntity: Partial<Record<EntityKey, Array<[EntityKey | 'books', string]>>> = {
  providers: [['provider-links', 'providerId']],
  categories: [['categories', 'parentId'], ['books', 'categoryIds']],
  publishers: [['books', 'publisherId']],
  authors: [['books', 'authorIds']]
};

export async function deleteEntity(request: Request, key: string, id: string) {
  const entity = resolveEntity(key);
  if (!entity || !entity.deletable || !isDocumentId(id)) return apiError(404, 'unknown_entity', 'Record not found.');
  const user = await requirePermission(request, entity.key === 'providers' ? 'providers:manage' : 'catalog:delete');
  if (user instanceof Response) return user;

  try {
    const databases = createAdminDatabases();
    const collectionId = entityCollectionId(entity.key);
    const current = await databases.getDocument<Doc>(appwriteConfig.databaseId, collectionId, id);

    for (const [dependent, field] of dependentsByEntity[entity.key] ?? []) {
      const collection = dependent === 'books' ? appwriteConfig.booksCollectionId : entityCollectionId(dependent);
      const query = field.endsWith('Ids') ? Query.contains(field, [id]) : Query.equal(field, [id]);
      const found = await listAllOrEmpty<Doc>(databases, collection, [query, Query.select(['$id'])], 1);
      if (found.length > 0) {
        return apiError(409, 'in_use', 'This record is still in use. Reassign or remove the linked records first.');
      }
    }
    if (entity.key === 'editions') {
      const links = await listAllOrEmpty<Doc>(
        databases, entityCollectionId('provider-links'), [Query.equal('editionId', [id]), Query.select(['$id'])], 200
      );
      for (const link of links) {
        await databases.deleteDocument(appwriteConfig.databaseId, entityCollectionId('provider-links'), link.$id);
      }
    }

    await databases.deleteDocument(appwriteConfig.databaseId, collectionId, id);
    await writeAuditLog({
      user, action: 'delete', entityType: entity.key, entityId: id,
      before: toAdminDocument(entity, current), requestId: requestIdFor(request)
    });
    await afterMutation(databases, entity, current.bookId);
    return Response.json({ok: true});
  } catch (error) {
    return handleBackendError(error, `Unable to delete ${entity.key}.`);
  }
}
