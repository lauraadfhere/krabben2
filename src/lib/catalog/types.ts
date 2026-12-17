// Public (published-only) catalog shapes shared by server pages and client components.

export type PublicRef = {id: string; slug: string; name: string};

export type PublicEdition = {
  id: string;
  editionTitle: string;
  format: string;
  isbn: string;
  externalId: string;
  language: string;
  pageCount: number | null;
  trimWidth: number | null;
  trimHeight: number | null;
  dimensionUnit: string | null;
  binding: string | null;
  interiorType: string | null;
  paperType: string;
  paperColor: string;
  audioDurationMinutes: number | null;
  narrator: string;
  publicationDate: string | null;
};

export type PublicProviderLink = {
  id: string;
  providerId: string;
  providerName: string;
  providerSlug: string;
  editionId: string;
  format: string;
  territoryCode: string;
  affiliate: boolean;
  /** Either the safe `/go/:id` route or, when the provider forbids redirects, the stored destination. */
  href: string;
  direct: boolean;
  legacy?: boolean;
};

export type PublicProduct = {
  id: string;
  slug: string;
  title: string;
  subtitle: string;
  authorName: string;
  authors: PublicRef[];
  publisher: PublicRef | null;
  productType: string;
  format: string;
  formats: string[];
  interiorTypes: string[];
  bindingTypes: string[];
  description: string;
  shortDescription: string;
  richDescriptionHtml: string;
  aPlusHtml: string;
  keyFeatures: string[];
  coverUrl: string;
  coverAlt: string;
  language: string;
  learningLanguage: string;
  categories: PublicRef[];
  legacyCategories: string[];
  tags: string[];
  audience: string;
  ageMin: number | null;
  ageMax: number | null;
  readingLevel: string;
  publicationDate: string | null;
  isbn: string;
  pageCount: number | null;
  series: string;
  seriesNumber: number | null;
  editorialBadge: string;
  sponsored: boolean;
  featured: boolean;
  publishedAt: string;
  updatedAt: string;
  priceMinor: number;
  currency: string;
  localPurchase: boolean;
  seoTitle: string;
  seoDescription: string;
  editions: PublicEdition[];
  links: PublicProviderLink[];
  hasSample: boolean;
  /** Present only when approved reviews exist. */
  rating: {average: number; count: number} | null;
  isDemo?: boolean;
};

export type PublicAuthor = {
  id: string;
  slug: string;
  name: string;
  biography: string;
  biographyHtml: string;
  portraitUrl: string;
  websiteUrl: string;
  socialLinks: string[];
  seoTitle: string;
  seoDescription: string;
  updatedAt: string;
};

export type PublicPublisher = {
  id: string;
  slug: string;
  name: string;
  description: string;
  longDescription: string;
  logoUrl: string;
  websiteUrl: string;
  contactUrl: string;
  countryCode: string;
  socialLinks: string[];
  verified: boolean;
  seoTitle: string;
  seoDescription: string;
  updatedAt: string;
};

export type PublicCategory = {
  id: string;
  slug: string;
  name: string;
  kind: string;
  description: string;
  descriptionHtml: string;
  parentId: string;
  imageUrl: string;
  sortOrder: number;
  seoTitle: string;
  seoDescription: string;
  updatedAt: string;
};

export type PublicCollection = {
  id: string;
  slug: string;
  title: string;
  description: string;
  descriptionHtml: string;
  introHtml: string;
  heroImageUrl: string;
  productIds: string[];
  featured: boolean;
  sponsored: boolean;
  startsAt: string | null;
  endsAt: string | null;
  sortOrder: number;
  seoTitle: string;
  seoDescription: string;
  updatedAt: string;
};

export type PublicGuide = {
  id: string;
  slug: string;
  title: string;
  locale: string;
  excerpt: string;
  bodyHtml: string;
  heroImageUrl: string;
  authorName: string;
  productIds: string[];
  publishedAt: string;
  seoTitle: string;
  seoDescription: string;
  updatedAt: string;
};

export type CatalogSnapshot = {
  products: PublicProduct[];
  authors: PublicAuthor[];
  publishers: PublicPublisher[];
  categories: PublicCategory[];
  collections: PublicCollection[];
  guides: PublicGuide[];
  providers: Array<{id: string; slug: string; name: string; affiliate: boolean}>;
  generatedAt: string;
  status: 'ok' | 'demo' | 'unavailable';
};

export type CatalogSort = 'relevance' | 'newest' | 'updated' | 'title' | 'featured';

export type CatalogQuery = {
  q?: string;
  type?: string;
  format?: string;
  category?: string;
  language?: string;
  publisher?: string;
  author?: string;
  interior?: string;
  binding?: string;
  level?: string;
  age?: number;
  sort?: CatalogSort;
  page?: number;
  pageSize?: number;
};

export type Facet = {value: string; label: string; count: number};

export type CatalogResult = {
  items: PublicProduct[];
  total: number;
  page: number;
  pageCount: number;
  pageSize: number;
  facets: {
    type: Facet[];
    format: Facet[];
    category: Facet[];
    language: Facet[];
    publisher: Facet[];
    interior: Facet[];
    binding: Facet[];
    level: Facet[];
  };
  suggestions: string[];
};
