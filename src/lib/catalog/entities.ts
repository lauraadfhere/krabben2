// Single source of truth for the discovery catalog schema.
// Imported by the Next.js app (validation, admin forms) and by
// scripts/setup-appwrite.mjs (collections, attributes, indexes), so this file
// must stay dependency-free and use only erasable TypeScript syntax.

export type FieldType =
  | 'text'
  | 'textarea'
  | 'html'
  | 'slug'
  | 'url'
  | 'image'
  | 'email'
  | 'number'
  | 'boolean'
  | 'select'
  | 'ref'
  | 'refs'
  | 'list'
  | 'datetime';

export type RefTarget =
  | 'books'
  | 'authors'
  | 'publishers'
  | 'categories'
  | 'providers'
  | 'editions';

export type FieldDef = {
  key: string;
  type: FieldType;
  required?: boolean;
  max?: number;
  min?: number;
  float?: boolean;
  options?: readonly string[];
  ref?: RefTarget;
  maxItems?: number;
  itemPattern?: 'url' | 'domain' | 'tag';
  default?: string | number | boolean;
  table?: boolean;
  readonly?: boolean;
  secret?: boolean;
  slugFrom?: string;
};

export type IndexDef = {
  key: string;
  type: 'key' | 'unique' | 'fulltext';
  attributes: string[];
};

export type EntityKey =
  | 'authors'
  | 'publishers'
  | 'categories'
  | 'providers'
  | 'editions'
  | 'provider-links'
  | 'collections'
  | 'guides'
  | 'contact-messages'
  | 'newsletter-subscribers'
  | 'product-questions';

export type EntityDef = {
  key: EntityKey;
  collectionId: string;
  name: string;
  titleField: string;
  creatable: boolean;
  deletable: boolean;
  parentField?: 'bookId';
  orderField?: string;
  fields: FieldDef[];
  indexes: IndexDef[];
};

export const recordStatuses = ['draft', 'published'] as const;

export const bookWorkflowStatuses = [
  'draft',
  'pending_review',
  'approved',
  'published',
  'rejected',
  'archived'
] as const;

export const productTypes = [
  'ebook',
  'audiobook',
  'printed-book',
  'notebook',
  'journal',
  'planner',
  'workbook',
  'activity-book',
  'coloring-book',
  'sketchbook',
  'logbook',
  'educational-resource',
  'other'
] as const;

export const editionFormats = [
  'ebook',
  'audiobook',
  'paperback',
  'hardcover',
  'spiral',
  'board-book',
  'other'
] as const;

export const interiorTypes = [
  'lined',
  'dotted',
  'grid',
  'blank',
  'guided',
  'activity',
  'illustrated',
  'text',
  'other'
] as const;

export const bindings = [
  'paperback',
  'hardcover',
  'spiral',
  'saddle-stitch',
  'digital',
  'other'
] as const;

export const readingLevels = [
  'early-reader',
  'beginner',
  'intermediate',
  'advanced',
  'all-levels'
] as const;

export const linkStatuses = [
  'active',
  'needs_review',
  'broken',
  'unavailable',
  'expired',
  'disabled'
] as const;

export const analyticsEventTypes = [
  'product_view',
  'outbound_click',
  'search',
  'newsletter_signup',
  'guide_view',
  'experience_rating',
  'sample_open'
] as const;

export const samplePermissions = ['none', 'publisher-authorized', 'licensed', 'owned', 'public-domain'] as const;
export const sampleFileTypes = ['pdf', 'epub'] as const;

const seoFields: FieldDef[] = [
  {key: 'seoTitle', type: 'text', max: 70},
  {key: 'seoDescription', type: 'textarea', max: 170}
];

const statusField: FieldDef = {
  key: 'status',
  type: 'select',
  options: recordStatuses,
  required: true,
  default: 'draft',
  table: true
};

const sortOrderField: FieldDef = {key: 'sortOrder', type: 'number', min: 0, max: 100000, default: 0};

export const catalogEntities: Record<EntityKey, EntityDef> = {
  authors: {
    key: 'authors',
    collectionId: 'authors',
    name: 'Authors',
    titleField: 'name',
    creatable: true,
    deletable: true,
    orderField: 'name',
    fields: [
      {key: 'name', type: 'text', required: true, max: 160, table: true},
      {key: 'slug', type: 'slug', required: true, max: 160, slugFrom: 'name', table: true},
      {key: 'biography', type: 'html', max: 20000},
      {key: 'portraitUrl', type: 'image'},
      {key: 'websiteUrl', type: 'url'},
      {key: 'socialLinks', type: 'list', maxItems: 6, itemPattern: 'url', max: 2048},
      statusField,
      ...seoFields
    ],
    indexes: [
      {key: 'authors_slug_unique', type: 'unique', attributes: ['slug']},
      {key: 'authors_status', type: 'key', attributes: ['status']}
    ]
  },
  publishers: {
    key: 'publishers',
    collectionId: 'publishers',
    name: 'Publishers',
    titleField: 'name',
    creatable: true,
    deletable: true,
    orderField: 'name',
    fields: [
      {key: 'name', type: 'text', required: true, max: 200, table: true},
      {key: 'slug', type: 'slug', required: true, max: 160, slugFrom: 'name', table: true},
      {key: 'description', type: 'textarea', max: 1000},
      {key: 'longDescription', type: 'html', max: 20000},
      {key: 'logoUrl', type: 'image'},
      {key: 'websiteUrl', type: 'url'},
      {key: 'contactUrl', type: 'url'},
      {key: 'countryCode', type: 'text', max: 2},
      {key: 'socialLinks', type: 'list', maxItems: 6, itemPattern: 'url', max: 2048},
      {
        key: 'verificationStatus',
        type: 'select',
        options: ['unverified', 'pending', 'verified'],
        required: true,
        default: 'unverified',
        table: true
      },
      statusField,
      ...seoFields
    ],
    indexes: [
      {key: 'publishers_slug_unique', type: 'unique', attributes: ['slug']},
      {key: 'publishers_status', type: 'key', attributes: ['status']}
    ]
  },
  categories: {
    key: 'categories',
    collectionId: 'categories',
    name: 'Categories',
    titleField: 'name',
    creatable: true,
    deletable: true,
    orderField: 'sortOrder',
    fields: [
      {key: 'name', type: 'text', required: true, max: 120, table: true},
      {key: 'slug', type: 'slug', required: true, max: 120, slugFrom: 'name', table: true},
      {
        key: 'kind',
        type: 'select',
        options: ['subject', 'notebook-use', 'audience'],
        required: true,
        default: 'subject',
        table: true
      },
      {key: 'description', type: 'html', max: 20000},
      {key: 'parentId', type: 'ref', ref: 'categories'},
      {key: 'imageUrl', type: 'image'},
      sortOrderField,
      statusField,
      ...seoFields
    ],
    indexes: [
      {key: 'categories_slug_unique', type: 'unique', attributes: ['slug']},
      {key: 'categories_parent_sort', type: 'key', attributes: ['parentId', 'sortOrder']},
      {key: 'categories_status', type: 'key', attributes: ['status']}
    ]
  },
  providers: {
    key: 'providers',
    collectionId: 'providers',
    name: 'Providers',
    titleField: 'name',
    creatable: true,
    deletable: true,
    orderField: 'sortOrder',
    fields: [
      {key: 'name', type: 'text', required: true, max: 120, table: true},
      {key: 'slug', type: 'slug', required: true, max: 80, slugFrom: 'name', table: true},
      {key: 'websiteUrl', type: 'url', required: true},
      {key: 'allowedDomains', type: 'list', required: true, maxItems: 20, itemPattern: 'domain', max: 253},
      {
        key: 'affiliateProgramStatus',
        type: 'select',
        options: ['none', 'applied', 'approved', 'suspended'],
        required: true,
        default: 'none',
        table: true
      },
      {key: 'redirectAllowed', type: 'boolean', default: true},
      {key: 'priceDataPermitted', type: 'boolean', default: false},
      {key: 'linkGuidance', type: 'textarea', max: 2000},
      {key: 'termsReviewedAt', type: 'datetime'},
      {key: 'notes', type: 'textarea', max: 2000},
      sortOrderField,
      {
        key: 'status',
        type: 'select',
        options: ['active', 'inactive'],
        required: true,
        default: 'active',
        table: true
      }
    ],
    indexes: [
      {key: 'providers_slug_unique', type: 'unique', attributes: ['slug']},
      {key: 'providers_status', type: 'key', attributes: ['status']}
    ]
  },
  editions: {
    key: 'editions',
    collectionId: 'editions',
    name: 'Editions',
    titleField: 'editionTitle',
    creatable: true,
    deletable: true,
    parentField: 'bookId',
    orderField: 'sortOrder',
    fields: [
      {key: 'bookId', type: 'ref', ref: 'books', required: true},
      {key: 'editionTitle', type: 'text', max: 200, table: true},
      {key: 'format', type: 'select', options: editionFormats, required: true, default: 'ebook', table: true},
      {key: 'isbn', type: 'text', max: 17, table: true},
      {key: 'externalId', type: 'text', max: 40},
      {key: 'language', type: 'text', max: 16},
      {key: 'pageCount', type: 'number', min: 1, max: 100000},
      {key: 'trimWidth', type: 'number', float: true, min: 0, max: 2000},
      {key: 'trimHeight', type: 'number', float: true, min: 0, max: 2000},
      {key: 'dimensionUnit', type: 'select', options: ['in', 'cm', 'mm']},
      {key: 'binding', type: 'select', options: bindings},
      {key: 'interiorType', type: 'select', options: interiorTypes},
      {key: 'paperType', type: 'text', max: 80},
      {key: 'paperColor', type: 'text', max: 40},
      {key: 'audioDurationMinutes', type: 'number', min: 1, max: 100000},
      {key: 'narrator', type: 'text', max: 160},
      {key: 'publicationDate', type: 'datetime'},
      sortOrderField,
      statusField
    ],
    indexes: [
      {key: 'editions_book_format', type: 'key', attributes: ['bookId', 'format']},
      {key: 'editions_isbn', type: 'key', attributes: ['isbn']},
      {key: 'editions_external_id', type: 'key', attributes: ['externalId']}
    ]
  },
  'provider-links': {
    key: 'provider-links',
    collectionId: 'provider-links',
    name: 'Provider links',
    titleField: 'destinationUrl',
    creatable: true,
    deletable: true,
    parentField: 'bookId',
    orderField: 'sortOrder',
    fields: [
      {key: 'bookId', type: 'ref', ref: 'books', required: true},
      {key: 'editionId', type: 'ref', ref: 'editions', table: true},
      {key: 'providerId', type: 'ref', ref: 'providers', required: true, table: true},
      {key: 'destinationUrl', type: 'url', required: true, table: true},
      {key: 'territoryCode', type: 'text', max: 3, default: 'WW', table: true},
      {key: 'affiliateEnabled', type: 'boolean', default: false},
      {key: 'trackingReference', type: 'text', max: 120},
      {key: 'linkStatus', type: 'select', options: linkStatuses, required: true, default: 'active', table: true},
      {key: 'lastCheckedAt', type: 'datetime', readonly: true},
      {key: 'lastCheckResult', type: 'text', max: 120, readonly: true},
      {key: 'source', type: 'text', max: 120},
      {key: 'notes', type: 'textarea', max: 1000},
      sortOrderField
    ],
    indexes: [
      {
        key: 'links_route_unique',
        type: 'unique',
        attributes: ['bookId', 'editionId', 'providerId', 'territoryCode']
      },
      {key: 'links_book', type: 'key', attributes: ['bookId']},
      {key: 'links_provider', type: 'key', attributes: ['providerId']},
      {key: 'links_status', type: 'key', attributes: ['linkStatus']}
    ]
  },
  collections: {
    key: 'collections',
    collectionId: 'curated-collections',
    name: 'Collections',
    titleField: 'title',
    creatable: true,
    deletable: true,
    orderField: 'sortOrder',
    fields: [
      {key: 'title', type: 'text', required: true, max: 200, table: true},
      {key: 'slug', type: 'slug', required: true, max: 160, slugFrom: 'title', table: true},
      {key: 'description', type: 'html', max: 20000},
      {key: 'introHtml', type: 'html', max: 20000},
      {key: 'heroImageUrl', type: 'image'},
      {key: 'bookIds', type: 'refs', ref: 'books', maxItems: 60},
      {key: 'featured', type: 'boolean', default: false, table: true},
      {key: 'sponsored', type: 'boolean', default: false},
      {key: 'startsAt', type: 'datetime'},
      {key: 'endsAt', type: 'datetime'},
      sortOrderField,
      statusField,
      ...seoFields
    ],
    indexes: [
      {key: 'collections_slug_unique', type: 'unique', attributes: ['slug']},
      {key: 'collections_status_featured', type: 'key', attributes: ['status', 'featured']}
    ]
  },
  guides: {
    key: 'guides',
    collectionId: 'guides',
    name: 'Guides',
    titleField: 'title',
    creatable: true,
    deletable: true,
    orderField: 'publishedAt',
    fields: [
      {key: 'title', type: 'text', required: true, max: 200, table: true},
      {key: 'slug', type: 'slug', required: true, max: 160, slugFrom: 'title', table: true},
      {key: 'locale', type: 'select', options: ['en', 'fr', 'ar'], required: true, default: 'en', table: true},
      {key: 'excerpt', type: 'textarea', max: 500},
      {key: 'bodyHtml', type: 'html', required: true, max: 100000},
      {key: 'heroImageUrl', type: 'image'},
      {key: 'authorName', type: 'text', max: 160},
      {key: 'bookIds', type: 'refs', ref: 'books', maxItems: 24},
      {key: 'publishedAt', type: 'datetime', table: true},
      statusField,
      ...seoFields
    ],
    indexes: [
      {key: 'guides_slug_unique', type: 'unique', attributes: ['slug']},
      {key: 'guides_status_published', type: 'key', attributes: ['status', 'publishedAt']}
    ]
  },
  'contact-messages': {
    key: 'contact-messages',
    collectionId: 'contact-messages',
    name: 'Inbox',
    titleField: 'name',
    creatable: false,
    deletable: true,
    fields: [
      {key: 'name', type: 'text', required: true, max: 160, readonly: true, table: true},
      {key: 'email', type: 'email', required: true, readonly: true, table: true},
      {
        key: 'topic',
        type: 'select',
        options: ['general', 'correction', 'takedown', 'publisher-claim', 'privacy', 'partnership'],
        required: true,
        default: 'general',
        readonly: true,
        table: true
      },
      {key: 'message', type: 'textarea', required: true, max: 5000, readonly: true},
      {key: 'pageUrl', type: 'url', readonly: true},
      {key: 'organization', type: 'text', max: 200, readonly: true},
      {key: 'locale', type: 'text', max: 8, readonly: true},
      {
        key: 'status',
        type: 'select',
        options: ['new', 'in-review', 'resolved', 'rejected'],
        required: true,
        default: 'new',
        table: true
      },
      {key: 'adminNotes', type: 'textarea', max: 2000}
    ],
    indexes: [
      {key: 'contact_status', type: 'key', attributes: ['status']},
      {key: 'contact_topic', type: 'key', attributes: ['topic']}
    ]
  },
  'newsletter-subscribers': {
    key: 'newsletter-subscribers',
    collectionId: 'newsletter-subscribers',
    name: 'Newsletter',
    titleField: 'email',
    creatable: false,
    deletable: true,
    fields: [
      {key: 'email', type: 'email', required: true, readonly: true, table: true},
      {
        key: 'status',
        type: 'select',
        options: ['subscribed', 'unsubscribed'],
        required: true,
        default: 'subscribed',
        table: true
      },
      {key: 'locale', type: 'text', max: 8, readonly: true, table: true},
      {key: 'source', type: 'text', max: 60, readonly: true},
      {key: 'consentAt', type: 'datetime', readonly: true, table: true},
      {key: 'unsubscribedAt', type: 'datetime', readonly: true},
      {key: 'unsubscribeToken', type: 'text', max: 64, readonly: true, secret: true}
    ],
    indexes: [
      {key: 'newsletter_email_unique', type: 'unique', attributes: ['email']},
      {key: 'newsletter_token_unique', type: 'unique', attributes: ['unsubscribeToken']},
      {key: 'newsletter_status', type: 'key', attributes: ['status']}
    ]
  },
  'product-questions': {
    key: 'product-questions',
    collectionId: 'product-questions',
    name: 'Questions',
    titleField: 'question',
    creatable: false,
    deletable: true,
    fields: [
      {key: 'bookId', type: 'ref', ref: 'books', required: true, readonly: true, table: true},
      {key: 'question', type: 'html', required: true, max: 8000, readonly: true, table: true},
      {key: 'askerName', type: 'text', max: 80, readonly: true, table: true},
      {key: 'customerId', type: 'text', max: 36, readonly: true, secret: true},
      {
        key: 'status',
        type: 'select',
        options: ['pending', 'approved', 'rejected'],
        required: true,
        default: 'pending',
        table: true
      },
      {key: 'answer', type: 'html', max: 20000},
      {key: 'answeredBy', type: 'text', max: 160},
      {key: 'answeredAt', type: 'datetime', readonly: true},
      {key: 'helpfulCount', type: 'number', min: 0, max: 1000000, readonly: true}
    ],
    indexes: [
      {key: 'questions_book_status', type: 'key', attributes: ['bookId', 'status']},
      {key: 'questions_status', type: 'key', attributes: ['status']}
    ]
  }
};

// Discovery metadata stored directly on the existing `books` collection.
// `sampleHtml` is a rights-cleared preview; it is only shown when
// `samplePermission` records an authorization other than `none`.
export const bookDiscoveryFields: FieldDef[] = [
  {key: 'subtitle', type: 'text', max: 256},
  {key: 'productType', type: 'select', options: productTypes},
  {key: 'shortDescription', type: 'textarea', max: 300},
  {key: 'keyFeatures', type: 'list', maxItems: 10, max: 200},
  {key: 'audience', type: 'text', max: 160},
  {key: 'ageMin', type: 'number', min: 0, max: 120},
  {key: 'ageMax', type: 'number', min: 0, max: 120},
  {key: 'readingLevel', type: 'select', options: readingLevels},
  {key: 'learningLanguage', type: 'text', max: 16},
  {key: 'publicationDate', type: 'datetime'},
  {key: 'publisherId', type: 'ref', ref: 'publishers'},
  {key: 'authorIds', type: 'refs', ref: 'authors', maxItems: 10},
  {key: 'categoryIds', type: 'refs', ref: 'categories', maxItems: 12},
  {key: 'tags', type: 'list', maxItems: 20, itemPattern: 'tag', max: 40},
  {key: 'series', type: 'text', max: 160},
  {key: 'seriesNumber', type: 'number', min: 0, max: 10000},
  {
    key: 'editorialBadge',
    type: 'select',
    options: ['none', 'editors-pick', 'new', 'staff-favourite']
  },
  {key: 'sponsored', type: 'boolean', default: false},
  {key: 'coverAlt', type: 'text', max: 300},
  {
    key: 'rightsStatus',
    type: 'select',
    options: ['unknown', 'publisher-provided', 'licensed', 'owned', 'public-domain']
  },
  {key: 'rightsSource', type: 'text', max: 200},
  {key: 'scheduledPublishAt', type: 'datetime'},
  {key: 'samplePermission', type: 'select', options: samplePermissions},
  {key: 'sampleHtml', type: 'html', max: 100000},
  {key: 'sampleFileId', type: 'text', max: 36},
  {key: 'sampleFileType', type: 'select', options: sampleFileTypes},
  ...seoFields,
  // Maintained by the server, never edited directly.
  {key: 'publishedAt', type: 'datetime', readonly: true},
  {key: 'lastReviewedAt', type: 'datetime', readonly: true},
  {key: 'editionFormats', type: 'list', maxItems: 20, max: 20, readonly: true},
  {key: 'interiorTypes', type: 'list', maxItems: 20, max: 20, readonly: true},
  {key: 'bindingTypes', type: 'list', maxItems: 20, max: 20, readonly: true}
];

export const bookDiscoveryIndexes: IndexDef[] = [
  {key: 'books_status_published', type: 'key', attributes: ['status', 'publishedAt']},
  {key: 'books_type_status', type: 'key', attributes: ['productType', 'status']},
  {key: 'books_publisher', type: 'key', attributes: ['publisherId']},
  {key: 'books_isbn', type: 'key', attributes: ['isbn']}
];

// Append-only operational collections that are not edited through the admin forms.
export const systemCollections: Array<{
  collectionId: string;
  name: string;
  fields: FieldDef[];
  indexes: IndexDef[];
}> = [
  {
    collectionId: 'analytics-events',
    name: 'Analytics events',
    fields: [
      {key: 'type', type: 'select', options: analyticsEventTypes, required: true},
      {key: 'bookId', type: 'text', max: 36},
      {key: 'editionId', type: 'text', max: 36},
      {key: 'providerId', type: 'text', max: 36},
      {key: 'providerLinkId', type: 'text', max: 36},
      {key: 'entityId', type: 'text', max: 36},
      {key: 'query', type: 'text', max: 120},
      {key: 'resultCount', type: 'number', min: 0, max: 1000000},
      {
        key: 'referrerCategory',
        type: 'select',
        options: ['direct', 'search', 'social', 'internal', 'other']
      },
      {key: 'consentState', type: 'select', options: ['granted', 'not-required', 'unknown']},
      {key: 'occurredAt', type: 'datetime', required: true}
    ],
    indexes: [
      {key: 'events_type_time', type: 'key', attributes: ['type', 'occurredAt']},
      {key: 'events_book', type: 'key', attributes: ['bookId']},
      {key: 'events_provider_time', type: 'key', attributes: ['providerId', 'occurredAt']}
    ]
  },
  {
    collectionId: 'audit-logs',
    name: 'Audit logs',
    fields: [
      {key: 'actorId', type: 'text', max: 36, required: true},
      {key: 'actorName', type: 'text', max: 160},
      {key: 'action', type: 'text', max: 40, required: true},
      {key: 'entityType', type: 'text', max: 40, required: true},
      {key: 'entityId', type: 'text', max: 36, required: true},
      {key: 'beforeData', type: 'html', max: 20000},
      {key: 'afterData', type: 'html', max: 20000},
      {key: 'requestId', type: 'text', max: 64},
      {key: 'occurredAt', type: 'datetime', required: true}
    ],
    indexes: [
      {key: 'audit_entity', type: 'key', attributes: ['entityType', 'entityId']},
      {key: 'audit_time', type: 'key', attributes: ['occurredAt']}
    ]
  }
];

export const entityKeys = Object.keys(catalogEntities) as EntityKey[];

export function isEntityKey(value: string): value is EntityKey {
  return Object.prototype.hasOwnProperty.call(catalogEntities, value);
}

export const refCollectionIds: Record<RefTarget, string> = {
  books: 'books',
  authors: catalogEntities.authors.collectionId,
  publishers: catalogEntities.publishers.collectionId,
  categories: catalogEntities.categories.collectionId,
  providers: catalogEntities.providers.collectionId,
  editions: catalogEntities.editions.collectionId
};
