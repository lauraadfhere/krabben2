'use client';

import Link from 'next/link';
import {useEffect, useRef, useState} from 'react';
import {useTranslations} from 'next-intl';

export type AdminNavSection =
  | 'dashboard'
  | 'catalog'
  | 'products'
  | 'paperbacks'
  | 'orders'
  | 'reviews'
  | 'groups'
  | 'bundles'
  | 'media'
  | 'pages'
  | 'analytics'
  | 'settings'
  | 'audit';

export function AdminNav({locale, active}: {locale: string; active?: AdminNavSection}) {
  const t = useTranslations('Admin');
  const catalogT = useTranslations('AdminCatalog');
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: PointerEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };
    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  const links: ReadonlyArray<{key: AdminNavSection; href: string; label: string}> = [
    {key: 'dashboard', href: `/${locale}/admin`, label: t('dashboard')},
    {key: 'products', href: `/${locale}/admin/books`, label: t('inventory')},
    {key: 'orders', href: `/${locale}/admin/orders`, label: t('orders')},
    {key: 'analytics', href: `/${locale}/admin/analytics`, label: catalogT('nav.analytics')},
    {key: 'settings', href: `/${locale}/admin/settings`, label: t('settings')}
  ];

  const moreLinks: ReadonlyArray<{key: AdminNavSection | string; href: string; label: string}> = [
    {key: 'catalog', href: `/${locale}/admin/catalog`, label: catalogT('nav.overview')},
    {key: 'paperbacks', href: `/${locale}/admin/paperbacks`, label: t('paperbacksNav')},
    {key: 'reviews', href: `/${locale}/admin/reviews`, label: t('reviews')},
    {key: 'groups', href: `/${locale}/admin/groups`, label: t('bookGroups')},
    {key: 'bundles', href: `/${locale}/admin/bundles`, label: t('bundlePages')},
    {key: 'media', href: `/${locale}/admin/media`, label: t('mediaLibrary')},
    {key: 'pages', href: `/${locale}/admin/pages`, label: t('managePages')},
    {key: 'audit', href: `/${locale}/admin/audit`, label: catalogT('nav.audit')}
  ];

  const moreActive = moreLinks.some((link) => link.key === active);

  return (
    <nav className="admin-topbar-nav" aria-label={t('dashboardNavigation')}>
      {links.map((link) => (
        <Link key={link.key} href={link.href} aria-current={active === link.key ? 'page' : undefined}>
          {link.label}
        </Link>
      ))}
      <span className="admin-nav-more" ref={wrapRef}>
        <button
          type="button"
          className="admin-nav-more-button"
          aria-expanded={open}
          aria-haspopup="true"
          aria-current={moreActive ? 'page' : undefined}
          onClick={() => setOpen((value) => !value)}
        >
          {t('more')}
          <svg aria-hidden="true" className="admin-nav-more-caret" viewBox="0 0 10 6" data-open={open || undefined}>
            <path d="m1 1 4 4 4-4" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
          </svg>
        </button>
        {open && (
          <div className="admin-nav-more-menu" role="menu">
            {moreLinks.map((link) => (
              <Link
                key={link.key}
                href={link.href}
                role="menuitem"
                aria-current={active === link.key ? 'page' : undefined}
                onClick={() => setOpen(false)}
              >
                {link.label}
              </Link>
            ))}
          </div>
        )}
      </span>
    </nav>
  );
}
