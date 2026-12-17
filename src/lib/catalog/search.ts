import type {
  CatalogQuery,
  CatalogResult,
  CatalogSnapshot,
  CatalogSort,
  Facet,
  PublicProduct
} from '@/lib/catalog/types';

export const CATALOG_PAGE_SIZE = 24;

export function normalizeText(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLocaleLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim();
}

function editDistanceWithin(a: string, b: string, max: number): boolean {
  if (Math.abs(a.length - b.length) > max) return false;
  let previous = Array.from({length: b.length + 1}, (_, index) => index);
  for (let i = 1; i <= a.length; i++) {
    const current = [i];
    let rowMin = i;
    for (let j = 1; j <= b.length; j++) {
      current[j] = Math.min(
        previous[j] + 1,
        current[j - 1] + 1,
        previous[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)
      );
      rowMin = Math.min(rowMin, current[j]);
    }
    if (rowMin > max) return false;
    previous = current;
  }
  return previous[b.length] <= max;
}

type Indexed = {
  product: PublicProduct;
  title: string;
  people: string;
  meta: string;
  body: string;
  identifiers: string[];
  words: string[];
};

function indexProduct(product: PublicProduct): Indexed {
  const title = normalizeText(`${product.title} ${product.subtitle}`);
  const people = normalizeText([
    product.authorName,
    ...product.authors.map((author) => author.name),
    product.publisher?.name ?? ''
  ].join(' '));
  const meta = normalizeText([
    product.series,
    product.productType,
    product.language,
    product.learningLanguage,
    ...product.formats,
    ...product.tags,
    ...product.categories.map((category) => category.name),
    ...product.legacyCategories
  ].join(' '));
  const body = normalizeText(`${product.shortDescription} ${product.description} ${product.keyFeatures.join(' ')}`);
  const identifiers = [product.isbn, ...product.editions.flatMap((edition) => [edition.isbn, edition.externalId])]
    .filter(Boolean)
    .map((value) => value.replace(/[\s-]/g, '').toLowerCase());
  const words = [...new Set(`${title} ${people} ${meta}`.split(' ').filter((word) => word.length > 2))];
  return {product, title, people, meta, body, identifiers, words};
}

/**
 * Relevance scoring: exact identifiers and titles rank highest, then partial
 * title, people, metadata and body matches. Each query token must match
 * somewhere, with a small edit-distance tolerance for typos.
 */
function score(entry: Indexed, query: string, tokens: string[]): number {
  const compact = query.replace(/\s/g, '');
  if (entry.identifiers.includes(compact)) return 1000;

  let total = 0;
  if (entry.title === query) total += 200;
  else if (entry.title.startsWith(query)) total += 120;
  else if (entry.title.includes(query)) total += 80;

  for (const token of tokens) {
    let tokenScore = 0;
    if (entry.title.includes(token)) tokenScore = 30;
    else if (entry.people.includes(token)) tokenScore = 20;
    else if (entry.meta.includes(token)) tokenScore = 12;
    else if (entry.body.includes(token)) tokenScore = 4;
    else if (token.length >= 4) {
      const tolerance = token.length >= 8 ? 2 : 1;
      if (entry.words.some((word) => editDistanceWithin(token, word, tolerance))) tokenScore = 6;
    }
    if (tokenScore === 0) return 0;
    total += tokenScore;
  }
  return total;
}

function matchesFilters(product: PublicProduct, query: CatalogQuery, skip?: keyof CatalogQuery): boolean {
  const check = (key: keyof CatalogQuery, predicate: () => boolean) =>
    skip === key || !query[key] || predicate();
  return check('type', () => product.productType === query.type) &&
    check('format', () => product.formats.includes(query.format!)) &&
    check('category', () =>
      product.categories.some((category) => category.slug === query.category) ||
      product.legacyCategories.includes(query.category!)) &&
    check('language', () => product.language === query.language || product.learningLanguage === query.language) &&
    check('publisher', () => product.publisher?.slug === query.publisher) &&
    check('author', () => product.authors.some((author) => author.slug === query.author)) &&
    check('interior', () => product.interiorTypes.includes(query.interior!)) &&
    check('binding', () => product.bindingTypes.includes(query.binding!)) &&
    check('level', () => product.readingLevel === query.level) &&
    check('age', () =>
      (product.ageMin === null || product.ageMin <= query.age!) &&
      (product.ageMax === null || product.ageMax >= query.age!) &&
      (product.ageMin !== null || product.ageMax !== null));
}

function countFacet(
  products: PublicProduct[],
  values: (product: PublicProduct) => string[],
  label: (value: string) => string = (value) => value
): Facet[] {
  const counts = new Map<string, number>();
  for (const product of products) {
    for (const value of new Set(values(product).filter(Boolean))) {
      counts.set(value, (counts.get(value) ?? 0) + 1);
    }
  }
  return [...counts.entries()]
    .map(([value, count]) => ({value, label: label(value), count}))
    .sort((a, b) => b.count - a.count || a.label.localeCompare(b.label));
}

function sortProducts(entries: Array<{product: PublicProduct; score: number}>, sort: CatalogSort) {
  const byDate = (key: 'publishedAt' | 'updatedAt') =>
    (a: {product: PublicProduct}, b: {product: PublicProduct}) =>
      b.product[key].localeCompare(a.product[key]);
  switch (sort) {
    case 'relevance':
      return entries.sort((a, b) => b.score - a.score || byDate('publishedAt')(a, b));
    case 'updated':
      return entries.sort(byDate('updatedAt'));
    case 'title':
      return entries.sort((a, b) => a.product.title.localeCompare(b.product.title));
    case 'featured':
      return entries.sort((a, b) =>
        Number(b.product.featured || b.product.editorialBadge === 'editors-pick') -
        Number(a.product.featured || a.product.editorialBadge === 'editors-pick') ||
        byDate('publishedAt')(a, b));
    default:
      return entries.sort(byDate('publishedAt'));
  }
}

export function queryCatalog(snapshot: CatalogSnapshot, query: CatalogQuery): CatalogResult {
  const q = normalizeText(query.q ?? '').slice(0, 100);
  const tokens = q.split(' ').filter(Boolean).slice(0, 8);
  const scored = snapshot.products
    .map((product) => {
      if (!q) return {product, score: 1};
      return {product, score: score(indexProduct(product), q, tokens)};
    })
    .filter((entry) => entry.score > 0);

  const textMatches = scored.map((entry) => entry.product);
  const facetBase = (skip: keyof CatalogQuery) => textMatches.filter((product) => matchesFilters(product, query, skip));
  const categoryNames = new Map(snapshot.categories.map((category) => [category.slug, category.name]));
  const publisherNames = new Map(snapshot.publishers.map((publisher) => [publisher.slug, publisher.name]));

  const filtered = scored.filter((entry) => matchesFilters(entry.product, query));
  const sort = query.sort ?? (q ? 'relevance' : 'featured');
  sortProducts(filtered, sort === 'relevance' && !q ? 'featured' : sort);

  const pageSize = Math.min(Math.max(query.pageSize ?? CATALOG_PAGE_SIZE, 1), 100);
  const pageCount = Math.max(1, Math.ceil(filtered.length / pageSize));
  const page = Math.min(Math.max(query.page ?? 1, 1), pageCount);

  const suggestions = filtered.length === 0 && q
    ? snapshot.categories.slice(0, 6).map((category) => category.slug)
    : [];

  return {
    items: filtered.slice((page - 1) * pageSize, page * pageSize).map((entry) => entry.product),
    total: filtered.length,
    page,
    pageCount,
    pageSize,
    facets: {
      type: countFacet(facetBase('type'), (product) => [product.productType]),
      format: countFacet(facetBase('format'), (product) => product.formats),
      category: countFacet(
        facetBase('category'),
        (product) => product.categories.map((category) => category.slug),
        (slug) => categoryNames.get(slug) ?? slug
      ),
      language: countFacet(facetBase('language'), (product) => [product.language]),
      publisher: countFacet(
        facetBase('publisher'),
        (product) => (product.publisher ? [product.publisher.slug] : []),
        (slug) => publisherNames.get(slug) ?? slug
      ),
      interior: countFacet(facetBase('interior'), (product) => product.interiorTypes),
      binding: countFacet(facetBase('binding'), (product) => product.bindingTypes),
      level: countFacet(facetBase('level'), (product) => [product.readingLevel])
    },
    suggestions
  };
}

const sorts: CatalogSort[] = ['relevance', 'newest', 'updated', 'title', 'featured'];

/** Parses untrusted URL search params into a bounded catalog query. */
export function parseCatalogQuery(params: Record<string, string | string[] | undefined>): CatalogQuery {
  const read = (key: string, max = 80) => {
    const value = params[key];
    const text = (Array.isArray(value) ? value[0] : value)?.trim() ?? '';
    return text.slice(0, max) || undefined;
  };
  const slugParam = (key: string) => {
    const value = read(key);
    return value && /^[a-z0-9-]{1,80}$/.test(value) ? value : undefined;
  };
  const page = Number(read('page', 6) ?? 1);
  const age = Number(read('age', 3));
  const sort = read('sort') as CatalogSort | undefined;
  return {
    q: read('q', 100),
    type: slugParam('type'),
    format: slugParam('format'),
    category: slugParam('category'),
    language: read('language', 16)?.match(/^[a-zA-Z-]{2,16}$/)?.[0],
    publisher: slugParam('publisher'),
    author: slugParam('author'),
    interior: slugParam('interior'),
    binding: slugParam('binding'),
    level: slugParam('level'),
    age: Number.isInteger(age) && age >= 0 && age <= 120 && read('age') ? age : undefined,
    sort: sort && sorts.includes(sort) ? sort : undefined,
    page: Number.isInteger(page) && page > 0 ? page : 1
  };
}

export function relatedProducts(snapshot: CatalogSnapshot, product: PublicProduct, limit = 6): PublicProduct[] {
  const categoryIds = new Set(product.categories.map((category) => category.id));
  const authorIds = new Set(product.authors.map((author) => author.id));
  return snapshot.products
    .filter((candidate) => candidate.id !== product.id)
    .map((candidate) => ({
      candidate,
      score:
        candidate.categories.filter((category) => categoryIds.has(category.id)).length * 3 +
        candidate.authors.filter((author) => authorIds.has(author.id)).length * 4 +
        (candidate.series && candidate.series === product.series ? 5 : 0) +
        (candidate.publisher && candidate.publisher.id === product.publisher?.id ? 2 : 0) +
        (candidate.productType === product.productType ? 1 : 0) +
        candidate.legacyCategories.filter((category) => product.legacyCategories.includes(category)).length
    }))
    .filter((entry) => entry.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map((entry) => entry.candidate);
}
