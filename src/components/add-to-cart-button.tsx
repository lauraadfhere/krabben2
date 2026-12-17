'use client';

import {useState} from 'react';
import {useCart} from '@/components/cart-context';

export function AddToCartButton({
  bookId,
  format,
  stockQuantity,
  label,
  addedLabel,
  isDemo = false,
  previewLabel
}: {
  bookId: string;
  format: 'ebook' | 'paperback';
  stockQuantity: number;
  label: string;
  addedLabel: string;
  isDemo?: boolean;
  previewLabel?: string;
}) {
  const {addBook, isReady} = useCart();
  const [added, setAdded] = useState(false);
  const soldOut = format === 'paperback' && stockQuantity < 1;

  return (
    <button
      className="book-add-button"
      disabled={!isReady || soldOut || isDemo}
      onClick={() => {
        addBook(bookId, format === 'paperback' ? stockQuantity : 99);
        setAdded(true);
        window.setTimeout(() => setAdded(false), 1800);
      }}
      type="button"
    >
      {isDemo && previewLabel
        ? previewLabel
        : soldOut ? label : added ? addedLabel : label}
    </button>
  );
}
