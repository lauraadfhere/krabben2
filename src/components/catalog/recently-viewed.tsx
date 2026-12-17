'use client';

import Link from 'next/link';
import {useEffect, useState, useSyncExternalStore} from 'react';
import {sendCatalogEvent} from '@/components/catalog-events';

type Viewed = {id: string; title: string; author: string; coverUrl: string; href: string};

const storageKey = 'krabben-recently-viewed-v1';
const changeEvent = 'krabben:recently-viewed';
const maxItems = 12;

function read(): Viewed[] {
  try {
    const value = JSON.parse(localStorage.getItem(storageKey) ?? '[]') as unknown;
    return Array.isArray(value) ? value.filter((item): item is Viewed =>
      Boolean(item) && typeof item.id === 'string' && typeof item.href === 'string' && item.href.startsWith('/')) : [];
  } catch {
    return [];
  }
}

let cachedRaw: string | null = null;
let cachedItems: Viewed[] = [];
function snapshot(): Viewed[] {
  const raw = typeof localStorage === 'undefined' ? null : localStorage.getItem(storageKey);
  if (raw !== cachedRaw) {
    cachedRaw = raw;
    cachedItems = read();
  }
  return cachedItems;
}
const emptyItems: Viewed[] = [];

function subscribe(callback: () => void) {
  window.addEventListener(changeEvent, callback);
  window.addEventListener('storage', callback);
  return () => {
    window.removeEventListener(changeEvent, callback);
    window.removeEventListener('storage', callback);
  };
}

/** Records a product view locally (recently viewed) and, with consent, anonymously. */
export function ProductViewTracker({product}: {product: Viewed}) {
  useEffect(() => {
    try {
      const next = [product, ...read().filter((item) => item.id !== product.id)].slice(0, maxItems);
      localStorage.setItem(storageKey, JSON.stringify(next));
      window.dispatchEvent(new Event(changeEvent));
    } catch {
      // Storage disabled: recently viewed is optional.
    }
    void sendCatalogEvent({type: 'product_view', id: product.id});
  }, [product]);
  return null;
}

export function RecentlyViewed({title, excludeId, clearLabel}: {title: string; excludeId?: string; clearLabel: string}) {
  const items = useSyncExternalStore(subscribe, snapshot, () => emptyItems).filter((item) => item.id !== excludeId);
  const [cleared, setCleared] = useState(false);
  if (items.length === 0 || cleared) return null;
  return (
    <section className="recently-viewed page-width" aria-labelledby="recently-viewed-title">
      <div className="recently-viewed-heading">
        <h2 id="recently-viewed-title">{title}</h2>
        <button
          type="button"
          onClick={() => {
            try {
              localStorage.removeItem(storageKey);
              window.dispatchEvent(new Event(changeEvent));
            } catch {
              // Ignore.
            }
            setCleared(true);
          }}
        >
          {clearLabel}
        </button>
      </div>
      <ul>
        {items.slice(0, 8).map((item) => (
          <li key={item.id}>
            <Link href={item.href}>
              {item.coverUrl ? (
                // eslint-disable-next-line @next/next/no-img-element -- remote cover thumbnails
                <img src={item.coverUrl} alt="" width={120} height={160} loading="lazy" />
              ) : (
                <span className="recently-viewed-fallback" aria-hidden="true">{item.title.slice(0, 1)}</span>
              )}
              <span>{item.title}</span>
              <small>{item.author}</small>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
