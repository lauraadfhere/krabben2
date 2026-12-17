'use client';

import Link from 'next/link';
import {FormEvent, useState} from 'react';
import type {BookDocument, BookGroupDocument} from '@/lib/store/types';

export function AdminGroupsPanel({
  locale,
  books,
  initialGroups,
  messages,
}: {
  locale: string;
  books: Pick<BookDocument, '$id' | 'title'>[];
  initialGroups: BookGroupDocument[];
  messages: {
    bookGroups: string;
    createGroup: string;
    groupName: string;
    groupKind: string;
    bundle: string;
    series: string;
    groupDescription: string;
    groupBooks: string;
    publishing: string;
    draft: string;
    published: string;
    createGroupButton: string;
    savingGroup: string;
    groupCreated: string;
    noGroups: string;
    tryAgain: string;
  };
}) {
  const [groups, setGroups] = useState(initialGroups);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState('');

  async function addBookGroup(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');
    setIsSaving(true);
    const form = new FormData(event.currentTarget);
    const bookIds = form.getAll('bookIds').map(String);
    try {
      const response = await fetch('/api/admin/book-groups', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({
          name: String(form.get('name') ?? ''),
          kind: String(form.get('kind') ?? 'bundle'),
          description: String(form.get('description') ?? ''),
          status: String(form.get('status') ?? 'draft'),
          bookIds,
        }),
      });
      const result = (await response.json()) as {group?: BookGroupDocument; error?: string};
      if (!response.ok || !result.group) {
        setError(result.error ?? messages.tryAgain);
        return;
      }
      setGroups((current) => [result.group!, ...current]);
      event.currentTarget.reset();
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <section className="dashboard-section group-section">
      <div className="dashboard-section-heading">
        <h1>{messages.bookGroups}</h1>
        <span className="dashboard-count">{groups.length}</span>
      </div>
      {error ? (
        <p className="shelf-message" role="alert">
          {error}
        </p>
      ) : null}
      <form className="book-admin-form" onSubmit={addBookGroup}>
        <h2>{messages.createGroup}</h2>
        <div className="form-grid">
          <label>
            <span>{messages.groupName}</span>
            <input name="name" maxLength={256} required />
          </label>
          <label>
            <span>{messages.groupKind}</span>
            <select name="kind" defaultValue="bundle">
              <option value="bundle">{messages.bundle}</option>
              <option value="series">{messages.series}</option>
            </select>
          </label>
          <label className="wide-field">
            <span>{messages.groupDescription}</span>
            <textarea name="description" rows={3} maxLength={2000} required />
          </label>
          <fieldset className="wide-field group-book-options">
            <legend>{messages.groupBooks}</legend>
            {books.map((book) => (
              <label key={book.$id}>
                <input type="checkbox" name="bookIds" value={book.$id} />
                <span>{book.title}</span>
              </label>
            ))}
          </fieldset>
          <label>
            <span>{messages.publishing}</span>
            <select name="status" defaultValue="draft">
              <option value="draft">{messages.draft}</option>
              <option value="published">{messages.published}</option>
            </select>
          </label>
        </div>
        <button className="portal-primary-button form-submit" disabled={isSaving} type="submit">
          {isSaving ? messages.savingGroup : messages.createGroupButton}
        </button>
      </form>
      <div className="dashboard-list">
        {groups.length === 0 && <p className="shelf-message">{messages.noGroups}</p>}
        {groups.map((group) => (
          <article className="admin-group-row" key={group.$id}>
            <strong>
              {group.kind === 'bundle' ? (
                <Link href={`/${locale}/admin/bundles/${encodeURIComponent(group.$id)}`}>{group.name}</Link>
              ) : (
                group.name
              )}
            </strong>
            <span>
              {group.kind === 'bundle' ? messages.bundle : messages.series} ·{' '}
              {group.status === 'published' ? messages.published : messages.draft}
            </span>
            <p>{group.description}</p>
            <small>
              {group.bookIds
                .map((id) => books.find((book) => book.$id === id)?.title ?? id)
                .join(' · ')}
            </small>
          </article>
        ))}
      </div>
    </section>
  );
}