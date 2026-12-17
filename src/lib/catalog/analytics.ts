import 'server-only';

import {Query, type Models} from 'node-appwrite';
import {appwriteConfig, createAdminDatabases} from '@/lib/appwrite/server';
import {entityCollectionId, listAllOrEmpty} from '@/lib/catalog/admin';
import {assessListing} from '@/lib/catalog/quality';
import type {BookDocument, OrderDocument, OrderStatus} from '@/lib/store/types';

const ORDER_STATUSES: OrderStatus[] = [
  'pending',
  'paid',
  'processing',
  'shipped',
  'fulfilled',
  'cancelled',
  'refunded'
];

type Doc = Models.Document & Record<string, unknown>;
type EventDoc = Models.Document & {
  type: string;
  bookId?: string;
  providerId?: string;
  query?: string;
  resultCount?: number | null;
  referrerCategory?: string | null;
  occurredAt: string;
};

export type Ranked = {key: string; label: string; count: number};

/** Suppress very small counts in search-term reports to avoid exposing individual behaviour. */
const MIN_SEARCH_TERM_COUNT = 2;

function rank(counts: Map<string, number>, label: (key: string) => string, limit = 10): Ranked[] {
  return [...counts.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, limit)
    .map(([key, count]) => ({key, label: label(key), count}));
}

function bump(map: Map<string, number>, key: string | undefined | null) {
  if (key) map.set(key, (map.get(key) ?? 0) + 1);
}

/**
 * Aggregates raw first-party events for the admin analytics dashboard.
 * Outbound clicks are reported as clicks only; Krabben has no sale data
 * unless a provider reports it.
 */
export async function loadAnalytics(days: number) {
  const databases = createAdminDatabases();
  const since = new Date(Date.now() - days * 86_400_000);
  const [events, books, providers, orders] = await Promise.all([
    listAllOrEmpty<EventDoc>(databases, appwriteConfig.analyticsEventsCollectionId, [
      Query.greaterThanEqual('occurredAt', since.toISOString()),
      Query.orderAsc('occurredAt')
    ], 20000),
    listAllOrEmpty<BookDocument>(databases, appwriteConfig.booksCollectionId, [Query.select(['$id', 'title'])], 5000),
    listAllOrEmpty<Doc>(databases, entityCollectionId('providers'), [Query.select(['$id', 'name'])], 200),
    listAllOrEmpty<OrderDocument>(databases, appwriteConfig.ordersCollectionId, [
      Query.greaterThanEqual('$createdAt', since.toISOString()),
      Query.select(['status', 'totalMinor', 'currency', '$createdAt'])
    ], 5000)
  ]);
  const titles = new Map(books.map((book) => [book.$id, book.title]));
  const providerNames = new Map(providers.map((provider) => [provider.$id, String(provider.name)]));

  const totals = {
    views: 0,
    clicks: 0,
    searches: 0,
    emptySearches: 0,
    signups: 0,
    samples: 0,
    guideViews: 0,
    orders: orders.length
  };
  const views = new Map<string, number>();
  const clicks = new Map<string, number>();
  const providerClicks = new Map<string, number>();
  const referrers = new Map<string, number>();
  const terms = new Map<string, number>();
  const emptyTerms = new Map<string, number>();
  const ratings = [0, 0, 0, 0, 0];
  const dayKeys = Array.from({length: days}, (_, index) =>
    new Date(since.getTime() + (index + 1) * 86_400_000).toISOString().slice(0, 10));
  const trend = new Map(dayKeys.map((day) => [day, {views: 0, clicks: 0, orders: 0}]));

  for (const order of orders) {
    const point = trend.get(order.$createdAt.slice(0, 10));
    if (point) point.orders++;
  }

  const currencyTally = new Map<string, number>();
  for (const order of orders) {
    const code = order.currency || 'EUR';
    currencyTally.set(code, (currencyTally.get(code) ?? 0) + 1);
  }
  const primaryCurrency = [...currencyTally.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? 'EUR';
  const revenueMinor = orders
    .filter((order) =>
      (order.currency || 'EUR') === primaryCurrency &&
      order.status !== 'cancelled' &&
      order.status !== 'refunded'
    )
    .reduce((sum, order) => sum + (order.totalMinor ?? 0), 0);
  const statusCounts = new Map<OrderStatus, number>();
  for (const order of orders) {
    statusCounts.set(order.status, (statusCounts.get(order.status) ?? 0) + 1);
  }

  for (const event of events) {
    const day = trend.get(event.occurredAt.slice(0, 10));
    switch (event.type) {
      case 'product_view':
        totals.views++;
        bump(views, event.bookId);
        if (day) day.views++;
        bump(referrers, event.referrerCategory ?? 'direct');
        break;
      case 'outbound_click':
        totals.clicks++;
        bump(clicks, event.bookId);
        bump(providerClicks, event.providerId);
        if (day) day.clicks++;
        break;
      case 'search':
        totals.searches++;
        bump(terms, event.query);
        if (event.resultCount === 0) {
          totals.emptySearches++;
          bump(emptyTerms, event.query);
        }
        break;
      case 'newsletter_signup':
        totals.signups++;
        break;
      case 'sample_open':
        totals.samples++;
        break;
      case 'guide_view':
        totals.guideViews++;
        break;
      case 'experience_rating':
        if (event.resultCount && event.resultCount >= 1 && event.resultCount <= 5) ratings[event.resultCount - 1]++;
        break;
    }
  }

  const bookLabel = (id: string) => titles.get(id) ?? id;
  const threshold = (map: Map<string, number>) =>
    new Map([...map].filter(([, count]) => count >= MIN_SEARCH_TERM_COUNT));
  const ratingCount = ratings.reduce((sum, count) => sum + count, 0);

  return {
    days,
    totals,
    clickThroughRate: totals.views ? totals.clicks / totals.views : null,
    emptySearchRate: totals.searches ? totals.emptySearches / totals.searches : null,
    experience: {
      count: ratingCount,
      average: ratingCount ? ratings.reduce((sum, count, index) => sum + count * (index + 1), 0) / ratingCount : null,
      distribution: ratings
    },
    trend: dayKeys.map((day) => ({day, ...trend.get(day)!})),
    commerce: {
      currency: primaryCurrency,
      revenueMinor,
      pending: statusCounts.get('pending') ?? 0,
      byStatus: ORDER_STATUSES.map((status) => ({status, count: statusCounts.get(status) ?? 0}))
    },
    topViewed: rank(views, bookLabel),
    topClicked: rank(clicks, bookLabel),
    topProviders: rank(providerClicks, (id) => providerNames.get(id) ?? id),
    referrers: rank(referrers, (key) => key),
    topSearches: rank(threshold(terms), (key) => key),
    emptySearches: rank(threshold(emptyTerms), (key) => key),
    truncated: events.length >= 20000
  };
}

/** Catalog health: workflow counts, link health and completeness issues. */
export async function loadCatalogHealth() {
  const databases = createAdminDatabases();
  const [books, links, editions, collections, publishers, questions, messages] = await Promise.all([
    listAllOrEmpty<BookDocument>(databases, appwriteConfig.booksCollectionId, [Query.orderDesc('$updatedAt')], 5000),
    listAllOrEmpty<Doc>(databases, entityCollectionId('provider-links'), [
      Query.select(['$id', 'bookId', 'linkStatus', 'destinationUrl', 'lastCheckResult', 'lastCheckedAt'])
    ], 10000),
    listAllOrEmpty<Doc>(databases, entityCollectionId('editions'), [Query.select(['$id', 'bookId'])], 10000),
    listAllOrEmpty<Doc>(databases, entityCollectionId('collections'), [Query.select(['$id', 'status'])], 1000),
    listAllOrEmpty<Doc>(databases, entityCollectionId('publishers'), [Query.select(['$id', 'status'])], 2000),
    listAllOrEmpty<Doc>(databases, entityCollectionId('product-questions'), [Query.equal('status', ['pending']), Query.select(['$id'])], 1000),
    listAllOrEmpty<Doc>(databases, entityCollectionId('contact-messages'), [Query.equal('status', ['new']), Query.select(['$id'])], 1000)
  ]);

  const statusCounts: Record<string, number> = {};
  for (const book of books) statusCounts[book.status] = (statusCounts[book.status] ?? 0) + 1;

  const linkCounts: Record<string, number> = {};
  for (const link of links) linkCounts[String(link.linkStatus)] = (linkCounts[String(link.linkStatus)] ?? 0) + 1;
  const expectedActive = links.filter((link) => link.linkStatus !== 'disabled').length;

  const activeLinksByBook = new Map<string, number>();
  for (const link of links) if (link.linkStatus === 'active') bump(activeLinksByBook, String(link.bookId));
  const editionsByBook = new Map<string, number>();
  for (const edition of editions) bump(editionsByBook, String(edition.bookId));

  const reports = books
    .filter((book) => book.status !== 'archived' && book.status !== 'rejected')
    .map((book) => ({
      book,
      report: assessListing(book, {
        activeLinkCount: (activeLinksByBook.get(book.$id) ?? 0) + (book.retailerLinks?.length ?? 0),
        editionCount: editionsByBook.get(book.$id) ?? 0
      })
    }));
  const issueCounts = new Map<string, number>();
  for (const {report} of reports) for (const issue of [...report.blocking, ...report.warnings]) bump(issueCounts, issue);
  const staleCutoff = Date.now() - 180 * 86_400_000;

  return {
    statusCounts,
    totalProducts: books.length,
    publishedCollections: collections.filter((collection) => collection.status === 'published').length,
    activePublishers: publishers.filter((publisher) => publisher.status === 'published').length,
    pendingQuestions: questions.length,
    newMessages: messages.length,
    links: {
      total: links.length,
      byStatus: linkCounts,
      healthRate: expectedActive ? (linkCounts.active ?? 0) / expectedActive : null,
      attention: links
        .filter((link) => link.linkStatus === 'needs_review' || link.linkStatus === 'broken')
        .slice(0, 25)
        .map((link) => ({
          id: link.$id,
          bookId: String(link.bookId),
          title: books.find((book) => book.$id === link.bookId)?.title ?? String(link.bookId),
          destinationUrl: String(link.destinationUrl),
          linkStatus: String(link.linkStatus),
          lastCheckResult: String(link.lastCheckResult ?? ''),
          lastCheckedAt: (link.lastCheckedAt as string | null) ?? null
        }))
    },
    completeness: {
      average: reports.length ? Math.round(reports.reduce((sum, entry) => sum + entry.report.score, 0) / reports.length) : null,
      issues: rank(issueCounts, (key) => key, 15),
      weakest: [...reports].sort((a, b) => a.report.score - b.report.score).slice(0, 15).map(({book, report}) => ({
        id: book.$id, title: book.title, status: book.status, score: report.score, blocking: report.blocking, warnings: report.warnings
      }))
    },
    stale: books
      .filter((book) => book.status === 'published' && new Date(book.lastReviewedAt ?? book.$updatedAt).getTime() < staleCutoff)
      .slice(0, 15)
      .map((book) => ({id: book.$id, title: book.title, lastReviewedAt: book.lastReviewedAt ?? book.$updatedAt})),
    recent: books.slice(0, 10).map((book) => ({id: book.$id, title: book.title, status: book.status, updatedAt: book.$updatedAt})),
    pendingReview: books.filter((book) => book.status === 'pending_review').slice(0, 15).map((book) => ({id: book.$id, title: book.title}))
  };
}
