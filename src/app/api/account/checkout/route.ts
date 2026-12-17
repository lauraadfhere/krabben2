import {after} from 'next/server';
import {randomBytes} from 'node:crypto';
import {AppwriteException, ID, Query} from 'node-appwrite';
import {requireEmailVerified} from '@/lib/auth/email-verification-guard';
import {
  AppwriteConfigurationError,
  appwriteConfig,
  createAdminDatabases,
  isUserResponse,
  requireUser,
  sameOrigin
} from '@/lib/appwrite/server';
import {sendOrderConfirmationEmail} from '@/lib/email/oqumail';
import type {BookDocument} from '@/lib/store/types';
import {parseRetailerLinks} from '@/lib/store/types';

type CheckoutInput = {
  items?: unknown;
  shippingName?: unknown;
  shippingAddress?: unknown;
  shippingCity?: unknown;
  shippingPostalCode?: unknown;
  shippingCountry?: unknown;
  locale?: unknown;
};

function isText(value: unknown, maxLength: number): value is string {
  return typeof value === 'string' &&
    value.trim().length > 0 &&
    value.trim().length <= maxLength;
}

function serviceError(error: unknown) {
  if (error instanceof AppwriteConfigurationError) {
    return Response.json(
      {error: 'The order service is not configured. Add the Appwrite server API key.'},
      {status: 503}
    );
  }
  if (error instanceof AppwriteException && (error.code === 401 || error.code === 404)) {
    return Response.json(
      {error: 'The order service is not configured. Ask the store administrator to check Appwrite setup.'},
      {status: 503}
    );
  }
  console.error('Unable to create the customer order.', error);
  return Response.json(
    {error: 'The order could not be saved. Please try again later.'},
    {status: 502}
  );
}

export async function POST(request: Request) {
  if (!sameOrigin(request)) {
    return Response.json({error: 'This request is not allowed.'}, {status: 403});
  }
  const user = await requireUser(request);
  if (isUserResponse(user)) return user;
  const verificationBlock = requireEmailVerified(user);
  if (verificationBlock) return verificationBlock;

  const contentLength = Number(request.headers.get('content-length') ?? 0);
  if (contentLength > 16_384) {
    return Response.json({error: 'The order details are too large.'}, {status: 413});
  }

  let input: CheckoutInput;
  try {
    input = await request.json() as CheckoutInput;
  } catch (error) {
    if (error instanceof SyntaxError) {
      return Response.json({error: 'The request body must be valid JSON.'}, {status: 400});
    }
    throw error;
  }

  if (!Array.isArray(input.items) || input.items.length < 1 || input.items.length > 20) {
    return Response.json({error: 'Add between one and twenty books to the order.'}, {status: 400});
  }

  const quantities = new Map<string, number>();
  for (const rawItem of input.items) {
    if (
      typeof rawItem !== 'object' ||
      rawItem === null ||
      !('bookId' in rawItem) ||
      typeof rawItem.bookId !== 'string' ||
      !/^[a-zA-Z0-9._-]{1,36}$/.test(rawItem.bookId) ||
      !('quantity' in rawItem) ||
      typeof rawItem.quantity !== 'number' ||
      !Number.isSafeInteger(rawItem.quantity) ||
      rawItem.quantity < 1 ||
      rawItem.quantity > 99 ||
      quantities.has(rawItem.bookId)
    ) {
      return Response.json({error: 'The order contains invalid book quantities.'}, {status: 400});
    }
    quantities.set(rawItem.bookId, rawItem.quantity);
  }

  const shippingName = typeof input.shippingName === 'string' ? input.shippingName.trim() : '';
  const shippingAddress = typeof input.shippingAddress === 'string' ? input.shippingAddress.trim() : '';
  const shippingCity = typeof input.shippingCity === 'string' ? input.shippingCity.trim() : '';
  const shippingPostalCode = typeof input.shippingPostalCode === 'string' ? input.shippingPostalCode.trim() : '';
  const shippingCountry = typeof input.shippingCountry === 'string'
    ? input.shippingCountry.trim().toUpperCase()
    : '';

  try {
    const databases = createAdminDatabases();
    const bookResult = await databases.listDocuments<BookDocument>(
      appwriteConfig.databaseId,
      appwriteConfig.booksCollectionId,
      [
        Query.equal('$id', [...quantities.keys()]),
        Query.equal('status', ['published']),
        Query.limit(20)
      ]
    );
    if (bookResult.documents.length !== quantities.size) {
      return Response.json(
        {error: 'One or more selected books are no longer available. Review your cart.'},
        {status: 409}
      );
    }

    const books = bookResult.documents;
    if (books.some((book) => parseRetailerLinks(book.retailerLinks).length > 0)) {
      return Response.json(
        {error: 'This book is available through its listed retailers and cannot be purchased in the store cart.'},
        {status: 409}
      );
    }
    if (books.some((book) => !Number.isSafeInteger(book.priceMinor) || book.priceMinor <= 0)) {
      return Response.json(
        {error: 'One or more books do not have a confirmed price yet.'},
        {status: 409}
      );
    }
    const hasPaperback = books.some((book) => book.format === 'paperback');
    if (hasPaperback && (
      !isText(shippingName, 128) ||
      !isText(shippingAddress, 512) ||
      !isText(shippingCity, 128) ||
      !isText(shippingPostalCode, 24) ||
      !/^[A-Z]{2}$/.test(shippingCountry)
    )) {
      return Response.json(
        {error: 'Enter complete delivery details and a two-letter country code.'},
        {status: 400}
      );
    }

    const currency = books[0].currency;
    if (books.some((book) => (
      book.currency !== currency ||
      !Number.isSafeInteger(book.priceMinor) ||
      (book.format === 'paperback' &&
        (!Number.isSafeInteger(book.stockQuantity) ||
          book.stockQuantity < quantities.get(book.$id)!))
    ))) {
      return Response.json(
        {error: 'One or more books have changed price or stock. Review your cart.'},
        {status: 409}
      );
    }

    const orderLines = books.map((book) => {
      const quantity = quantities.get(book.$id)!;
      const lineTotalMinor = book.priceMinor * quantity;
      if (!Number.isSafeInteger(lineTotalMinor)) {
        throw new Error('The order total exceeds the supported amount.');
      }
      return {book, quantity, lineTotalMinor};
    });
    const subtotalMinor = orderLines.reduce((total, line) => total + line.lineTotalMinor, 0);
    if (!Number.isSafeInteger(subtotalMinor)) {
      return Response.json({error: 'The order total exceeds the supported amount.'}, {status: 400});
    }

    const order = await databases.createDocument(
      appwriteConfig.databaseId,
      appwriteConfig.ordersCollectionId,
      ID.unique(),
      {
        customerId: user.$id,
        customerEmail: user.email,
        orderNumber: `KB-${randomBytes(8).toString('hex').toUpperCase()}`,
        status: 'pending',
        subtotalMinor,
        shippingMinor: 0,
        totalMinor: subtotalMinor,
        currency,
        ...(hasPaperback ? {
          shippingName,
          shippingAddress,
          shippingCity,
          shippingPostalCode,
          shippingCountry
        } : {})
      }
    );
    const createdItemIds: string[] = [];

    try {
      for (const line of orderLines) {
        const orderItem = await databases.createDocument(
          appwriteConfig.databaseId,
          appwriteConfig.orderItemsCollectionId,
          ID.unique(),
          {
            orderId: order.$id,
            bookId: line.book.$id,
            title: line.book.title,
            format: line.book.format,
            unitPriceMinor: line.book.priceMinor,
            quantity: line.quantity,
            lineTotalMinor: line.lineTotalMinor
          }
        );
        createdItemIds.push(orderItem.$id);
      }
    } catch (error) {
      const rollback = await Promise.allSettled([
        ...createdItemIds.map((id) => databases.deleteDocument(
          appwriteConfig.databaseId,
          appwriteConfig.orderItemsCollectionId,
          id
        )),
        databases.deleteDocument(
          appwriteConfig.databaseId,
          appwriteConfig.ordersCollectionId,
          order.$id
        )
      ]);
      for (const result of rollback) {
        if (result.status === 'rejected') {
          console.error('Unable to roll back a partially created customer order.', result.reason);
        }
      }
      throw error;
    }

    const locale = input.locale === 'fr' || input.locale === 'ar' ? input.locale : 'en';
    // Sent after the response so a slow email provider never delays checkout.
    after(() => sendOrderConfirmationEmail({
      email: user.email,
      name: user.name || user.email,
      locale,
      orderNumber: order.orderNumber,
      currency,
      subtotalMinor,
      items: orderLines.map(({book, quantity, lineTotalMinor}) => ({
        title: book.title,
        format: book.format,
        quantity,
        lineTotalMinor
      }))
    }));

    return Response.json({orderNumber: order.orderNumber}, {status: 201});
  } catch (error) {
    return serviceError(error);
  }
}
