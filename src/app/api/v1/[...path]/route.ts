import {ID} from 'node-appwrite';
import {getCatalogSnapshot} from '@/lib/catalog/repository';
import {parseCatalogQuery, queryCatalog, relatedProducts} from '@/lib/catalog/search';
import type {CatalogSnapshot, PublicProduct} from '@/lib/catalog/types';

type Params = {params: Promise<{path: string[]}>};

const headers = {'Cache-Control': 'public, max-age=60, s-maxage=300, stale-while-revalidate=600'};

function ok(data: unknown, meta: Record<string, unknown> = {}) {
  return Response.json({data, meta}, {headers});
}

function notFound(requestId: string) {
  return Response.json(
    {error: {code: 'not_found', message: 'The requested resource was not found.', requestId}},
    {status: 404, headers: {'Cache-Control': 'no-store'}}
  );
}

/** Public cards omit long-form content to keep list responses small. */
function summary(product: PublicProduct) {
  return {
    id: product.id,
    slug: product.slug,
    title: product.title,
    subtitle: product.subtitle,
    authorName: product.authorName,
    publisher: product.publisher,
    productType: product.productType,
    formats: product.formats,
    language: product.language,
    coverUrl: product.coverUrl,
    coverAlt: product.coverAlt,
    shortDescription: product.shortDescription || product.description.slice(0, 200),
    categories: product.categories,
    editorialBadge: product.editorialBadge,
    sponsored: product.sponsored,
    publishedAt: product.publishedAt
  };
}

function productsIn(snapshot: CatalogSnapshot, ids: string[]) {
  const byId = new Map(snapshot.products.map((product) => [product.id, product]));
  return ids.map((id) => byId.get(id)).filter((product): product is PublicProduct => Boolean(product)).map(summary);
}

/**
 * Versioned, read-only public API. Every response is built from the
 * published-only catalog snapshot, so drafts and private fields are never exposed.
 *
 * GET /api/v1/products | /products/:slug | /search | /categories | /categories/:slug
 *     /publishers | /publishers/:slug | /authors | /authors/:slug
 *     /collections | /collections/:slug | /guides | /guides/:slug
 */
export async function GET(request: Request, {params}: Params) {
  const {path} = await params;
  const requestId = request.headers.get('cf-ray') ?? ID.unique();
  const [resource, slug, ...rest] = path;
  if (rest.length > 0) return notFound(requestId);
  const snapshot = await getCatalogSnapshot();
  const searchParams = Object.fromEntries(new URL(request.url).searchParams);

  switch (resource) {
    case 'products':
    case 'search': {
      if (slug) {
        if (resource === 'search') return notFound(requestId);
        const product = snapshot.products.find((item) => item.slug === slug || item.id === slug);
        if (!product) return notFound(requestId);
        return ok({...product, related: relatedProducts(snapshot, product).map(summary)});
      }
      const query = parseCatalogQuery({...searchParams, pageSize: undefined});
      const pageSize = Math.min(Math.max(Number(searchParams.pageSize) || 24, 1), 100);
      const result = queryCatalog(snapshot, {...query, pageSize});
      return ok(result.items.map(summary), {
        page: result.page,
        pageSize: result.pageSize,
        pageCount: result.pageCount,
        total: result.total,
        facets: result.facets
      });
    }
    case 'categories': {
      if (!slug) return ok(snapshot.categories, {total: snapshot.categories.length});
      const category = snapshot.categories.find((item) => item.slug === slug);
      if (!category) return notFound(requestId);
      const products = queryCatalog(snapshot, {category: slug, pageSize: 100}).items.map(summary);
      return ok({...category, products});
    }
    case 'publishers': {
      if (!slug) return ok(snapshot.publishers, {total: snapshot.publishers.length});
      const publisher = snapshot.publishers.find((item) => item.slug === slug);
      if (!publisher) return notFound(requestId);
      return ok({...publisher, products: queryCatalog(snapshot, {publisher: slug, pageSize: 100}).items.map(summary)});
    }
    case 'authors': {
      if (!slug) return ok(snapshot.authors, {total: snapshot.authors.length});
      const author = snapshot.authors.find((item) => item.slug === slug);
      if (!author) return notFound(requestId);
      return ok({...author, products: queryCatalog(snapshot, {author: slug, pageSize: 100}).items.map(summary)});
    }
    case 'collections': {
      if (!slug) {
        return ok(snapshot.collections.map((collection) => ({...collection, introHtml: undefined})), {
          total: snapshot.collections.length
        });
      }
      const collection = snapshot.collections.find((item) => item.slug === slug);
      if (!collection) return notFound(requestId);
      return ok({...collection, products: productsIn(snapshot, collection.productIds)});
    }
    case 'guides': {
      if (!slug) {
        const locale = searchParams.locale;
        const guides = snapshot.guides
          .filter((guide) => !locale || guide.locale === locale)
          .map((guide) => ({...guide, bodyHtml: undefined}));
        return ok(guides, {total: guides.length});
      }
      const guide = snapshot.guides.find((item) => item.slug === slug);
      if (!guide) return notFound(requestId);
      return ok({...guide, products: productsIn(snapshot, guide.productIds)});
    }
    default:
      return notFound(requestId);
  }
}
