'use client';

import {useEffect, useState} from 'react';
import type {CatalogBook} from '@/lib/store/types';
import {useCart} from '@/components/cart-context';

export function useCartCatalog() {
  const {items} = useCart();
  const [result, setResult] = useState<{
    key: string;
    books: CatalogBook[];
    state: 'ready' | 'error';
  } | null>(null);
  const bookIds = [...new Set(items.map(({bookId}) => bookId))].sort();
  const key = JSON.stringify(bookIds);

  useEffect(() => {
    if (key === '[]') return;

    let active = true;
    fetch('/api/books')
      .then(async (response) => {
        if (!response.ok) throw new Error('Book list is unavailable.');
        return response.json() as Promise<{books: CatalogBook[]}>;
      })
      .then(({books: publishedBooks}) => {
        if (!active) return;
        setResult({key, books: publishedBooks, state: 'ready'});
      })
      .catch(() => {
        if (active) setResult({key, books: [], state: 'error'});
      });

    return () => {
      active = false;
    };
  }, [key]);

  const state = bookIds.length === 0
    ? 'ready'
    : result?.key === key ? result.state : 'loading';
  const books = result?.key === key ? result.books : [];
  const lines = items.map((item) => ({
    item,
    book: books.find((book) => book.$id === item.bookId) ?? null
  }));
  const subtotalMinor = lines.reduce(
    (total, line) => total + (line.book?.priceMinor ?? 0) * line.item.quantity,
    0
  );

  return {items, books, lines, state, subtotalMinor};
}
