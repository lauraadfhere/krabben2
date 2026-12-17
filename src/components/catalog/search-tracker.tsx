'use client';

import {useEffect} from 'react';
import {sendCatalogEvent} from '@/components/catalog-events';

/** Reports searches (and empty searches) for search analytics, only with analytics consent. */
export function SearchTracker({query, resultCount}: {query: string; resultCount: number}) {
  useEffect(() => {
    const timer = window.setTimeout(() => {
      void sendCatalogEvent({type: 'search', query, resultCount});
    }, 800);
    return () => window.clearTimeout(timer);
  }, [query, resultCount]);
  return null;
}
