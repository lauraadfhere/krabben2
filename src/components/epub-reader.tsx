'use client';

import Link from 'next/link';
import {useCallback, useEffect, useRef, useState} from 'react';
import type {Book, NavItem, Rendition, RenditionLocation} from 'epubjs';
import {chapterLabelForSpineHref} from '@/lib/reader/chapter-label';
import {parseStoredPosition, readerPositionKey, upsertReaderPosition} from '@/lib/reader/reading-position';
import {
  formatMinutesRemaining,
  minutesRemaining,
  persistWpm,
  readStoredWpm,
  recordReadingActivity,
  READER_BREAK_EVERY_MS,
  refineWpm,
  estimateTotalMinutes
} from '@/lib/reader/reading-time';

export type ReaderMessages = {
  backToAccount: string;
  contents: string;
  appearance: string;
  fontSize: string;
  decreaseFont: string;
  increaseFont: string;
  fontSerif: string;
  fontSans: string;
  themeLight: string;
  themeSepia: string;
  themeDark: string;
  previousPage: string;
  nextPage: string;
  loading: string;
  purchaseRequired: string;
  purchaseRequiredBody: string;
  loadError: string;
  viewBook: string;
  progress: string;
  timeLeftUnderOne: string;
  timeLeftMinutes: string;
  timeLeftHoursMinutes: string;
  readingBreakTitle: string;
  readingBreakBody: string;
  readingBreakContinue: string;
};

type ReaderTheme = 'light' | 'sepia' | 'dark';
type ReaderFont = 'serif' | 'sans';

type EpubReaderProps = {
  bookId: string;
  bookTitle: string;
  locale: string;
  messages: ReaderMessages;
};

const themeSurfaces: Record<ReaderTheme, {page: string; ink: string}> = {
  light: {page: '#fbfaf6', ink: '#242117'},
  sepia: {page: '#f4ecd8', ink: '#43371f'},
  dark: {page: '#191b1f', ink: '#d9d5cb'}
};

const settingsKey = 'krabben-reader-settings';

function readSavedSettings(): {theme?: ReaderTheme; font?: ReaderFont; fontSize?: number} {
  try {
    if (typeof localStorage === 'undefined') return {};
    return JSON.parse(localStorage.getItem(settingsKey) ?? '{}');
  } catch {
    return {};
  }
}

export function EpubReader({bookId, bookTitle, locale, messages}: EpubReaderProps) {
  const viewRef = useRef<HTMLDivElement>(null);
  const bookRef = useRef<Book | null>(null);
  const renditionRef = useRef<Rendition | null>(null);
  const touchRef = useRef<{x: number; y: number} | null>(null);
  const locationsReadyRef = useRef(false);
  const paceRef = useRef(readStoredWpm());
  const totalBookMinutesRef = useRef(0);
  const lastProgressSampleRef = useRef<{at: number; progress: number} | null>(null);
  const activeReadingMsRef = useRef(0);
  const tocRef = useRef<NavItem[]>([]);
  const lastSpineRef = useRef<{cfi: string; href?: string} | null>(null);

  const [status, setStatus] = useState<'loading' | 'ready' | 'purchase' | 'error'>('loading');
  const [theme, setTheme] = useState<ReaderTheme>(() => {
    const saved = readSavedSettings();
    return saved.theme && saved.theme in themeSurfaces ? saved.theme : 'light';
  });
  const [font, setFont] = useState<ReaderFont>(() => readSavedSettings().font === 'sans' ? 'sans' : 'serif');
  const [fontSize, setFontSize] = useState(() => {
    const size = readSavedSettings().fontSize;
    return typeof size === 'number' ? Math.min(160, Math.max(70, size)) : 100;
  });
  const [toc, setToc] = useState<NavItem[]>([]);
  const [tocOpen, setTocOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [progress, setProgress] = useState(0);
  const [locationsReady, setLocationsReady] = useState(false);
  const [chromeHidden, setChromeHidden] = useState(false);
  const [timeLeftLabel, setTimeLeftLabel] = useState('');
  const [breakNotice, setBreakNotice] = useState(false);

  const pageNext = useCallback(() => {
    void renditionRef.current?.next();
  }, []);
  const pagePrev = useCallback(() => {
    void renditionRef.current?.prev();
  }, []);

  const timeLabels = {
    timeLeftUnderOne: messages.timeLeftUnderOne,
    timeLeftMinutes: messages.timeLeftMinutes,
    timeLeftHoursMinutes: messages.timeLeftHoursMinutes
  };

  const syncTimeLeft = useCallback((progressPercent: number) => {
    const totalMinutes = totalBookMinutesRef.current;
    if (totalMinutes <= 0) {
      setTimeLeftLabel('');
      return;
    }
    setTimeLeftLabel(formatMinutesRemaining(
      minutesRemaining(progressPercent, totalMinutes),
      timeLabels
    ));
  // eslint-disable-next-line react-hooks/exhaustive-deps -- labels are stable per book session
  }, [messages.timeLeftHoursMinutes, messages.timeLeftMinutes, messages.timeLeftUnderOne]);

  const onReadingProgress = useCallback((progressPercent: number) => {
    const now = Date.now();
    const sample = lastProgressSampleRef.current;
    let elapsedForBook = 0;

    if (sample) {
      const elapsed = now - sample.at;
      const delta = progressPercent - sample.progress;
      if (delta > 0 && elapsed <= 90_000) {
        elapsedForBook = elapsed;
        activeReadingMsRef.current += elapsed;
        recordReadingActivity(elapsed);
      }
      const totalMinutes = totalBookMinutesRef.current;
      if (totalMinutes > 0) {
        const nextWpm = refineWpm(paceRef.current, delta, elapsed, totalMinutes);
        if (nextWpm !== paceRef.current) {
          paceRef.current = nextWpm;
          persistWpm(nextWpm);
          totalBookMinutesRef.current = estimateTotalMinutes(
            bookRef.current?.locations.length() ?? 0,
            nextWpm
          );
        }
      }
    }

    lastProgressSampleRef.current = {at: now, progress: progressPercent};
    setProgress(progressPercent);
    syncTimeLeft(progressPercent);

    if (activeReadingMsRef.current >= READER_BREAK_EVERY_MS) {
      setBreakNotice(true);
    }

    if (elapsedForBook > 0) {
      const spine = lastSpineRef.current;
      if (spine?.cfi) {
        upsertReaderPosition(bookId, {
          cfi: spine.cfi,
          progress: progressPercent,
          addReadingMs: elapsedForBook
        });
      }
    }
  }, [bookId, syncTimeLeft]);

  function dismissBreakNotice() {
    activeReadingMsRef.current = 0;
    lastProgressSampleRef.current = {at: Date.now(), progress};
    setBreakNotice(false);
  }

  useEffect(() => {
    if (!breakNotice || document.hidden) return;

    function onVisibility() {
      if (document.hidden) setBreakNotice(false);
    }
    document.addEventListener('visibilitychange', onVisibility);
    return () => document.removeEventListener('visibilitychange', onVisibility);
  }, [breakNotice]);

  useEffect(() => {
    let cancelled = false;
    let removeKey: (() => void) | undefined;
    let resizeObserver: ResizeObserver | undefined;

    async function load() {
      const saved = readSavedSettings();
      const startFont = saved.font === 'sans' ? 'sans' : 'serif';
      const startTheme = saved.theme && saved.theme in themeSurfaces ? saved.theme : 'light';
      const startSize = typeof saved.fontSize === 'number'
        ? Math.min(160, Math.max(70, saved.fontSize)) : 100;

      const ePub = (await import('epubjs')).default;
      const response = await fetch(`/api/account/read/${encodeURIComponent(bookId)}`);
      if (cancelled) return;
      if (!response.ok) {
        setStatus(response.status === 403 ? 'purchase' : 'error');
        return;
      }
      const buffer = await response.arrayBuffer();
      if (cancelled || !viewRef.current) return;

      const book = ePub(buffer);
      bookRef.current = book;
      const host = viewRef.current;
      const spreadFor = (width: number) => (width >= 820 ? 'auto' : 'none');
      const rendition = book.renderTo(host, {
        width: '100%',
        height: '100%',
        flow: 'paginated',
        spread: spreadFor(host.clientWidth),
        minSpreadWidth: 820,
        allowScriptedContent: false
      });
      renditionRef.current = rendition;
      const resize = () => {
        if (!viewRef.current) return;
        const {clientWidth, clientHeight} = viewRef.current;
        rendition.spread(spreadFor(clientWidth));
        rendition.resize(clientWidth, clientHeight);
      };
      resizeObserver = new ResizeObserver(resize);
      resizeObserver.observe(host);

      for (const [name, surface] of Object.entries(themeSurfaces)) {
        rendition.themes.register(name, {
          body: {
            color: surface.ink,
            background: 'transparent',
            'font-family': startFont === 'serif'
              ? 'Georgia, "Times New Roman", serif'
              : 'Arial, Helvetica, sans-serif',
            'line-height': '1.6',
            padding: '0 4px'
          },
          p: {'font-size': '1em', 'line-height': '1.6'},
          a: {color: 'inherit'}
        });
      }
      rendition.themes.select(startTheme);
      rendition.themes.fontSize(`${startSize}%`);

      const savedPosition = parseStoredPosition(localStorage.getItem(readerPositionKey(bookId)));
      await rendition.display(savedPosition?.cfi || undefined);
      if (cancelled) return;
      setStatus('ready');

      rendition.on('relocated', (location) => {
        const start = (location as RenditionLocation).start;
        const cfi = start?.cfi;
        if (!cfi) return;
        const href = start && 'href' in start && typeof start.href === 'string' ? start.href : undefined;
        lastSpineRef.current = {cfi, href};
        const current = bookRef.current;
        const progressPercent = current && locationsReadyRef.current
          ? current.locations.percentageFromCfi(cfi) * 100
          : parseStoredPosition(localStorage.getItem(readerPositionKey(bookId)))?.progress ?? 0;
        const chapterLabel = href ? chapterLabelForSpineHref(tocRef.current, href) : undefined;
        upsertReaderPosition(bookId, {cfi, progress: progressPercent, chapterLabel});
        if (current && locationsReadyRef.current) {
          onReadingProgress(progressPercent);
        }
      });

      const onKey = (event: KeyboardEvent) => {
        if (event.key === 'ArrowRight') {
          if (document.dir === 'rtl') pagePrev(); else pageNext();
        } else if (event.key === 'ArrowLeft') {
          if (document.dir === 'rtl') pageNext(); else pagePrev();
        }
      };
      window.addEventListener('keydown', onKey);
      removeKey = () => window.removeEventListener('keydown', onKey);

      void book.loaded.navigation.then((nav) => {
        if (cancelled) return;
        const items = nav.toc ?? [];
        tocRef.current = items;
        setToc(items);
      });

      void book.ready
        .then(() => book.locations.generate(1024))
        .then(() => {
          if (cancelled) return;
          locationsReadyRef.current = true;
          setLocationsReady(true);
          const locationCount = book.locations.length();
          totalBookMinutesRef.current = estimateTotalMinutes(locationCount, paceRef.current);
          const savedPosition = parseStoredPosition(localStorage.getItem(readerPositionKey(bookId)));
          const startProgress = savedPosition?.cfi
            ? book.locations.percentageFromCfi(savedPosition.cfi) * 100
            : savedPosition?.progress ?? 0;
          lastProgressSampleRef.current = {at: Date.now(), progress: startProgress};
          onReadingProgress(startProgress);
        })
        .catch(() => undefined);
    }

    void load().catch(() => {
      if (!cancelled) setStatus('error');
    });

    return () => {
      cancelled = true;
      removeKey?.();
      resizeObserver?.disconnect();
      bookRef.current?.destroy();
      bookRef.current = null;
      renditionRef.current = null;
    };
  }, [bookId, onReadingProgress, pageNext, pagePrev]);

  useEffect(() => {
    tocRef.current = toc;
  }, [toc]);

  useEffect(() => {
    document.body.classList.add('reader-active');
    return () => document.body.classList.remove('reader-active');
  }, []);

  function applyTheme(next: ReaderTheme) {
    setTheme(next);
    renditionRef.current?.themes.select(next);
    persist({theme: next});
  }

  function applyFont(next: ReaderFont) {
    setFont(next);
    renditionRef.current?.themes.font(next === 'serif'
      ? 'Georgia, "Times New Roman", serif'
      : 'Arial, Helvetica, sans-serif');
    persist({font: next});
  }

  function applySize(delta: number) {
    setFontSize((current) => {
      const next = Math.min(160, Math.max(70, current + delta));
      renditionRef.current?.themes.fontSize(`${next}%`);
      persist({fontSize: next});
      return next;
    });
  }

  function persist(patch: Record<string, unknown>) {
    try {
      const current = JSON.parse(localStorage.getItem(settingsKey) ?? '{}');
      localStorage.setItem(settingsKey, JSON.stringify({...current, ...patch}));
    } catch {
      // Storage can be unavailable in private browsing.
    }
  }

  function jumpTo(href: string) {
    void renditionRef.current?.display(href);
    setTocOpen(false);
  }

  function onTouchStart(event: React.TouchEvent) {
    const touch = event.touches[0];
    touchRef.current = {x: touch.clientX, y: touch.clientY};
  }

  function onTouchEnd(event: React.TouchEvent) {
    const start = touchRef.current;
    touchRef.current = null;
    if (!start) return;
    const touch = event.changedTouches[0];
    const dx = touch.clientX - start.x;
    const dy = touch.clientY - start.y;
    if (Math.abs(dx) >= 45 && Math.abs(dx) > Math.abs(dy) * 1.4) {
      const forward = document.dir === 'rtl' ? dx > 0 : dx < 0;
      if (forward) pageNext(); else pagePrev();
      return;
    }
    if (Math.abs(dx) < 14 && Math.abs(dy) < 14) {
      setChromeHidden((hidden) => !hidden);
      setTocOpen(false);
      setSettingsOpen(false);
    }
  }

  function onProgressChange(value: number) {
    const book = bookRef.current;
    if (!book || !locationsReady) return;
    const cfi = book.locations.cfiFromPercentage(value / 100);
    if (cfi) void renditionRef.current?.display(cfi);
  }

  const surface = themeSurfaces[theme];

  return (
    <main className={`reader-shell reader-theme-${theme}${chromeHidden ? ' reader-shell--immersive' : ''}`}>
      <header className="reader-topbar">
        <Link className="reader-topbar-back" href={`/${locale}/account`} aria-label={messages.backToAccount}>
          <svg aria-hidden="true" viewBox="0 0 24 24">
            <path d="M19 12H5" />
            <polyline points="12 19 5 12 12 5" />
          </svg>
        </Link>
        <h1 className="reader-topbar-title">{bookTitle}</h1>
        <div className="reader-topbar-actions">
          <button
            aria-expanded={tocOpen}
            aria-label={messages.contents}
            className="reader-icon-button"
            onClick={() => {setTocOpen((open) => !open); setSettingsOpen(false);}}
            type="button"
          >
            <svg aria-hidden="true" viewBox="0 0 24 24">
              <line x1="8" y1="6" x2="21" y2="6" />
              <line x1="8" y1="12" x2="21" y2="12" />
              <line x1="8" y1="18" x2="21" y2="18" />
              <line x1="3" y1="6" x2="3.01" y2="6" />
              <line x1="3" y1="12" x2="3.01" y2="12" />
              <line x1="3" y1="18" x2="3.01" y2="18" />
            </svg>
          </button>
          <button
            aria-expanded={settingsOpen}
            aria-label={messages.appearance}
            className="reader-icon-button reader-aa-button"
            onClick={() => {setSettingsOpen((open) => !open); setTocOpen(false);}}
            type="button"
          >
            Aa
          </button>
        </div>
      </header>

      {status === 'ready' && settingsOpen && (
        <div className="reader-settings" role="dialog" aria-label={messages.appearance}>
          <div className="reader-settings-row">
            <span className="reader-settings-label">{messages.fontSize}</span>
            <div className="reader-stepper">
              <button aria-label={messages.decreaseFont} onClick={() => applySize(-10)} type="button">A−</button>
              <span aria-live="polite">{fontSize}%</span>
              <button aria-label={messages.increaseFont} onClick={() => applySize(10)} type="button">A+</button>
            </div>
          </div>
          <div className="reader-settings-row">
            <div className="reader-segmented" role="group" aria-label={messages.fontSerif}>
              <button
                aria-pressed={font === 'serif'}
                className={font === 'serif' ? 'is-active' : ''}
                onClick={() => applyFont('serif')}
                type="button"
              >
                {messages.fontSerif}
              </button>
              <button
                aria-pressed={font === 'sans'}
                className={font === 'sans' ? 'is-active' : ''}
                onClick={() => applyFont('sans')}
                type="button"
              >
                {messages.fontSans}
              </button>
            </div>
          </div>
          <div className="reader-settings-row">
            <div className="reader-theme-picker" role="group" aria-label={messages.appearance}>
              {(['light', 'sepia', 'dark'] as const).map((option) => (
                <button
                  aria-label={option === 'light' ? messages.themeLight : option === 'sepia' ? messages.themeSepia : messages.themeDark}
                  aria-pressed={theme === option}
                  className={`reader-theme-swatch reader-swatch-${option}${theme === option ? ' is-active' : ''}`}
                  key={option}
                  onClick={() => applyTheme(option)}
                  type="button"
                />
              ))}
            </div>
          </div>
        </div>
      )}

      {status === 'ready' && tocOpen && (
        <nav className="reader-toc" aria-label={messages.contents}>
          <div className="reader-toc-heading">{messages.contents}</div>
          <ul>
            {toc.map((item, index) => (
              <li key={item.id ?? `${item.href}-${index}`}>
                <button onClick={() => jumpTo(item.href)} type="button">
                  {item.label.trim() || `Chapter ${index + 1}`}
                </button>
              </li>
            ))}
            {toc.length === 0 && <li className="reader-toc-empty">{messages.loadError}</li>}
          </ul>
        </nav>
      )}
      {(tocOpen || settingsOpen) && (
        <button
          aria-hidden="true"
          className="reader-scrim"
          onClick={() => {setTocOpen(false); setSettingsOpen(false);}}
          tabIndex={-1}
          type="button"
        />
      )}

      <div className="reader-stage" style={{background: surface.page}}>
        {status === 'loading' && <p className="reader-status">{messages.loading}</p>}
        {status === 'purchase' && (
          <div className="reader-status reader-status-card">
            <p>{messages.purchaseRequired}</p>
            <p className="reader-status-detail">{messages.purchaseRequiredBody}</p>
            <Link className="portal-primary-button reader-status-link" href={`/${locale}/books/${bookId}`}>
              {messages.viewBook}
            </Link>
          </div>
        )}
        {status === 'error' && <p className="reader-status">{messages.loadError}</p>}
        {status === 'ready' && (
          <>
            <button
              aria-label={messages.previousPage}
              className="reader-turn reader-turn-prev"
              onClick={pagePrev}
              type="button"
            />
            <button
              aria-label={messages.nextPage}
              className="reader-turn reader-turn-next"
              onClick={pageNext}
              type="button"
            />
          </>
        )}
        <div
          className="reader-view"
          onTouchEnd={onTouchEnd}
          onTouchStart={onTouchStart}
          ref={viewRef}
        />
      </div>

      {status === 'ready' && breakNotice && (
        <div className="reader-break-banner" role="status">
          <div className="reader-break-banner__copy">
            <strong>{messages.readingBreakTitle}</strong>
            <p>{messages.readingBreakBody}</p>
          </div>
          <button
            className="reader-break-banner__action"
            onClick={dismissBreakNotice}
            type="button"
          >
            {messages.readingBreakContinue}
          </button>
        </div>
      )}

      {status === 'ready' && (
        <footer className="reader-progress">
          <input
            aria-label={messages.progress}
            disabled={!locationsReady}
            max={100}
            min={0}
            onChange={(event) => {
              const value = Number(event.target.value);
              setProgress(value);
              syncTimeLeft(value);
            }}
            onKeyUp={(event) => onProgressChange(Number((event.target as HTMLInputElement).value))}
            onMouseUp={(event) => onProgressChange(Number((event.target as HTMLInputElement).value))}
            onTouchEnd={(event) => onProgressChange(Number((event.target as HTMLInputElement).value))}
            step={0.5}
            type="range"
            value={progress}
          />
          <div className="reader-progress-meta">
            {timeLeftLabel && (
              <span className="reader-progress-time">{timeLeftLabel}</span>
            )}
            <span className="reader-progress-value">{Math.round(progress)}%</span>
          </div>
        </footer>
      )}
    </main>
  );
}
