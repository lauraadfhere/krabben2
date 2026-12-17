'use client';

import Link from 'next/link';
import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useSyncExternalStore
} from 'react';

export type CartItem = {
  bookId: string;
  quantity: number;
};

type CartContextValue = {
  items: CartItem[];
  itemCount: number;
  isReady: boolean;
  addBook: (bookId: string, maximumQuantity: number) => void;
  setQuantity: (bookId: string, quantity: number) => void;
  removeBook: (bookId: string) => void;
  clearCart: () => void;
};

const storageKey = 'krabben-book-cart';
const CartContext = createContext<CartContextValue | null>(null);
type CartSnapshot = {items: CartItem[]; isReady: boolean};
const serverSnapshot: CartSnapshot = {items: [], isReady: false};
let cartSnapshot = serverSnapshot;
const listeners = new Set<() => void>();

function readStoredCart(): CartItem[] {
  try {
    const stored = localStorage.getItem(storageKey);
    if (!stored) return [];
    const parsed: unknown = JSON.parse(stored);
    if (!Array.isArray(parsed)) return [];

    return parsed.filter((item): item is CartItem => (
      typeof item === 'object' &&
      item !== null &&
      'bookId' in item &&
      typeof item.bookId === 'string' &&
      item.bookId.length > 0 &&
      item.bookId.length <= 64 &&
      'quantity' in item &&
      typeof item.quantity === 'number' &&
      Number.isSafeInteger(item.quantity) &&
      item.quantity > 0 &&
      item.quantity <= 99
    )).slice(0, 20);
  } catch {
    return [];
  }
}

function updateCartSnapshot(items: CartItem[]) {
  cartSnapshot = {items, isReady: true};
  listeners.forEach((listener) => listener());
}

function publishCart(items: CartItem[]) {
  updateCartSnapshot(items);
  try {
    localStorage.setItem(storageKey, JSON.stringify(items));
  } catch (error) {
    console.error('Unable to persist the shopping cart in this browser.', error);
  }
}

function subscribeToCart(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function initializeCart() {
  if (cartSnapshot.isReady) return;
  updateCartSnapshot(readStoredCart());
}

export function CartProvider({children}: {children: React.ReactNode}) {
  const {items, isReady} = useSyncExternalStore(
    subscribeToCart,
    () => cartSnapshot,
    () => serverSnapshot
  );

  useEffect(() => {
    initializeCart();
  }, []);

  useEffect(() => {
    function syncCart(event: StorageEvent) {
      if (event.key === storageKey || event.key === null) {
        updateCartSnapshot(readStoredCart());
      }
    }
    window.addEventListener('storage', syncCart);
    return () => window.removeEventListener('storage', syncCart);
  }, []);

  const value = useMemo<CartContextValue>(() => ({
    items,
    itemCount: items.reduce((total, item) => total + item.quantity, 0),
    isReady,
    addBook(bookId, maximumQuantity) {
      if (!isReady || !bookId || !Number.isSafeInteger(maximumQuantity) || maximumQuantity < 1) return;
      const max = Math.min(maximumQuantity, 99);
      const existing = items.find((item) => item.bookId === bookId);
      if (existing) {
        publishCart(items.map((item) => item.bookId === bookId
          ? {...item, quantity: Math.min(item.quantity + 1, max)}
          : item));
        return;
      }
      if (items.length < 20) publishCart([...items, {bookId, quantity: 1}]);
    },
    setQuantity(bookId, quantity) {
      if (!Number.isSafeInteger(quantity) || quantity <= 0) {
        publishCart(items.filter((item) => item.bookId !== bookId));
        return;
      }
      publishCart(items.map((item) => item.bookId === bookId
        ? {...item, quantity: Math.min(quantity, 99)}
        : item));
    },
    removeBook(bookId) {
      publishCart(items.filter((item) => item.bookId !== bookId));
    },
    clearCart() {
      publishCart([]);
    }
  }), [items, isReady]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const context = useContext(CartContext);
  if (!context) throw new Error('useCart must be used inside CartProvider.');
  return context;
}

export function CartLink({locale, label}: {locale: string; label: string}) {
  const {itemCount} = useCart();
  return (
    <Link
      className="utility-icon cart-link"
      href={`/${locale}/cart`}
      aria-label={itemCount > 0 ? `${label} (${itemCount})` : label}
    >
      <svg aria-hidden="true" viewBox="0 0 24 24">
        <path d="M4 8h16l-1.3 12H5.3L4 8Z" />
        <path d="M9 9V6a3 3 0 0 1 6 0v3" />
      </svg>
      {itemCount > 0 && <span className="cart-count">{itemCount > 99 ? '99+' : itemCount}</span>}
    </Link>
  );
}
