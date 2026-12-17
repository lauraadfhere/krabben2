import {sameOrigin} from '@/lib/appwrite/server';
import {
  apiError,
  clientKey,
  rateLimit,
  readJson,
  recordAnalyticsEvent,
  referrerCategory
} from '@/lib/catalog/server';
import {getCatalogSnapshot} from '@/lib/catalog/repository';
import {isDocumentId} from '@/lib/catalog/validation';

type EventInput = {
  type?: unknown;
  id?: unknown;
  linkId?: unknown;
  query?: unknown;
  resultCount?: unknown;
  consent?: unknown;
};

/**
 * First-party, anonymous analytics. Product views, guide views and searches
 * are only sent by the browser after analytics consent; direct (non-redirect)
 * provider clicks are counted without identifiers. Events reference only
 * published catalog records.
 */
export async function POST(request: Request) {
  if (!sameOrigin(request)) return apiError(403, 'cross_origin', 'Cross-origin requests are not allowed.');
  if (!rateLimit(`events:${clientKey(request)}`, 60, 60_000)) {
    return new Response(null, {status: 204});
  }
  const input = await readJson<EventInput>(request);
  if (input instanceof Response) return input;

  const snapshot = await getCatalogSnapshot();
  const consentState = input.consent === true ? 'granted' : 'not-required';
  const referrer = referrerCategory(request);

  switch (input.type) {
    case 'product_view': {
      if (input.consent !== true || !isDocumentId(input.id)) break;
      if (!snapshot.products.some((product) => product.id === input.id)) break;
      await recordAnalyticsEvent({type: 'product_view', bookId: input.id, referrerCategory: referrer, consentState});
      break;
    }
    case 'guide_view': {
      if (input.consent !== true || !isDocumentId(input.id)) break;
      if (!snapshot.guides.some((guide) => guide.id === input.id)) break;
      await recordAnalyticsEvent({type: 'guide_view', entityId: input.id, referrerCategory: referrer, consentState});
      break;
    }
    case 'search': {
      if (input.consent !== true || typeof input.query !== 'string') break;
      const query = input.query.trim().toLocaleLowerCase().slice(0, 120);
      const resultCount = Number(input.resultCount);
      if (!query || !Number.isSafeInteger(resultCount) || resultCount < 0) break;
      await recordAnalyticsEvent({type: 'search', query, resultCount, consentState});
      break;
    }
    case 'experience_rating': {
      const rating = Number(input.resultCount);
      if (!Number.isInteger(rating) || rating < 1 || rating > 5) break;
      await recordAnalyticsEvent({type: 'experience_rating', resultCount: rating, consentState: 'not-required'});
      break;
    }
    case 'sample_open': {
      if (!isDocumentId(input.id) || !snapshot.products.some((product) => product.id === input.id && product.hasSample)) break;
      await recordAnalyticsEvent({type: 'sample_open', bookId: input.id, consentState: 'not-required'});
      break;
    }
    case 'outbound_click': {
      if (!isDocumentId(input.linkId)) break;
      const product = snapshot.products.find((item) =>
        item.links.some((link) => link.id === input.linkId && link.direct && !link.legacy));
      const link = product?.links.find((item) => item.id === input.linkId);
      if (!product || !link) break;
      await recordAnalyticsEvent({
        type: 'outbound_click',
        bookId: product.id,
        editionId: link.editionId || undefined,
        providerId: link.providerId,
        providerLinkId: link.id,
        referrerCategory: referrer,
        consentState: 'not-required'
      });
      break;
    }
    default:
      return apiError(400, 'invalid_event', 'Unsupported event type.');
  }
  return new Response(null, {status: 204});
}
