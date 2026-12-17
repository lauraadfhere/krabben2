import type {Models} from 'node-appwrite';

export type BookFormat = 'ebook' | 'paperback';
export type BookStatus =
  | 'draft'
  | 'pending_review'
  | 'approved'
  | 'published'
  | 'rejected'
  | 'archived';
export type OrderStatus =
  | 'pending'
  | 'paid'
  | 'processing'
  | 'shipped'
  | 'fulfilled'
  | 'cancelled'
  | 'refunded';
export type ReviewStatus = 'pending' | 'approved' | 'rejected';
export type BookGroupKind = 'bundle' | 'series';
export type BookGroupStatus = 'draft' | 'published';

export type RetailerLink = {
  label: string;
  url: string;
};

export type BookDocument = Models.Document & {
  slug: string;
  title: string;
  author: string;
  format: BookFormat;
  description: string;
  richDescriptionHtml?: string;
  aPlusHtml?: string;
  coverFileId: string;
  coverUrl?: string;
  ebookFileId: string;
  priceMinor: number;
  currency: string;
  isbn?: string;
  pageCount?: number;
  videoUrl?: string;
  language: string;
  categories: string[];
  retailerLinks?: string[];
  galleryFileIds?: string[];
  stockQuantity: number;
  status: BookStatus;
  featured: boolean;
  createdBy: string;
  subtitle?: string;
  productType?: string | null;
  shortDescription?: string;
  keyFeatures?: string[];
  audience?: string;
  ageMin?: number | null;
  ageMax?: number | null;
  readingLevel?: string | null;
  learningLanguage?: string;
  publicationDate?: string | null;
  publisherId?: string;
  authorIds?: string[];
  categoryIds?: string[];
  tags?: string[];
  series?: string;
  seriesNumber?: number | null;
  editorialBadge?: string | null;
  sponsored?: boolean;
  coverAlt?: string;
  rightsStatus?: string | null;
  rightsSource?: string;
  scheduledPublishAt?: string | null;
  seoTitle?: string;
  seoDescription?: string;
  publishedAt?: string | null;
  lastReviewedAt?: string | null;
  editionFormats?: string[];
  interiorTypes?: string[];
  bindingTypes?: string[];
  samplePermission?: string | null;
  sampleHtml?: string;
  sampleFileId?: string;
  sampleFileType?: 'pdf' | 'epub' | null;
};

export type BookReviewDocument = Models.Document & {
  bookId: string;
  customerId: string;
  customerName: string;
  rating: number;
  title: string;
  body: string;
  status: ReviewStatus;
};

export type BookGroupDocument = Models.Document & {
  name: string;
  kind: BookGroupKind;
  description: string;
  contentHtml?: string;
  coverUrl?: string;
  videoUrl?: string;
  bookIds: string[];
  status: BookGroupStatus;
  createdBy: string;
};

export type CatalogBook = Pick<
  BookDocument,
  | '$id'
  | 'title'
  | 'author'
  | 'format'
  | 'description'
  | 'richDescriptionHtml'
  | 'aPlusHtml'
  | 'coverFileId'
  | 'priceMinor'
  | 'currency'
  | 'stockQuantity'
  | 'categories'
> & {
  isbn?: string;
  pageCount?: number;
  videoUrl?: string;
  retailerLinks?: RetailerLink[];
  galleryFileIds?: string[];
  coverUrl?: string;
  pricePending?: boolean;
  featured?: boolean;
  isDemo?: boolean;
  ratingAverage?: number;
  ratingCount?: number;
};

export type PublicBookReview = Pick<
  BookReviewDocument,
  '$id' | '$createdAt' | 'customerName' | 'rating' | 'title' | 'body'
>;

export type PublicBookGroup = Pick<
  BookGroupDocument,
  '$id' | 'name' | 'kind' | 'description' | 'coverUrl'
> & {
  books: Array<Pick<CatalogBook, '$id' | 'title' | 'author'>>;
};

export function normalizeRetailerLinks(input: unknown): string[] | null {
  if (!Array.isArray(input) || input.length > 8) return null;

  const links: string[] = [];
  for (const entry of input) {
    if (!entry || typeof entry !== 'object') return null;
    const link = entry as {label?: unknown; url?: unknown};
    const label = typeof link.label === 'string' ? link.label.trim() : '';
    const rawUrl = typeof link.url === 'string' ? link.url.trim() : '';
    if (!label || label.length > 60 || rawUrl.length > 2048) return null;

    try {
      const url = new URL(rawUrl);
      if (url.protocol !== 'https:' || url.username || url.password) return null;
      links.push(`${label}|${url.toString()}`);
    } catch {
      return null;
    }
  }
  return links;
}

export function normalizeGalleryFileIds(input: unknown): string[] | null {
  if (!Array.isArray(input) || input.length > 8) return null;

  const fileIds: string[] = [];
  for (const value of input) {
    if (
      typeof value !== 'string' ||
      !/^[a-zA-Z0-9._-]{1,36}$/.test(value) ||
      fileIds.includes(value)
    ) {
      return null;
    }
    fileIds.push(value);
  }
  return fileIds;
}

export function normalizeBookVideoUrl(input: unknown): string | null {
  if (input === undefined || input === null) return '';
  if (typeof input !== 'string' || input.length > 2048) return null;
  const value = input.trim();
  if (!value) return '';

  try {
    const url = new URL(value);
    if (
      url.protocol !== 'https:' ||
      url.username ||
      url.password ||
      !/\.(mp4|webm|ogv|ogg)$/i.test(url.pathname)
    ) {
      return null;
    }
    return url.toString();
  } catch {
    return null;
  }
}

export function parseRetailerLinks(input: unknown): RetailerLink[] {
  if (!Array.isArray(input)) return [];

  return input.flatMap((entry) => {
    if (typeof entry !== 'string') return [];
    const separator = entry.indexOf('|');
    if (separator < 1) return [];
    const label = entry.slice(0, separator).trim();
    const rawUrl = entry.slice(separator + 1).trim();
    if (!label || label.length > 60) return [];

    try {
      const url = new URL(rawUrl);
      if (url.protocol !== 'https:' || url.username || url.password) return [];
      return [{label, url: url.toString()}];
    } catch {
      return [];
    }
  });
}

export function parseRetailerLinkLines(value: string): RetailerLink[] {
  return value.split(/\r?\n/).flatMap((line) => {
    const text = line.trim();
    if (!text) return [];
    const separator = text.indexOf('|');
    if (separator < 1) return [{label: '', url: text}];
    return [{
      label: text.slice(0, separator).trim(),
      url: text.slice(separator + 1).trim()
    }];
  });
}

export type OrderDocument = Models.Document & {
  customerId: string;
  customerEmail: string;
  orderNumber: string;
  status: OrderStatus;
  subtotalMinor: number;
  shippingMinor: number;
  totalMinor: number;
  currency: string;
};

export function coverImageUrl(
  fileId: string,
  endpoint: string,
  projectId: string,
  bucketId: string
): string {
  return `${endpoint}/storage/buckets/${encodeURIComponent(bucketId)}/files/${encodeURIComponent(fileId)}/view?project=${encodeURIComponent(projectId)}`;
}

export function normalizeCloudinaryImageUrl(input: unknown): string | null {
  if (input === undefined || input === null || input === '') return '';
  if (typeof input !== 'string' || input.length > 2048) return null;

  try {
    const url = new URL(input);
    if (
      url.protocol !== 'https:' ||
      url.hostname !== 'res.cloudinary.com' ||
      url.username ||
      url.password ||
      !url.pathname.includes('/image/upload/')
    ) {
      return null;
    }
    return url.toString();
  } catch {
    return null;
  }
}
