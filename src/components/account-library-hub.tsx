'use client';

import Image from 'next/image';
import Link from 'next/link';
import {useEffect, useMemo, useState} from 'react';
import type {SavedBook} from '@/components/saved-books-context';
import {listStoredReaderPositions, type StoredReaderPosition} from '@/lib/reader/reading-position';
import {
  formatAccountReadingDuration,
  formatBookReadingMinutes,
  readReadingActivityMs,
  readStoredWpm
} from '@/lib/reader/reading-time';

export type AccountLibraryEbook = {
  bookId: string;
  title: string;
  author: string;
  coverUrl: string | null;
};

type LibraryMessages = {
  libraryTitle: string;
  libraryIntro: string;
  readingPace: string;
  readingPaceValue: string;
  readingTimeTotal: string;
  readingTimeValue: string;
  readingTimeValueHours: string;
  readingTimeEmpty: string;
  readingTimeBook: string;
  readingChapterStage: string;
  readingChapterFallback: string;
  booksInProgress: string;
  booksInProgressValue: string;
  booksInProgressZero: string;
  readingProgressTitle: string;
  readingProgressEmpty: string;
  continueReading: string;
  continueProgress: string;
  resumeReading: string;
  myEbooks: string;
  myEbooksEmpty: string;
  savedBooks: string;
  savedBooksEmpty: string;
  viewSavedBook: string;
  removeSavedBook: string;
  read: string;
  download: string;
  viewBook: string;
  loading: string;
  unavailable: string;
};

function readingStageLine(
  position: StoredReaderPosition,
  messages: Pick<LibraryMessages, 'readingChapterStage' | 'readingChapterFallback'>
): string {
  if (position.chapterLabel) {
    return messages.readingChapterStage.replace('{chapter}', position.chapterLabel);
  }
  if (position.progress >= 1) {
    return messages.readingChapterFallback.replace('{percent}', String(Math.round(position.progress)));
  }
  return messages.readingChapterFallback.replace('{percent}', '0');
}

export function AccountLibraryHub({
  locale,
  savedBooks,
  savedBooksReady,
  onRemoveSaved,
  messages
}: {
  locale: string;
  savedBooks: SavedBook[];
  savedBooksReady: boolean;
  onRemoveSaved: (bookId: string) => void;
  messages: LibraryMessages;
}) {
  const [ebooks, setEbooks] = useState<AccountLibraryEbook[]>([]);
  const [state, setState] = useState<'loading' | 'ready' | 'error'>('loading');
  const [readingSnapshot, setReadingSnapshot] = useState({
    paceWpm: 220,
    totalMs: 0,
    totalLabel: '',
    positions: [] as ReturnType<typeof listStoredReaderPositions>
  });

  function refreshReadingSnapshot() {
    const totalMs = readReadingActivityMs();
    setReadingSnapshot({
      paceWpm: Math.round(readStoredWpm()),
      totalMs,
      totalLabel: formatAccountReadingDuration(totalMs, {
        empty: messages.readingTimeEmpty,
        minutes: messages.readingTimeValue,
        hours: messages.readingTimeValueHours
      }),
      positions: listStoredReaderPositions()
    });
  }

  useEffect(() => {
    refreshReadingSnapshot();
    const onVisible = () => {
      if (!document.hidden) refreshReadingSnapshot();
    };
    document.addEventListener('visibilitychange', onVisible);
    return () => document.removeEventListener('visibilitychange', onVisible);
  }, [
    messages.readingTimeEmpty,
    messages.readingTimeValue,
    messages.readingTimeValueHours
  ]);

  useEffect(() => {
    let active = true;
    fetch('/api/account/library')
      .then(async (response) => {
        if (!response.ok) throw new Error('Library unavailable.');
        return response.json() as Promise<{ebooks: AccountLibraryEbook[]}>;
      })
      .then(({ebooks: library}) => {
        if (!active) return;
        setEbooks(library);
        setState('ready');
      })
      .catch(() => {
        if (active) setState('error');
      });
    return () => {
      active = false;
    };
  }, []);

  const ownedIds = useMemo(() => new Set(ebooks.map((book) => book.bookId)), [ebooks]);

  const inProgressEntries = useMemo(() => {
    return readingSnapshot.positions
      .filter((entry) => ownedIds.has(entry.bookId))
      .filter((entry) => entry.progress >= 1 && entry.progress < 100)
      .map((entry) => {
        const meta = ebooks.find((book) => book.bookId === entry.bookId);
        if (!meta) return null;
        return {
          ...meta,
          position: entry,
          progress: Math.round(entry.progress),
          stage: readingStageLine(entry, messages),
          timeLabel: formatBookReadingMinutes(entry.totalReadingMs, messages.readingTimeBook)
        };
      })
      .filter((entry): entry is NonNullable<typeof entry> => entry !== null)
      .sort((a, b) => b.position.updatedAt - a.position.updatedAt);
  }, [ebooks, messages, ownedIds, readingSnapshot.positions]);

  const continueBook = useMemo(() => {
    const top = inProgressEntries[0];
    if (!top) return null;
    return top;
  }, [inProgressEntries]);

  const inProgressCount = inProgressEntries.length;

  return (
    <section className="dashboard-section account-library-hub" aria-labelledby="account-library-title">
      <div className="account-library-hub__head">
        <div className="account-library-hub__headings">
          <h2 id="account-library-title">{messages.libraryTitle}</h2>
          <p className="account-library-hub__intro">{messages.libraryIntro}</p>
        </div>
        <dl className="account-library-stats account-library-stats--triple">
          <div>
            <dt>{messages.readingPace}</dt>
            <dd>{messages.readingPaceValue.replace('{wpm}', String(readingSnapshot.paceWpm))}</dd>
          </div>
          <div>
            <dt>{messages.readingTimeTotal}</dt>
            <dd>{readingSnapshot.totalLabel}</dd>
          </div>
          <div>
            <dt>{messages.booksInProgress}</dt>
            <dd>
              {inProgressCount > 0
                ? messages.booksInProgressValue.replace('{count}', String(inProgressCount))
                : messages.booksInProgressZero}
            </dd>
          </div>
        </dl>
      </div>

      {continueBook && (
        <article className="account-continue-card">
          <div className="account-continue-card__cover">
            {continueBook.coverUrl ? (
              <Image alt="" height={120} src={continueBook.coverUrl} unoptimized width={90} />
            ) : (
              <span className="account-media-fallback">{continueBook.title.slice(0, 1)}</span>
            )}
          </div>
          <div className="account-continue-card__body">
            <p className="account-continue-card__eyebrow">{messages.continueReading}</p>
            <h3>{continueBook.title}</h3>
            {continueBook.author && <p className="account-continue-card__author">{continueBook.author}</p>}
            <p className="account-continue-card__stage">{continueBook.stage}</p>
            <p className="account-continue-card__progress">
              {messages.continueProgress.replace('{percent}', String(continueBook.progress))}
              {continueBook.timeLabel ? (
                <>
                  <span aria-hidden="true"> · </span>
                  <span>{continueBook.timeLabel}</span>
                </>
              ) : null}
            </p>
            <div className="account-continue-card__actions">
              <Link
                className="portal-primary-button"
                href={`/${locale}/read/${encodeURIComponent(continueBook.bookId)}`}
              >
                {messages.resumeReading}
              </Link>
              <Link
                className="portal-secondary-button"
                href={`/${locale}/books/${encodeURIComponent(continueBook.bookId)}`}
              >
                {messages.viewBook}
              </Link>
            </div>
          </div>
        </article>
      )}

      {inProgressEntries.length > 0 && (
        <div className="account-library-block">
          <h3 className="account-library-block__title">{messages.readingProgressTitle}</h3>
          <ul className="account-reading-progress">
            {inProgressEntries.map((entry) => (
              <li className="account-reading-progress__item" key={entry.bookId}>
                <div className="account-reading-progress__meta">
                  <h4>
                    <Link href={`/${locale}/books/${encodeURIComponent(entry.bookId)}`}>{entry.title}</Link>
                  </h4>
                  <p className="account-reading-progress__stage">{entry.stage}</p>
                  <p className="account-reading-progress__stats">
                    <span>{messages.continueProgress.replace('{percent}', String(entry.progress))}</span>
                    {entry.timeLabel ? <span>{entry.timeLabel}</span> : null}
                  </p>
                </div>
                <Link
                  className="portal-text-button account-reading-progress__resume"
                  href={`/${locale}/read/${encodeURIComponent(entry.bookId)}`}
                >
                  {messages.resumeReading}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="account-library-block">
        <h3 className="account-library-block__title">{messages.myEbooks}</h3>
        {state === 'loading' && <p className="shelf-message">{messages.loading}</p>}
        {state === 'error' && <p className="portal-error" role="alert">{messages.unavailable}</p>}
        {state === 'ready' && ebooks.length === 0 && (
          <p className="shelf-message">{messages.myEbooksEmpty}</p>
        )}
        {state === 'ready' && ebooks.length > 0 && (
          <ul className="account-media-rail">
            {ebooks.map((book) => {
              const savedProgress = readingSnapshot.positions.find((entry) => entry.bookId === book.bookId);
              const progress = savedProgress ? Math.round(savedProgress.progress) : 0;
              const stage = savedProgress ? readingStageLine(savedProgress, messages) : null;
              const timeLabel = savedProgress
                ? formatBookReadingMinutes(savedProgress.totalReadingMs, messages.readingTimeBook)
                : null;
              return (
                <li className="account-media-card" key={book.bookId}>
                  <Link
                    className="account-media-card__cover"
                    href={`/${locale}/books/${encodeURIComponent(book.bookId)}`}
                  >
                    {book.coverUrl ? (
                      <Image alt="" height={168} src={book.coverUrl} unoptimized width={126} />
                    ) : (
                      <span className="account-media-fallback">{book.title.slice(0, 1)}</span>
                    )}
                  </Link>
                  <div className="account-media-card__body">
                    <h4>
                      <Link href={`/${locale}/books/${encodeURIComponent(book.bookId)}`}>{book.title}</Link>
                    </h4>
                    {book.author && <p>{book.author}</p>}
                    {stage && progress > 0 && (
                      <p className="account-media-card__stage">{stage}</p>
                    )}
                    {progress > 2 && (
                      <p className="account-media-card__progress">
                        {messages.continueProgress.replace('{percent}', String(progress))}
                        {timeLabel ? (
                          <>
                            <span aria-hidden="true"> · </span>
                            <span>{timeLabel}</span>
                          </>
                        ) : null}
                      </p>
                    )}
                    <div className="account-media-card__actions">
                      <Link
                        className="portal-text-button"
                        href={`/${locale}/read/${encodeURIComponent(book.bookId)}`}
                      >
                        {progress > 2 ? messages.resumeReading : messages.read}
                      </Link>
                      <a
                        className="portal-text-button"
                        href={`/api/account/download/${encodeURIComponent(book.bookId)}`}
                      >
                        {messages.download}
                      </a>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      <div className="account-library-block">
        <h3 className="account-library-block__title">{messages.savedBooks}</h3>
        {!savedBooksReady && <p className="shelf-message">{messages.loading}</p>}
        {savedBooksReady && savedBooks.length === 0 && (
          <p className="shelf-message">{messages.savedBooksEmpty}</p>
        )}
        {savedBooksReady && savedBooks.length > 0 && (
          <ul className="account-media-rail account-media-rail--saved">
            {savedBooks.map((book) => (
              <li className="account-media-card account-media-card--saved" key={book.bookId}>
                <div className="account-media-card__body">
                  <h4>
                    <Link href={`/${locale}/books/${encodeURIComponent(book.bookId)}`}>{book.title}</Link>
                  </h4>
                  <p>{book.author}</p>
                  <div className="account-media-card__actions">
                    <Link
                      className="portal-text-button"
                      href={`/${locale}/books/${encodeURIComponent(book.bookId)}`}
                    >
                      {messages.viewSavedBook}
                    </Link>
                    <button
                      className="portal-text-button"
                      onClick={() => onRemoveSaved(book.bookId)}
                      type="button"
                    >
                      {messages.removeSavedBook}
                    </button>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}