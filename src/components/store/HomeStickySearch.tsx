'use client';

import {FormEvent, useEffect, useRef, useState} from 'react';

import {useRouter} from '@/i18n/navigation';

export function HomeStickySearch({
  visible,
  placeholder,
  submitLabel,
  closeLabel,
  onOpenChange
}: {
  visible: boolean;
  placeholder: string;
  submitLabel: string;
  closeLabel: string;
  onOpenChange?: (open: boolean) => void;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) inputRef.current?.focus();
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false);
        onOpenChange?.(false);
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [open, onOpenChange]);

  function closeSearch() {
    setOpen(false);
    onOpenChange?.(false);
  }

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const q = query.trim();
    router.push(q ? {pathname: '/catalog', query: {q}} : '/catalog');
    closeSearch();
  }

  if (!visible) return null;

  return (
    <>
      {!open ? (
        <button
          type="button"
          className="utility-icon home-sticky-search-toggle"
          aria-expanded={false}
          aria-controls="home-sticky-search-panel"
          aria-label={submitLabel}
          onClick={() => {
            setOpen(true);
            onOpenChange?.(true);
          }}
        >
          <svg aria-hidden viewBox="0 0 24 24">
            <circle cx="10.8" cy="10.8" r="6.8" />
            <path d="m16 16 5 5" />
          </svg>
        </button>
      ) : null}
      {open ? (
        <form
          id="home-sticky-search-panel"
          className="home-sticky-search-form is-open"
          onSubmit={onSubmit}
          role="search"
        >
          <label className="visually-hidden" htmlFor="home-sticky-search-input">
            {placeholder}
          </label>
          <input
            ref={inputRef}
            autoComplete="off"
            enterKeyHint="search"
            id="home-sticky-search-input"
            name="q"
            onChange={(event) => setQuery(event.target.value)}
            placeholder={placeholder}
            type="search"
            value={query}
          />
          <button className="home-sticky-search-submit" type="submit" aria-label={submitLabel}>
            <svg aria-hidden viewBox="0 0 24 24">
              <circle cx="10.8" cy="10.8" r="6.8" />
              <path d="m16 16 5 5" />
            </svg>
          </button>
          <button
            className="home-sticky-search-close"
            type="button"
            onClick={closeSearch}
            aria-label={closeLabel}
          >
            <svg aria-hidden viewBox="0 0 24 24">
              <path d="M6 6l12 12M18 6 6 18" stroke="currentColor" strokeWidth="2" />
            </svg>
          </button>
        </form>
      ) : null}
    </>
  );
}