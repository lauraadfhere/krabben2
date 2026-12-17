import 'server-only';

import {cacheLife, cacheTag} from 'next/cache';
import {AppwriteException, Query, type Models} from 'node-appwrite';
import {
  AppwriteConfigurationError,
  appwriteConfig,
  createAdminDatabases
} from '@/lib/appwrite/server';
import {entityCollectionId, listAllOrEmpty} from '@/lib/catalog/admin';
import {getRatingSummaries} from '@/lib/catalog/ratings';
import {CATALOG_CACHE_TAG} from '@/lib/catalog/server';
import type {
  CatalogSnapshot,
  PublicAuthor,
  PublicCategory,
  PublicCollection,
  PublicEdition,
  PublicGuide,
  PublicProduct,
  PublicProviderLink,
  PublicPublisher
} from '@/lib/catalog/types';
import {looksLikeRichHtml, richContentToPlainText, richFieldToHtml, sanitizeRichContent} from '@/lib/rich-content';
import {demoBooks} from '@/lib/store/demo-books';
import {coverImageUrl, parseRetailerLinks, type BookDocument} from '@/lib/store/types';

type Doc = Models.Document & Record<string, unknown>;

const str = (value: unknown) => (typeof value === 'string' ? value : '');
const num = (value: unknown) => (typeof value === 'number' && Number.isFinite(value) ? value : null);
const list = (value: unknown) => (Array.isArray(value) ? value.filter((item): item is string => typeof item === 'string') : []);

function legacyProductType(book: BookDocument): string {
  const categories = book.categories ?? [];
  if (categories.some((category) => /notebook/.test(category))) return 'notebook';
  if (categories.some((category) => /coloring/.test(category))) return 'coloring-book';
  if (categories.some((category) => /activit/.test(category))) return 'activity-book';
  return book.format === 'ebook' ? 'ebook' : 'printed-book';
}

function isLive(collection: Doc, now: number): boolean {
  const startsAt = str(collection.startsAt);
  const endsAt = str(collection.endsAt);
  return (!startsAt || new Date(startsAt).getTime() <= now) && (!endsAt || new Date(endsAt).getTime() > now);
}

function emptySnapshot(status: CatalogSnapshot['status']): CatalogSnapshot {
  return {
    products: [],
    authors: [],
    publishers: [],
    categories: [],
    collections: [],
    guides: [],
    providers: [],
    generatedAt: new Date().toISOString(),
    status
  };
}

function demoSnapshot(): CatalogSnapshot {
  const snapshot = emptySnapshot('demo');
  snapshot.products = demoBooks.map((book) => ({
    id: book.$id,
    slug: book.$id,
    title: book.title,
    subtitle: '',
    authorName: book.author,
    authors: [],
    publisher: null,
    productType: book.categories.some((category) => /notebook/.test(category))
      ? 'notebook'
      : book.format === 'ebook' ? 'ebook' : 'printed-book',
    format: book.format,
    formats: [book.format],
    interiorTypes: [],
    bindingTypes: [],
    description: book.description,
    shortDescription: '',
    richDescriptionHtml: '',
    aPlusHtml: '',
    keyFeatures: [],
    coverUrl: book.coverUrl ?? '',
    coverAlt: '',
    language: 'en',
    learningLanguage: '',
    categories: [],
    legacyCategories: book.categories,
    tags: [],
    audience: '',
    ageMin: null,
    ageMax: null,
    readingLevel: '',
    publicationDate: null,
    isbn: book.isbn ?? '',
    pageCount: book.pageCount ?? null,
    series: '',
    seriesNumber: null,
    editorialBadge: book.featured ? 'editors-pick' : '',
    sponsored: false,
    featured: book.featured === true,
    publishedAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
    priceMinor: 0,
    currency: book.currency,
    localPurchase: false,
    seoTitle: '',
    seoDescription: '',
    editions: [],
    links: [],
    hasSample: false,
    rating: null,
    isDemo: true
  }));
  return snapshot;
}

async function loadSnapshot(): Promise<CatalogSnapshot> {
  const databases = createAdminDatabases();
  const published = [Query.equal('status', ['published'])];
  const ratingsPromise = getRatingSummaries();
  const [books, authorDocs, publisherDocs, categoryDocs, providerDocs, editionDocs, linkDocs, collectionDocs, guideDocs] =
    await Promise.all([
      listAllOrEmpty<BookDocument>(databases, appwriteConfig.booksCollectionId, published).then((items) =>
        // Keep the cached snapshot small: only a flag is needed for the sample reader.
        items.map((item) => ({...item, sampleHtml: item.sampleHtml ? '1' : ''}))),
      listAllOrEmpty<Doc>(databases, entityCollectionId('authors'), published),
      listAllOrEmpty<Doc>(databases, entityCollectionId('publishers'), published),
      listAllOrEmpty<Doc>(databases, entityCollectionId('categories'), [...published, Query.orderAsc('sortOrder')]),
      listAllOrEmpty<Doc>(databases, entityCollectionId('providers'), [Query.equal('status', ['active'])]),
      listAllOrEmpty<Doc>(databases, entityCollectionId('editions'), [...published, Query.orderAsc('sortOrder')]),
      listAllOrEmpty<Doc>(databases, entityCollectionId('provider-links'), [
        Query.equal('linkStatus', ['active', 'needs_review']),
        Query.orderAsc('sortOrder')
      ]),
      listAllOrEmpty<Doc>(databases, entityCollectionId('collections'), [...published, Query.orderAsc('sortOrder')]),
      listAllOrEmpty<Doc>(databases, entityCollectionId('guides'), [...published, Query.orderDesc('publishedAt')])
    ]);

  const ratings = await ratingsPromise;
  const authors: PublicAuthor[] = authorDocs.map((doc) => ({
    id: doc.$id,
    slug: str(doc.slug),
    name: str(doc.name),
    biography: looksLikeRichHtml(doc.biography) ? richContentToPlainText(str(doc.biography)) : str(doc.biography),
    biographyHtml: richFieldToHtml(str(doc.biography), 20000),
    portraitUrl: str(doc.portraitUrl),
    websiteUrl: str(doc.websiteUrl),
    socialLinks: list(doc.socialLinks),
    seoTitle: str(doc.seoTitle),
    seoDescription: str(doc.seoDescription),
    updatedAt: doc.$updatedAt
  }));
  const publishers: PublicPublisher[] = publisherDocs.map((doc) => ({
    id: doc.$id,
    slug: str(doc.slug),
    name: str(doc.name),
    description: str(doc.description),
    longDescription: sanitizeRichContent(str(doc.longDescription), {maxLength: 20000}) ?? '',
    logoUrl: str(doc.logoUrl),
    websiteUrl: str(doc.websiteUrl),
    contactUrl: str(doc.contactUrl),
    countryCode: str(doc.countryCode),
    socialLinks: list(doc.socialLinks),
    verified: doc.verificationStatus === 'verified',
    seoTitle: str(doc.seoTitle),
    seoDescription: str(doc.seoDescription),
    updatedAt: doc.$updatedAt
  }));
  const categories: PublicCategory[] = categoryDocs.map((doc) => ({
    id: doc.$id,
    slug: str(doc.slug),
    name: str(doc.name),
    kind: str(doc.kind) || 'subject',
    description: looksLikeRichHtml(doc.description) ? richContentToPlainText(str(doc.description)) : str(doc.description),
    descriptionHtml: richFieldToHtml(str(doc.description), 20000),
    parentId: str(doc.parentId),
    imageUrl: str(doc.imageUrl),
    sortOrder: num(doc.sortOrder) ?? 0,
    seoTitle: str(doc.seoTitle),
    seoDescription: str(doc.seoDescription),
    updatedAt: doc.$updatedAt
  }));
  const providers = new Map(providerDocs.map((doc) => [doc.$id, doc]));
  const authorById = new Map(authors.map((author) => [author.id, author]));
  const publisherById = new Map(publishers.map((publisher) => [publisher.id, publisher]));
  const categoryById = new Map(categories.map((category) => [category.id, category]));

  const editionsByBook = new Map<string, PublicEdition[]>();
  for (const doc of editionDocs) {
    const edition: PublicEdition = {
      id: doc.$id,
      editionTitle: str(doc.editionTitle),
      format: str(doc.format),
      isbn: str(doc.isbn),
      externalId: str(doc.externalId),
      language: str(doc.language),
      pageCount: num(doc.pageCount),
      trimWidth: num(doc.trimWidth),
      trimHeight: num(doc.trimHeight),
      dimensionUnit: str(doc.dimensionUnit) || null,
      binding: str(doc.binding) || null,
      interiorType: str(doc.interiorType) || null,
      paperType: str(doc.paperType),
      paperColor: str(doc.paperColor),
      audioDurationMinutes: num(doc.audioDurationMinutes),
      narrator: str(doc.narrator),
      publicationDate: str(doc.publicationDate) || null
    };
    const bookId = str(doc.bookId);
    editionsByBook.set(bookId, [...(editionsByBook.get(bookId) ?? []), edition]);
  }

  const linksByBook = new Map<string, PublicProviderLink[]>();
  for (const doc of linkDocs) {
    const provider = providers.get(str(doc.providerId));
    if (!provider) continue;
    const bookId = str(doc.bookId);
    const editionId = str(doc.editionId);
    const edition = editionsByBook.get(bookId)?.find((item) => item.id === editionId);
    if (editionId && !edition) continue;
    const direct = provider.redirectAllowed === false;
    const link: PublicProviderLink = {
      id: doc.$id,
      providerId: provider.$id,
      providerName: str(provider.name),
      providerSlug: str(provider.slug),
      editionId,
      format: edition?.format ?? '',
      territoryCode: str(doc.territoryCode) || 'WW',
      affiliate: doc.affiliateEnabled === true && provider.affiliateProgramStatus === 'approved',
      href: direct ? str(doc.destinationUrl) : `/go/${encodeURIComponent(doc.$id)}`,
      direct
    };
    linksByBook.set(bookId, [...(linksByBook.get(bookId) ?? []), link]);
  }

  const products: PublicProduct[] = books.map((book) => {
    const editions = editionsByBook.get(book.$id) ?? [];
    let links = linksByBook.get(book.$id) ?? [];
    if (links.length === 0) {
      links = parseRetailerLinks(book.retailerLinks).map((retailer, index) => ({
        id: `legacy-${index}`,
        providerId: '',
        providerName: retailer.label,
        providerSlug: '',
        editionId: '',
        format: book.format,
        territoryCode: 'WW',
        affiliate: false,
        href: retailer.url,
        direct: true,
        legacy: true
      }));
    }
    const productAuthors = (book.authorIds ?? [])
      .map((id) => authorById.get(id))
      .filter((author): author is PublicAuthor => Boolean(author))
      .map(({id, slug, name}) => ({id, slug, name}));
    const publisher = book.publisherId ? publisherById.get(book.publisherId) : undefined;
    const formats = [...new Set([book.format, ...(book.editionFormats ?? []), ...editions.map((edition) => edition.format)])]
      .filter(Boolean);
    const coverUrl = book.coverUrl ||
      (book.coverFileId
        ? coverImageUrl(book.coverFileId, appwriteConfig.endpoint, appwriteConfig.projectId, appwriteConfig.bookCoversBucketId)
        : '');

    return {
      id: book.$id,
      slug: book.slug,
      title: book.title,
      subtitle: book.subtitle ?? '',
      authorName: productAuthors.map((author) => author.name).join(', ') || book.author,
      authors: productAuthors,
      publisher: publisher ? {id: publisher.id, slug: publisher.slug, name: publisher.name} : null,
      productType: book.productType || legacyProductType(book),
      format: book.format,
      formats,
      interiorTypes: [...new Set([...(book.interiorTypes ?? []), ...editions.map((edition) => edition.interiorType ?? '')])].filter(Boolean),
      bindingTypes: [...new Set([...(book.bindingTypes ?? []), ...editions.map((edition) => edition.binding ?? '')])].filter(Boolean),
      description: looksLikeRichHtml(book.description)
        ? richContentToPlainText(book.description)
        : book.description,
      shortDescription: book.shortDescription ?? '',
      richDescriptionHtml: sanitizeRichContent(book.richDescriptionHtml ?? '')
        ?? (looksLikeRichHtml(book.description) ? sanitizeRichContent(book.description) ?? '' : ''),
      aPlusHtml: sanitizeRichContent(book.aPlusHtml ?? '') ?? '',
      keyFeatures: book.keyFeatures ?? [],
      coverUrl,
      coverAlt: book.coverAlt || `${book.title} cover`,
      language: book.language,
      learningLanguage: book.learningLanguage ?? '',
      categories: (book.categoryIds ?? [])
        .map((id) => categoryById.get(id))
        .filter((category): category is PublicCategory => Boolean(category))
        .map(({id, slug, name}) => ({id, slug, name})),
      legacyCategories: book.categories ?? [],
      tags: book.tags ?? [],
      audience: book.audience ?? '',
      ageMin: book.ageMin ?? null,
      ageMax: book.ageMax ?? null,
      readingLevel: book.readingLevel ?? '',
      publicationDate: book.publicationDate ?? null,
      isbn: book.isbn ?? '',
      pageCount: book.pageCount ?? null,
      series: book.series ?? '',
      seriesNumber: book.seriesNumber ?? null,
      editorialBadge: book.editorialBadge && book.editorialBadge !== 'none' ? book.editorialBadge : '',
      sponsored: book.sponsored === true,
      featured: book.featured,
      publishedAt: book.publishedAt ?? book.$createdAt,
      updatedAt: book.$updatedAt,
      priceMinor: book.priceMinor,
      currency: book.currency,
      localPurchase: book.priceMinor > 0 && parseRetailerLinks(book.retailerLinks).length === 0,
      seoTitle: book.seoTitle ?? '',
      seoDescription: book.seoDescription ?? '',
      editions,
      links,
      hasSample: Boolean(book.sampleHtml || (book.sampleFileId && book.sampleFileType)) &&
        Boolean(book.samplePermission) && book.samplePermission !== 'none',
      rating: ratings[book.$id] ?? null
    };
  });

  const now = Date.now();
  const productIds = new Set(products.map((product) => product.id));
  const collections: PublicCollection[] = collectionDocs
    .filter((doc) => isLive(doc, now))
    .map((doc) => ({
      id: doc.$id,
      slug: str(doc.slug),
      title: str(doc.title),
      description: looksLikeRichHtml(doc.description) ? richContentToPlainText(str(doc.description)) : str(doc.description),
      descriptionHtml: richFieldToHtml(str(doc.description), 20000),
      introHtml: sanitizeRichContent(str(doc.introHtml), {maxLength: 20000}) ?? '',
      heroImageUrl: str(doc.heroImageUrl),
      productIds: list(doc.bookIds).filter((id) => productIds.has(id)),
      featured: doc.featured === true,
      sponsored: doc.sponsored === true,
      startsAt: str(doc.startsAt) || null,
      endsAt: str(doc.endsAt) || null,
      sortOrder: num(doc.sortOrder) ?? 0,
      seoTitle: str(doc.seoTitle),
      seoDescription: str(doc.seoDescription),
      updatedAt: doc.$updatedAt
    }));
  const guides: PublicGuide[] = guideDocs
    .filter((doc) => !doc.publishedAt || new Date(str(doc.publishedAt)).getTime() <= now)
    .map((doc) => ({
      id: doc.$id,
      slug: str(doc.slug),
      title: str(doc.title),
      locale: str(doc.locale) || 'en',
      excerpt: str(doc.excerpt),
      bodyHtml: sanitizeRichContent(str(doc.bodyHtml), {maxLength: 100000}) ?? '',
      heroImageUrl: str(doc.heroImageUrl),
      authorName: str(doc.authorName),
      productIds: list(doc.bookIds).filter((id) => productIds.has(id)),
      publishedAt: str(doc.publishedAt) || doc.$createdAt,
      seoTitle: str(doc.seoTitle),
      seoDescription: str(doc.seoDescription),
      updatedAt: doc.$updatedAt
    }));

  return {
    products,
    authors,
    publishers,
    categories,
    collections,
    guides,
    providers: providerDocs.map((doc) => ({
      id: doc.$id,
      slug: str(doc.slug),
      name: str(doc.name),
      affiliate: doc.affiliateProgramStatus === 'approved'
    })),
    generatedAt: new Date().toISOString(),
    status: 'ok'
  };
}

/**
 * Cached, published-only view of the whole discovery catalog. One snapshot
 * serves every public page and API; admin mutations call revalidateCatalog().
 */
export async function getCatalogSnapshot(): Promise<CatalogSnapshot> {
  'use cache';
  cacheTag(CATALOG_CACHE_TAG);
  cacheLife('minutes');

  try {
    return await loadSnapshot();
  } catch (error) {
    if (error instanceof AppwriteConfigurationError) {
      return process.env.NODE_ENV === 'development' ? demoSnapshot() : emptySnapshot('unavailable');
    }
    if (error instanceof AppwriteException) {
      console.error('The public catalog could not be loaded from Appwrite.', error.code, error.message);
      return emptySnapshot('unavailable');
    }
    throw error;
  }
}

export async function getProductById(id: string) {
  const snapshot = await getCatalogSnapshot();
  return snapshot.products.find((product) => product.id === id) ?? null;
}

export async function getProductBySlug(slug: string) {
  const snapshot = await getCatalogSnapshot();
  return snapshot.products.find((product) => product.slug === slug || product.id === slug) ?? null;
}
