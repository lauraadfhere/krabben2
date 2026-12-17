import "server-only";

import { appwriteConfig } from "@/lib/appwrite/server";
import { getPublishedCatalogBooks, getCatalogBook } from "@/lib/catalog/public-book";
import {
  coverImageUrl,
  type CatalogBook,
} from "@/lib/store/types";

export type StorefrontFilter = "all" | "ebook" | "notebook" | "paperback";

export type StorefrontShelves = {
  all: CatalogBook[];
  ebooks: CatalogBook[];
  notebooks: CatalogBook[];
  paperbacks: CatalogBook[];
  featured: CatalogBook[];
};

function isNotebook(book: CatalogBook): boolean {
  return book.categories.includes("notebook");
}

export function filterStorefrontBooks(
  books: CatalogBook[],
  filter: StorefrontFilter,
): CatalogBook[] {
  return books.filter((book) => {
    const notebook = isNotebook(book);
    if (filter === "notebook") return notebook;
    if (filter === "ebook") return book.format === "ebook" && !notebook;
    if (filter === "paperback") return book.format === "paperback" && !notebook;
    return true;
  });
}

export async function getStorefrontBooks(
  filter: StorefrontFilter = "all",
): Promise<CatalogBook[]> {
  const books = await getPublishedCatalogBooks();
  return filterStorefrontBooks(books, filter);
}

/** Full Appwrite published catalog split for home shelves and catalog tabs. */
export async function getStorefrontShelves(): Promise<StorefrontShelves> {
  const all = await getPublishedCatalogBooks();
  const ebooks = filterStorefrontBooks(all, "ebook");
  const notebooks = filterStorefrontBooks(all, "notebook");
  const paperbacks = filterStorefrontBooks(all, "paperback");
  const featured = all.filter((book) => book.featured);
  return { all, ebooks, notebooks, paperbacks, featured };
}

export { getCatalogBook };

export function resolveBookCover(book: CatalogBook): string {
  if (book.coverUrl?.trim()) return book.coverUrl.trim();
  if (!book.coverFileId) return "";
  return coverImageUrl(
    book.coverFileId,
    appwriteConfig.endpoint,
    appwriteConfig.projectId,
    appwriteConfig.bookCoversBucketId,
  );
}

export function formatBookPrice(book: CatalogBook): string {
  if (book.pricePending || book.priceMinor <= 0) return "Price on request";
  return new Intl.NumberFormat("en-GB", {
    style: "currency",
    currency: book.currency || "GBP",
  }).format(book.priceMinor / 100);
}

export function bookShelfLabel(book: CatalogBook): string {
  if (isNotebook(book)) return "Notebook";
  return book.format === "ebook" ? "Ebook" : "Paperback";
}