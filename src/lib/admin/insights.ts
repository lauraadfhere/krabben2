import 'server-only';

import {cacheLife, cacheTag} from 'next/cache';
import {Query, Users, type Models} from 'node-appwrite';
import {appwriteConfig, createAdminClient, createAdminDatabases} from '@/lib/appwrite/server';
import {listAllOrEmpty} from '@/lib/catalog/admin';
import type {BookDocument, OrderDocument, OrderStatus} from '@/lib/store/types';

export const ADMIN_INSIGHTS_TAG = 'admin-insights';
export const INSIGHTS_DAYS = 30;

type EventDoc = Models.Document & {type: string; occurredAt: string};

export type DailyPoint = {day: string; signups: number; orders: number; views: number; clicks: number};

export type AdminInsights = {
  customers: {
    total: number | null;
    verified: number | null;
    newInRange: number | null;
    previousRange: number | null;
  };
  orders: {
    inRange: number;
    revenueMinor: number;
    currency: string;
    byStatus: Array<{status: OrderStatus; count: number}>;
  };
  traffic: {views: number; clicks: number; truncated: boolean};
  catalog: {
    byFormat: Array<{key: string; count: number}>;
    byStatus: Array<{key: string; count: number}>;
  };
  daily: DailyPoint[];
  generatedAt: string;
};

const ORDER_STATUSES: OrderStatus[] = ['pending', 'paid', 'processing', 'shipped', 'fulfilled', 'cancelled', 'refunded'];
const MAX_USERS = 5000;
const MAX_EVENTS = 20000;

async function countUsers(users: Users, queries: string[]): Promise<number | null> {
  try {
    return (await users.list([...queries, Query.limit(1)])).total;
  } catch (error) {
    console.error('Unable to count accounts for the admin dashboard.', error instanceof Error ? error.message : error);
    return null;
  }
}

async function listRegistrations(users: Users, since: Date): Promise<string[] | null> {
  const dates: string[] = [];
  let cursor: string | undefined;
  try {
    while (dates.length < MAX_USERS) {
      const page = await users.list([
        Query.greaterThanEqual('registration', since.toISOString()),
        Query.limit(100),
        ...(cursor ? [Query.cursorAfter(cursor)] : [])
      ]);
      dates.push(...page.users.map((user) => user.registration || user.$createdAt));
      if (page.users.length < 100) break;
      cursor = page.users[page.users.length - 1].$id;
    }
    return dates;
  } catch (error) {
    console.error('Unable to list recent sign-ups for the admin dashboard.', error instanceof Error ? error.message : error);
    return null;
  }
}

function tally<T extends string>(values: T[]): Array<{key: T; count: number}> {
  const counts = new Map<T, number>();
  for (const value of values) counts.set(value, (counts.get(value) ?? 0) + 1);
  return [...counts.entries()].sort((a, b) => b[1] - a[1]).map(([key, count]) => ({key, count}));
}

/**
 * Everything the admin overview charts need in one cached read. Counts come
 * from `total` where Appwrite offers it; only the 30-day window is paged.
 */
export async function loadAdminInsights(): Promise<AdminInsights> {
  'use cache';
  cacheTag(ADMIN_INSIGHTS_TAG);
  cacheLife('minutes');

  const databases = createAdminDatabases();
  const users = new Users(createAdminClient());
  const now = Date.now();
  const since = new Date(now - INSIGHTS_DAYS * 86_400_000);
  const previousSince = new Date(now - 2 * INSIGHTS_DAYS * 86_400_000);

  const [total, verified, previousRange, registrations, orders, events, books] = await Promise.all([
    countUsers(users, []),
    countUsers(users, [Query.equal('emailVerification', [true])]),
    countUsers(users, [
      Query.greaterThanEqual('registration', previousSince.toISOString()),
      Query.lessThan('registration', since.toISOString())
    ]),
    listRegistrations(users, since),
    listAllOrEmpty<OrderDocument>(databases, appwriteConfig.ordersCollectionId, [
      Query.greaterThanEqual('$createdAt', since.toISOString()),
      Query.select(['status', 'totalMinor', 'currency'])
    ], 5000),
    listAllOrEmpty<EventDoc>(databases, appwriteConfig.analyticsEventsCollectionId, [
      Query.greaterThanEqual('occurredAt', since.toISOString()),
      Query.equal('type', ['product_view', 'outbound_click']),
      Query.select(['type', 'occurredAt'])
    ], MAX_EVENTS),
    listAllOrEmpty<BookDocument>(databases, appwriteConfig.booksCollectionId, [
      Query.select(['format', 'status'])
    ], 5000)
  ]);

  const dayKeys = Array.from({length: INSIGHTS_DAYS}, (_, index) =>
    new Date(since.getTime() + (index + 1) * 86_400_000).toISOString().slice(0, 10));
  const daily = new Map(dayKeys.map((day) => [day, {day, signups: 0, orders: 0, views: 0, clicks: 0}]));

  for (const date of registrations ?? []) {
    const point = daily.get(date.slice(0, 10));
    if (point) point.signups++;
  }
  for (const order of orders) {
    const point = daily.get(order.$createdAt.slice(0, 10));
    if (point) point.orders++;
  }
  let views = 0;
  let clicks = 0;
  for (const event of events) {
    const point = daily.get(event.occurredAt.slice(0, 10));
    if (event.type === 'product_view') {
      views++;
      if (point) point.views++;
    } else {
      clicks++;
      if (point) point.clicks++;
    }
  }

  const currency = tally(orders.map((order) => order.currency || 'EUR'))[0]?.key ?? 'EUR';
  const revenueMinor = orders
    .filter((order) => order.currency === currency && order.status !== 'cancelled' && order.status !== 'refunded')
    .reduce((sum, order) => sum + (order.totalMinor ?? 0), 0);
  const statusCounts = new Map(tally(orders.map((order) => order.status)).map(({key, count}) => [key, count]));

  return {
    customers: {total, verified, newInRange: registrations?.length ?? null, previousRange},
    orders: {
      inRange: orders.length,
      revenueMinor,
      currency,
      byStatus: ORDER_STATUSES.map((status) => ({status, count: statusCounts.get(status) ?? 0}))
    },
    traffic: {views, clicks, truncated: events.length >= MAX_EVENTS},
    catalog: {
      byFormat: tally(books.map((book) => String(book.format || 'other'))),
      byStatus: tally(books.map((book) => String(book.status || 'draft')))
    },
    daily: dayKeys.map((day) => daily.get(day)!),
    generatedAt: new Date(now).toISOString()
  };
}
