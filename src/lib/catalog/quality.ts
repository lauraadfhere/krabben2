// Catalog completeness and publish-readiness rules (client-safe).

export type QualityInput = {
  title?: string;
  description?: string;
  format?: string;
  productType?: string | null;
  coverUrl?: string;
  coverFileId?: string;
  coverAlt?: string;
  priceMinor?: number;
  categoryIds?: string[];
  categories?: string[];
  authorIds?: string[];
  publisherId?: string;
  language?: string;
  rightsStatus?: string | null;
  seoDescription?: string;
  shortDescription?: string;
};

export type QualityReport = {
  score: number;
  blocking: string[];
  warnings: string[];
};

/**
 * `blocking` issues prevent publication (spec: a product needs a clear format
 * and a valid destination or local sale). `warnings` lower the completeness
 * score and appear in the catalog completeness report.
 */
export function assessListing(
  book: QualityInput,
  {activeLinkCount, editionCount}: {activeLinkCount: number; editionCount: number}
): QualityReport {
  const blocking: string[] = [];
  const warnings: string[] = [];

  if (!book.title?.trim()) blocking.push('title');
  if (!book.description?.trim()) blocking.push('description');
  if (!book.format && !book.productType) blocking.push('format');
  if (activeLinkCount === 0 && !(book.priceMinor && book.priceMinor > 0)) blocking.push('destination');

  if (!book.coverUrl && !book.coverFileId) warnings.push('cover');
  if ((book.coverUrl || book.coverFileId) && !book.coverAlt?.trim()) warnings.push('coverAlt');
  if (!book.productType) warnings.push('productType');
  if (!book.categoryIds?.length && !book.categories?.length) warnings.push('category');
  if (!book.authorIds?.length) warnings.push('authorProfile');
  if (!book.publisherId) warnings.push('publisher');
  if (!book.language) warnings.push('language');
  if (!book.rightsStatus || book.rightsStatus === 'unknown') warnings.push('rights');
  if (!book.shortDescription?.trim()) warnings.push('shortDescription');
  if (!book.seoDescription?.trim()) warnings.push('seo');
  if (editionCount === 0) warnings.push('editions');

  const checks = 4 + 11;
  const score = Math.round(((checks - blocking.length - warnings.length) / checks) * 100);
  return {score: Math.max(0, score), blocking, warnings};
}
