import {AppwriteException, type Models} from 'node-appwrite';
import {
  appwriteConfig,
  createAdminDatabases,
  isUserResponse,
  requireUser,
  sameOrigin
} from '@/lib/appwrite/server';
import {
  getDefaultPolicyContent,
  isValidPolicySlug,
  type PolicyContent,
  type PolicySlug
} from '@/lib/policy-content';
import {sanitizeRichContent} from '@/lib/rich-content';

const locales = ['en', 'fr', 'ar'] as const;
type PolicyPageDocument = Models.Document & PolicyContent & {
  policy: PolicySlug;
  locale: typeof locales[number];
  updatedBy: string;
};
type PageInput = {
  policy?: unknown;
  locale?: unknown;
  title?: unknown;
  intro?: unknown;
  contentHtml?: unknown;
};

function isValidLocale(value: string): value is typeof locales[number] {
  return locales.includes(value as typeof locales[number]);
}

function isPageInput(value: unknown): value is PageInput {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

function getSelection(request: Request) {
  const url = new URL(request.url);
  const policy = url.searchParams.get('policy') ?? '';
  const locale = url.searchParams.get('locale') ?? '';
  return isValidPolicySlug(policy) && isValidLocale(locale) ? {policy, locale} : null;
}

export async function GET(request: Request) {
  const user = await requireUser(request, true);
  if (isUserResponse(user)) return user;

  const selection = getSelection(request);
  if (!selection) {
    return Response.json({error: 'Select a supported page and language.'}, {status: 400});
  }
  const fallback = await getDefaultPolicyContent(selection.locale, selection.policy);

  try {
    const page = await createAdminDatabases().getDocument<PolicyPageDocument>(
      appwriteConfig.databaseId,
      appwriteConfig.sitePagesCollectionId,
      `policy-${selection.locale}-${selection.policy}`
    );
    const contentHtml = sanitizeRichContent(page.contentHtml);
    if (contentHtml === null) {
      return Response.json({error: 'The saved page content is invalid. Save the page again to repair it.'}, {status: 503});
    }
    return Response.json({page: {title: page.title, intro: page.intro, contentHtml}});
  } catch (error) {
    if (error instanceof AppwriteException && error.code === 404) {
      try {
        await createAdminDatabases().getCollection(
          appwriteConfig.databaseId,
          appwriteConfig.sitePagesCollectionId
        );
        return Response.json({page: fallback});
      } catch (collectionError) {
        if (collectionError instanceof AppwriteException && collectionError.code === 404) {
          return Response.json(
            {error: 'The site pages collection is not ready. Run npm run appwrite:setup.'},
            {status: 503}
          );
        }
        throw collectionError;
      }
    }
    if (error instanceof AppwriteException && error.code === 401) {
      return Response.json({error: 'The Appwrite API key needs permission to read site pages.'}, {status: 503});
    }
    throw error;
  }
}

export async function PATCH(request: Request) {
  if (!sameOrigin(request)) {
    return Response.json({error: 'This request is not allowed.'}, {status: 403});
  }
  const user = await requireUser(request, true);
  if (isUserResponse(user)) return user;

  let input: unknown;
  try {
    input = await request.json() as unknown;
  } catch (error) {
    if (error instanceof SyntaxError) {
      return Response.json({error: 'The request body must be valid JSON.'}, {status: 400});
    }
    throw error;
  }

  if (!isPageInput(input)) {
    return Response.json({error: 'The request body must be a page object.'}, {status: 400});
  }
  if (
    typeof input.policy !== 'string' ||
    !isValidPolicySlug(input.policy) ||
    typeof input.locale !== 'string' ||
    !isValidLocale(input.locale)
  ) {
    return Response.json({error: 'Select a supported page and language.'}, {status: 400});
  }

  const title = typeof input.title === 'string' ? input.title.trim() : '';
  const intro = typeof input.intro === 'string' ? input.intro.trim() : '';
  const contentHtml = sanitizeRichContent(input.contentHtml);
  if (
    !title || title.length > 256 ||
    intro.length > 4000 ||
    contentHtml === null
  ) {
    return Response.json(
      {error: 'Add a page title, keep the introduction under 4,000 characters, and keep formatted content under 16,384 characters.'},
      {status: 400}
    );
  }

  const database = createAdminDatabases();
  const collectionId = appwriteConfig.sitePagesCollectionId;
  const documentId = `policy-${input.locale}-${input.policy}`;
  const page = {policy: input.policy, locale: input.locale, title, intro, contentHtml, updatedBy: user.$id};
  try {
    const updated = await database.updateDocument<PolicyPageDocument>(
      appwriteConfig.databaseId,
      collectionId,
      documentId,
      page
    );
    return Response.json({page: {title: updated.title, intro: updated.intro, contentHtml: updated.contentHtml}});
  } catch (error) {
    if (error instanceof AppwriteException && error.code === 404) {
      try {
        const created = await database.createDocument<PolicyPageDocument>(
          appwriteConfig.databaseId,
          collectionId,
          documentId,
          page
        );
        return Response.json({page: {title: created.title, intro: created.intro, contentHtml: created.contentHtml}});
      } catch (createError) {
        if (createError instanceof AppwriteException && createError.code === 409) {
          const updated = await database.updateDocument<PolicyPageDocument>(
            appwriteConfig.databaseId,
            collectionId,
            documentId,
            page
          );
          return Response.json({page: {title: updated.title, intro: updated.intro, contentHtml: updated.contentHtml}});
        }
        if (createError instanceof AppwriteException && (createError.code === 400 || createError.code === 404)) {
          return Response.json(
            {error: 'The site pages collection is not ready. Run npm run appwrite:setup.'},
            {status: 503}
          );
        }
        throw createError;
      }
    }
    if (error instanceof AppwriteException && error.code === 400) {
      return Response.json(
        {error: 'The site pages collection is not ready. Run npm run appwrite:setup.'},
        {status: 503}
      );
    }
    throw error;
  }
}
