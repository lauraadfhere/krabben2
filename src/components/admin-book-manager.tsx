'use client';

import Image from 'next/image';
import Link from 'next/link';
import {useRouter} from 'next/navigation';
import {useTranslations} from 'next-intl';
import {useMemo, useState} from 'react';
import {coverImageUrl, type BookDocument} from '@/lib/store/types';

type Props = {
  locale: string;
  books: BookDocument[];
  appwrite: {
    endpoint: string;
    projectId: string;
    bookCoversBucketId: string;
  };
  labels: {
    inventory: string;
    addBook: string;
    totalInventory: string;
    backToAdmin: string;
    noBooks: string;
    ebooks: string;
    paperbacks: string;
    notebooks: string;
    editBook: string;
    draft: string;
    published: string;
    book: string;
    notebook: string;
    ebook: string;
    paperback: string;
  };
};

type Group = 'ebooks' | 'paperbacks' | 'notebooks';
type Sort = 'newest' | 'updated' | 'title';
type BulkAction = 'publish' | 'draft' | 'archive' | 'feature' | 'unfeature' | 'delete';
type BulkResult = {action: BulkAction; updated: string[]; skipped: Array<{id: string; title: string; reason: string}>};

function bookGroup(book: BookDocument): Group {
  if (book.categories.includes('notebook')) return 'notebooks';
  return book.format === 'ebook' ? 'ebooks' : 'paperbacks';
}

export function AdminBookManager({locale, books, appwrite, labels}: Props) {
  const t = useTranslations('AdminCatalog');
  const router = useRouter();
  const [group, setGroup] = useState<Group | 'all'>('all');
  const [status, setStatus] = useState('all');
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState<Sort>('newest');
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [busy, setBusy] = useState<string | null>(null);
  const [result, setResult] = useState<BulkResult | null>(null);
  const [error, setError] = useState('');

  const groups: {id: Group; label: string}[] = [
    {id: 'ebooks', label: labels.ebooks},
    {id: 'paperbacks', label: labels.paperbacks},
    {id: 'notebooks', label: labels.notebooks}
  ];
  const statuses = useMemo(() => [...new Set(books.map((book) => book.status))].sort(), [books]);
  const statusLabel = (value: string) =>
    value === 'published' ? labels.published : value === 'draft' ? labels.draft : t(`values.${value}`);

  const visible = useMemo(() => {
    const term = query.trim().toLocaleLowerCase();
    return books
      .filter((book) => group === 'all' || bookGroup(book) === group)
      .filter((book) => status === 'all' || book.status === status)
      .filter((book) => !term || `${book.title} ${book.author}`.toLocaleLowerCase().includes(term))
      .sort((left, right) => sort === 'title'
        ? left.title.localeCompare(right.title, locale)
        : sort === 'updated'
          ? right.$updatedAt.localeCompare(left.$updatedAt)
          : right.$createdAt.localeCompare(left.$createdAt));
  }, [books, group, status, query, sort, locale]);

  const visibleIds = visible.map((book) => book.$id);
  const allVisibleSelected = visibleIds.length > 0 && visibleIds.every((id) => selected.has(id));

  function toggle(id: string) {
    setSelected((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id); else next.add(id);
      return next;
    });
  }

  function toggleAllVisible() {
    setSelected((current) => {
      const next = new Set(current);
      for (const id of visibleIds) {
        if (allVisibleSelected) next.delete(id); else next.add(id);
      }
      return next;
    });
  }

  async function runBulk(action: BulkAction) {
    const ids = [...selected];
    if (ids.length === 0) return;
    if (action === 'delete' && !window.confirm(t('products.confirmDelete', {count: ids.length}))) return;
    setBusy(action);
    setError('');
    setResult(null);
    try {
      const response = await fetch('/api/admin/books/bulk', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({action, ids})
      });
      const body = await response.json().catch(() => ({})) as Partial<BulkResult> & {error?: string};
      if (!response.ok) throw new Error(body.error ?? t('saveFailed'));
      setResult(body as BulkResult);
      setSelected(new Set(body.skipped?.map((item) => item.id) ?? []));
      router.refresh();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : t('saveFailed'));
    } finally {
      setBusy(null);
    }
  }

  async function duplicate(book: BookDocument) {
    setBusy(`duplicate:${book.$id}`);
    setError('');
    try {
      const response = await fetch(`/api/admin/books/${encodeURIComponent(book.$id)}/duplicate`, {method: 'POST'});
      const body = await response.json().catch(() => ({})) as {book?: {$id: string}; error?: string};
      if (!response.ok || !body.book) throw new Error(body.error ?? t('saveFailed'));
      router.push(`/${locale}/admin/books/${encodeURIComponent(body.book.$id)}`);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : t('saveFailed'));
      setBusy(null);
    }
  }

  const bulkActions: {id: BulkAction; label: string}[] = [
    {id: 'publish', label: t('products.bulkPublish')},
    {id: 'draft', label: t('products.bulkDraft')},
    {id: 'archive', label: t('products.bulkArchive')},
    {id: 'feature', label: t('products.bulkFeature')},
    {id: 'unfeature', label: t('products.bulkUnfeature')},
    {id: 'delete', label: t('products.bulkDelete')}
  ];

  return (
    <section className="admin-book-manager" aria-labelledby="admin-book-manager-title">
      <div className="admin-book-manager-heading">
        <div>
          <h1 id="admin-book-manager-title">{labels.inventory}</h1>
          <p>{labels.totalInventory}</p>
        </div>
        <div className="admin-book-manager-actions">
          <Link className="portal-secondary-button" href={`/${locale}/admin`}>{labels.backToAdmin}</Link>
          <Link className="portal-primary-button" href={`/${locale}/admin/books/new`}>{labels.addBook}</Link>
        </div>
      </div>

      <div className="admin-book-filters" role="group" aria-label={labels.inventory}>
        <button type="button" className={group === 'all' ? 'is-active' : ''} aria-pressed={group === 'all'} onClick={() => setGroup('all')}>
          {labels.inventory} <span>{books.length}</span>
        </button>
        {groups.map(({id, label}) => (
          <button type="button" key={id} className={group === id ? 'is-active' : ''} aria-pressed={group === id} onClick={() => setGroup(id)}>
            {label} <span>{books.filter((book) => bookGroup(book) === id).length}</span>
          </button>
        ))}
      </div>

      <div className="admin-product-toolbar" role="search">
        <label className="admin-product-search">
          <span className="visually-hidden">{t('products.search')}</span>
          <svg aria-hidden="true" viewBox="0 0 24 24"><circle cx="10.8" cy="10.8" r="6.8" /><path d="m16 16 4.5 4.5" /></svg>
          <input type="search" value={query} maxLength={100} placeholder={t('products.search')} onChange={(event) => setQuery(event.target.value)} />
        </label>
        <label className="admin-product-select">
          <span>{t('products.status')}</span>
          <select value={status} onChange={(event) => setStatus(event.target.value)}>
            <option value="all">{t('products.allStatuses')}</option>
            {statuses.map((value) => <option key={value} value={value}>{statusLabel(value)}</option>)}
          </select>
        </label>
        <label className="admin-product-select">
          <span>{t('products.sort')}</span>
          <select value={sort} onChange={(event) => setSort(event.target.value as Sort)}>
            <option value="newest">{t('products.sortNewest')}</option>
            <option value="updated">{t('products.sortUpdated')}</option>
            <option value="title">{t('products.sortTitle')}</option>
          </select>
        </label>
      </div>

      <div className="admin-product-bulk" data-active={selected.size > 0 || undefined}>
        <label className="admin-product-check">
          <input type="checkbox" checked={allVisibleSelected} disabled={visibleIds.length === 0} onChange={toggleAllVisible} />
          <span>{selected.size > 0 ? t('products.selected', {count: selected.size}) : t('products.selectAll', {count: visibleIds.length})}</span>
        </label>
        {selected.size > 0 && (
          <div className="admin-product-bulk-actions" role="group" aria-label={t('products.bulkLabel')}>
            {bulkActions.map((action) => (
              <button key={action.id} type="button" className={action.id === 'delete' ? 'is-danger' : undefined}
                disabled={busy !== null} onClick={() => void runBulk(action.id)}>
                {busy === action.id ? t('products.working') : action.label}
              </button>
            ))}
            <button type="button" className="is-quiet" disabled={busy !== null} onClick={() => setSelected(new Set())}>
              {t('products.clearSelection')}
            </button>
          </div>
        )}
      </div>

      <div aria-live="polite">
        {error && <p className="portal-error" role="alert">{error}</p>}
        {result && (
          <div className="admin-product-result">
            <p>{t('products.result', {updated: result.updated.length, skipped: result.skipped.length})}</p>
            {result.skipped.length > 0 && (
              <ul>
                {result.skipped.map((item) => (
                  <li key={item.id}><strong>{item.title}</strong> — {t(`products.skip_${item.reason}`)}</li>
                ))}
              </ul>
            )}
          </div>
        )}
      </div>

      {visible.length === 0 ? (
        <p className="shelf-message admin-product-empty">{books.length === 0 ? labels.noBooks : t('products.noMatches')}</p>
      ) : (
        <div className="admin-book-catalog-list">
          {visible.map((book) => (
            <article className="admin-book-catalog-row" key={book.$id} data-selected={selected.has(book.$id) || undefined}>
              <label className="admin-product-row-check">
                <input type="checkbox" checked={selected.has(book.$id)} onChange={() => toggle(book.$id)} />
                <span className="visually-hidden">{t('products.selectOne', {title: book.title})}</span>
              </label>
              {book.coverUrl || book.coverFileId ? (
                <Image
                  className="admin-book-cover"
                  src={book.coverUrl || coverImageUrl(book.coverFileId, appwrite.endpoint, appwrite.projectId, appwrite.bookCoversBucketId)}
                  alt=""
                  width={56}
                  height={72}
                  unoptimized
                />
              ) : <div className="admin-book-cover admin-book-cover-empty" />}
              <div className="admin-book-catalog-info">
                <strong>{book.title}</strong>
                <span>{book.author}</span>
                <span className="admin-product-meta">
                  <span className={`admin-status-pill admin-status-pill--${book.status}`}>{statusLabel(book.status)}</span>
                  <span>
                    {bookGroup(book) === 'notebooks' ? labels.notebook : book.format === 'ebook' ? labels.ebook : labels.paperback}
                  </span>
                  {book.featured && <span className="admin-featured-badge">{t('products.featured')}</span>}
                </span>
              </div>
              <div className="admin-product-row-actions">
                <Link className="admin-book-edit-link" href={`/${locale}/admin/books/${encodeURIComponent(book.$id)}`}>
                  {labels.editBook}<span className="visually-hidden">: {book.title}</span>
                </Link>
                <Link className="admin-book-edit-link" href={`/${locale}/admin/books/${encodeURIComponent(book.$id)}/discovery`}>
                  {t('discoveryLink')}<span className="visually-hidden">: {book.title}</span>
                </Link>
                {book.status === 'published' && (
                  <a className="admin-book-edit-link" href={`/${locale}/books/${encodeURIComponent(book.$id)}`} target="_blank" rel="noopener">
                    {t('products.viewInStore')}<span className="visually-hidden">: {book.title}</span>
                  </a>
                )}
                <button type="button" className="admin-book-edit-link" disabled={busy !== null} onClick={() => void duplicate(book)}>
                  {busy === `duplicate:${book.$id}` ? t('products.working') : t('products.duplicate')}
                  <span className="visually-hidden">: {book.title}</span>
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
