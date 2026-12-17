'use client';

import {useSavedBooks} from '@/components/saved-books-context';

export function SaveForLaterButton({
  bookId,
  title,
  author,
  labels,
  iconOnly = false
}: {
  bookId: string;
  title: string;
  author: string;
  labels: {save: string; remove: string};
  /** Compact bookmark used on product cards. */
  iconOnly?: boolean;
}) {
  const {books, isReady, toggleBook} = useSavedBooks();
  const isSaved = books.some((book) => book.bookId === bookId);

  return (
    <button
      className={iconOnly ? 'card-bookmark' : 'save-for-later-button'}
      type="button"
      aria-pressed={isSaved}
      aria-label={iconOnly ? `${isSaved ? labels.remove : labels.save}: ${title}` : undefined}
      title={iconOnly ? (isSaved ? labels.remove : labels.save) : undefined}
      disabled={!isReady}
      onClick={() => toggleBook({bookId, title, author})}
    >
      <svg aria-hidden="true" viewBox="0 0 24 24">
        <path d="M6 4.5h12v16l-6-4-6 4v-16Z" />
      </svg>
      {!iconOnly && (isSaved ? labels.remove : labels.save)}
    </button>
  );
}
