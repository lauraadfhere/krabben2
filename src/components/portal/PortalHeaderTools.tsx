'use client';

import Link from 'next/link';
import {FormEvent, useEffect, useId, useMemo, useRef, useState} from 'react';
import {SignOutButton} from '@/components/auth-form';
import {NotificationPanel, type PortalNotification} from '@/components/portal/NotificationPanel';
import type {AdminSearchNavItem} from '@/lib/admin/search-nav';

function SearchIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24">
      <circle cx="10.8" cy="10.8" r="6.8" />
      <path d="m16 16 5 5" />
    </svg>
  );
}

function BellIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24">
      <path d="M18 16v-5a6 6 0 1 0-12 0v5l-2 2h16l-2-2Z" />
      <path d="M10 20a2 2 0 0 0 4 0" />
    </svg>
  );
}

export function PortalHeaderTools({
  variant,
  searchItems,
  searchLabels,
  notificationLabels,
  notifications,
  storefrontHref,
  storefrontLabel,
  signOutLabel,
  notificationBadge,
  notificationsFooter
}: {
  variant: 'admin' | 'account';
  searchItems?: AdminSearchNavItem[];
  searchLabels?: {
    search: string;
    closeSearch: string;
    searchLabel: string;
    searchPlaceholder: string;
    searchHint: string;
    searchNoResults: string;
  };
  notificationLabels: {
    title: string;
    empty: string;
    markRead: string;
  };
  notifications: PortalNotification[];
  storefrontHref?: string;
  storefrontLabel?: string;
  signOutLabel: string;
  notificationBadge?: number;
  notificationsFooter?: {label: string; href: string};
}) {
  const panelId = useId();
  const [searchOpen, setSearchOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [query, setQuery] = useState('');
  const searchInputRef = useRef<HTMLInputElement>(null);

  const matches = useMemo(() => {
    const needle = query.trim().toLowerCase();
    if (!needle || !searchItems) return [];
    return searchItems.filter((item) => item.label.toLowerCase().includes(needle));
  }, [query, searchItems]);

  useEffect(() => {
    if (searchOpen) searchInputRef.current?.focus();
  }, [searchOpen]);

  function submitSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const first = matches[0];
    if (first) window.location.assign(first.href);
  }

  const badgeCount = notificationBadge ?? notifications.length;

  return (
    <div className={`portal-header-tools portal-header-tools--${variant}`}>
      {searchItems && searchLabels && (
        <div className="admin-header-search">
          <button
            aria-controls={`${panelId}-search`}
            aria-expanded={searchOpen}
            aria-label={searchOpen ? searchLabels.closeSearch : searchLabels.search}
            className="admin-icon-button"
            onClick={() => {
              setNotificationsOpen(false);
              setQuery('');
              setSearchOpen((open) => !open);
            }}
            type="button"
          >
            <SearchIcon />
          </button>
          {searchOpen && (
            <div
              className="admin-search-panel"
              id={`${panelId}-search`}
            >
              <form role="search" onSubmit={submitSearch}>
                <label className="visually-hidden" htmlFor={`${panelId}-search-input`}>
                  {searchLabels.searchLabel}
                </label>
                <input
                  autoComplete="off"
                  id={`${panelId}-search-input`}
                  onChange={(event) => setQuery(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === 'Escape') {
                      setQuery('');
                      setSearchOpen(false);
                    }
                  }}
                  placeholder={searchLabels.searchPlaceholder}
                  ref={searchInputRef}
                  type="search"
                  value={query}
                />
              </form>
              {query.trim() ? (
                matches.length > 0 ? (
                  <ul className="admin-search-results">
                    {matches.map((item) => (
                      <li key={item.href}>
                        <a href={item.href} onClick={() => setSearchOpen(false)}>
                          {item.label}
                        </a>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="admin-search-message">{searchLabels.searchNoResults}</p>
                )
              ) : (
                <p className="admin-search-message">{searchLabels.searchHint}</p>
              )}
            </div>
          )}
        </div>
      )}

      <div className="portal-header-notifications">
        <button
          aria-controls={`${panelId}-notifications`}
          aria-expanded={notificationsOpen}
          aria-label={notificationLabels.title}
          className="admin-icon-button"
          data-notification-trigger
          onClick={() => {
            setSearchOpen(false);
            setNotificationsOpen((open) => !open);
          }}
          type="button"
        >
          <BellIcon />
          {badgeCount > 0 && (
            <span className="portal-notification-badge">{badgeCount > 9 ? '9+' : badgeCount}</span>
          )}
        </button>
        <NotificationPanel
          emptyLabel={notificationLabels.empty}
          footerAction={
            notifications.length > 0 && notificationsFooter
              ? notificationsFooter
              : undefined
          }
          id={`${panelId}-notifications`}
          items={notifications}
          onClose={() => setNotificationsOpen(false)}
          open={notificationsOpen}
          title={notificationLabels.title}
        />
      </div>

      {storefrontHref && storefrontLabel && variant === 'admin' && (
        <Link className="admin-store-link" href={storefrontHref} rel="noopener noreferrer" target="_blank">
          {storefrontLabel}
        </Link>
      )}

      <SignOutButton iconOnly label={signOutLabel} />
    </div>
  );
}