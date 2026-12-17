'use client';

import Image from 'next/image';
import Link from 'next/link';
import {FormEvent, useEffect, useRef, useState} from 'react';
import {SignOutButton} from '@/components/auth-form';
import {AdminNav} from '@/components/admin-nav';
import {RichTextEditor} from '@/components/admin-rich-text-editor';
import type {PolicyContent, PolicySlug} from '@/lib/policy-content';

const policies: PolicySlug[] = [
  'privacy',
  'terms',
  'shipping-returns',
  'about',
  'affiliate-disclosure',
  'contact',
  'newsletter'
];
const locales = ['en', 'fr', 'ar'] as const;
type Locale = typeof locales[number];
type Status = 'loading' | 'ready' | 'saving' | 'saved' | 'error';

type Messages = {
  dashboardNavigation: string;
  dashboard: string;
  pages: string;
  settings: string;
  signOut: string;
  title: string;
  description: string;
  selectPage: string;
  selectLanguage: string;
  pageTitle: string;
  intro: string;
  formattedContent: string;
  contentHint: string;
  save: string;
  saving: string;
  loading: string;
  saved: string;
  error: string;
  editorBold: string;
  editorItalic: string;
  editorHeading: string;
  editorSubheading: string;
  editorBulletList: string;
  editorNumberedList: string;
  editorQuote: string;
  editorLinkUrl: string;
  editorInsertLink: string;
  insertImage: string;
  uploadingImage: string;
  fileError: string;
};

export function AdminPages({
  locale,
  initialPolicy,
  initialContent,
  policyLabels,
  localeLabels,
  logoUrl,
  messages
}: {
  locale: Locale;
  initialPolicy: PolicySlug;
  initialContent: PolicyContent;
  policyLabels: Record<PolicySlug, string>;
  localeLabels: Record<Locale, string>;
  logoUrl: string;
  messages: Messages;
}) {
  const editorRef = useRef<HTMLDivElement>(null);

  const [policy, setPolicy] = useState(initialPolicy);
  const [selectedLocale, setSelectedLocale] = useState<Locale>(locale);
  const [content, setContent] = useState(initialContent);
  const [status, setStatus] = useState<Status>('loading');
  const [loadedSelection, setLoadedSelection] = useState('');
  const [error, setError] = useState('');
  const selectionKey = `${policy}:${selectedLocale}`;

  useEffect(() => {
    let active = true;
    fetch(`/api/admin/site-pages?policy=${encodeURIComponent(policy)}&locale=${selectedLocale}`)
      .then(async (response) => {
        const result = await response.json() as {page?: PolicyContent; error?: string};
        if (!response.ok || !result.page) throw new Error(result.error ?? messages.error);
        return result.page;
      })
      .then((page) => {
        if (!active) return;
        setContent(page);
        setError('');
        setLoadedSelection(selectionKey);
        setStatus('ready');
      })
      .catch((caught: unknown) => {
        if (!active) return;
        setError(caught instanceof Error ? caught.message : messages.error);
        setLoadedSelection(selectionKey);
        setStatus('error');
      });

    return () => {
      active = false;
    };
  }, [policy, selectedLocale, selectionKey, messages.error]);

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');
    setStatus('saving');
    try {
      const response = await fetch('/api/admin/site-pages', {
        method: 'PATCH',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({
          policy,
          locale: selectedLocale,
          title: content.title,
          intro: content.intro,
          contentHtml: editorRef.current?.innerHTML ?? ''
        })
      });
      const result = await response.json() as {page?: PolicyContent; error?: string};
      if (!response.ok || !result.page) throw new Error(result.error ?? messages.error);
      setContent(result.page);
      setStatus('saved');
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : messages.error);
      setStatus('error');
    }
  }

  const busy = loadedSelection !== selectionKey || status === 'loading' || status === 'saving';

  return (
    <main className="portal-page dashboard-page admin-dashboard-page admin-pages-page">
      <header className="portal-header admin-topbar">
        <Link className="portal-brand-logo admin-brand-logo" href={`/${locale}`} aria-label="Krabben Books">
          <Image src={logoUrl} alt="Krabben Books" width={7880} height={1865} sizes="(max-width: 760px) 155px, 180px" unoptimized />
        </Link>
        <AdminNav locale={locale} active="pages" />
        <div className="portal-header-actions">
          <SignOutButton label={messages.signOut} iconOnly />
        </div>
      </header>

      <section className="admin-pages-editor" aria-labelledby="admin-pages-title">
        <div className="admin-pages-heading">
          <h1 id="admin-pages-title">{messages.title}</h1>
          <p>{messages.description}</p>
        </div>
        <div className="admin-pages-selectors">
          <label>
            <span>{messages.selectPage}</span>
            <select
              value={policy}
              disabled={busy}
              onChange={(event) => {
                if (policies.includes(event.target.value as PolicySlug)) setPolicy(event.target.value as PolicySlug);
              }}
            >
              {policies.map((item) => <option key={item} value={item}>{policyLabels[item]}</option>)}
            </select>
          </label>
          <label>
            <span>{messages.selectLanguage}</span>
            <select
              value={selectedLocale}
              disabled={busy}
              onChange={(event) => {
                if (locales.includes(event.target.value as Locale)) setSelectedLocale(event.target.value as Locale);
              }}
            >
              {locales.map((item) => <option key={item} value={item}>{localeLabels[item]}</option>)}
            </select>
          </label>
        </div>
        {busy && <p className="shelf-message" role="status">{messages.loading}</p>}
        {status === 'error' && error && <p className="portal-error" role="alert">{error}</p>}
        {status === 'saved' && <p className="dashboard-notice" role="status">{messages.saved}</p>}

        <form className="admin-pages-form" onSubmit={(event) => void save(event)}>
          <label>
            <span>{messages.pageTitle}</span>
            <input
              maxLength={256}
              required
              value={content.title}
              disabled={busy}
              onChange={(event) => {
                setContent((current) => ({...current, title: event.target.value}));
                if (status === 'saved') setStatus('ready');
              }}
            />
          </label>
          <label>
            <span>{messages.intro}</span>
            <textarea
              rows={4}
              maxLength={4000}
              value={content.intro}
              disabled={busy}
              onChange={(event) => {
                setContent((current) => ({...current, intro: event.target.value}));
                if (status === 'saved') setStatus('ready');
              }}
            />
          </label>
          <div className="admin-rich-editor">
            <RichTextEditor
              id="page-content-editor"
              label={messages.formattedContent}
              hint={messages.contentHint}
              dir={selectedLocale === 'ar' ? 'rtl' : 'ltr'}
              initialHtml={content.contentHtml}
              editorRef={editorRef}
              disabled={busy}
              onError={setError}
              onChange={() => {
                if (status === 'saved') setStatus('ready');
              }}
              labels={{
                editorBold: messages.editorBold,
                editorItalic: messages.editorItalic,
                editorHeading: messages.editorHeading,
                editorSubheading: messages.editorSubheading,
                editorBulletList: messages.editorBulletList,
                editorNumberedList: messages.editorNumberedList,
                editorQuote: messages.editorQuote,
                editorLinkUrl: messages.editorLinkUrl,
                editorInsertLink: messages.editorInsertLink,
                insertImage: messages.insertImage,
                uploadingImage: messages.uploadingImage,
                fileError: messages.fileError
              }}
            />
          </div>
          <button className="portal-primary-button form-submit" type="submit" disabled={busy}>
            {status === 'saving' ? messages.saving : messages.save}
          </button>
        </form>
      </section>
    </main>
  );
}
