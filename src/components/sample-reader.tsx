'use client';

import Link from 'next/link';
import {Link as LocaleLink} from '@/i18n/navigation';
import {useTranslations} from 'next-intl';
import {useCallback, useEffect, useLayoutEffect, useRef, useState} from 'react';
import {sendCatalogEvent} from '@/components/catalog-events';

type Sample = {
  title: string;
  author: string;
  language: string;
  html: string;
  file: {type: 'pdf' | 'epub'; url: string} | null;
};
type Heading = {id: string; text: string; level: number};
type Theme = 'light' | 'sepia' | 'dark';

const prefsKey = 'krabben-reader-preferences-v1';
const fontSizes = [15, 17, 19, 22, 25];
const gap = 64;
/** Rights-cleared preview length for uploaded EPUB samples (full book file, capped in the reader). */
const SAMPLE_MAX_EPUB_PAGES = 15;

function readPrefs(): {fontIndex: number; theme: Theme} {
  try {
    const value = JSON.parse(localStorage.getItem(prefsKey) ?? '{}') as {fontIndex?: number; theme?: Theme};
    return {
      fontIndex: typeof value.fontIndex === 'number' && fontSizes[value.fontIndex] ? value.fontIndex : 1,
      theme: value.theme === 'sepia' || value.theme === 'dark' ? value.theme : 'light'
    };
  } catch {
    return {fontIndex: 1, theme: 'light'};
  }
}

const epubInk: Record<Theme, string> = {light: '#1f1d18', sepia: '#43371f', dark: '#e3dfd5'};

function sampleSpreadMode(width: number) {
  return width >= 820 ? 'auto' : 'none';
}

/** Paginated EPUB sample; scripts inside the file are never executed. */
function EpubSample({url, fontSize, theme, controlsRef, onPosition, onError}: {
  url: string;
  fontSize: number;
  theme: Theme;
  controlsRef: React.RefObject<{next: () => void; prev: () => void} | null>;
  onPosition: (position: {atStart: boolean; atEnd: boolean; percent: number}) => void;
  onError: () => void;
}) {
  const hostRef = useRef<HTMLDivElement>(null);
  const renditionRef = useRef<import('epubjs').Rendition | null>(null);
  const pagesShownRef = useRef(0);
  const sampleEndedRef = useRef(false);
  const initial = useRef({fontSize, theme});
  const callbacks = useRef({onPosition, onError});
  useEffect(() => {
    callbacks.current = {onPosition, onError};
  });

  useEffect(() => {
    let cancelled = false;
    let book: import('epubjs').Book | null = null;
    let resizeObserver: ResizeObserver | undefined;
    (async () => {
      const [{default: ePub}, response] = await Promise.all([import('epubjs'), fetch(url)]);
      if (!response.ok) throw new Error('unavailable');
      const buffer = await response.arrayBuffer();
      if (cancelled || !hostRef.current) return;
      const host = hostRef.current;
      book = ePub(buffer);
      const rendition = book.renderTo(host, {
        width: '100%',
        height: '100%',
        flow: 'paginated',
        spread: sampleSpreadMode(host.clientWidth),
        minSpreadWidth: 820,
        allowScriptedContent: false
      });
      renditionRef.current = rendition;
      for (const [name, ink] of Object.entries(epubInk)) {
        rendition.themes.register(name, {
          body: {color: ink, background: 'transparent', 'line-height': '1.6', 'font-family': 'Georgia, "Times New Roman", serif'},
          a: {color: 'inherit'}
        });
      }
      rendition.themes.select(initial.current.theme);
      rendition.themes.fontSize(`${initial.current.fontSize}px`);
      const goNext = () => {
        if (sampleEndedRef.current) return;
        void rendition.next();
      };
      const goPrev = () => void rendition.prev();
      controlsRef.current = {next: goNext, prev: goPrev};
      rendition.on('relocated', (value) => {
        const location = value as import('epubjs').RenditionLocation;
        const displayed = location.start?.displayed;
        pagesShownRef.current += 1;
        if (pagesShownRef.current >= SAMPLE_MAX_EPUB_PAGES) sampleEndedRef.current = true;
        const atSampleEnd = sampleEndedRef.current || Boolean(location.atEnd);
        const samplePercent = Math.min(
          100,
          Math.round((pagesShownRef.current / SAMPLE_MAX_EPUB_PAGES) * 100)
        );
        const percent = atSampleEnd
          ? 100
          : book?.locations.length()
            ? Math.min(samplePercent, Math.round(book.locations.percentageFromCfi(location.start.cfi) * 100))
            : displayed?.total
              ? Math.min(samplePercent, Math.round((displayed.page / displayed.total) * 100))
              : samplePercent;
        callbacks.current.onPosition({
          atStart: Boolean(location.atStart),
          atEnd: atSampleEnd,
          percent
        });
      });
      await rendition.display();
      const resize = () => {
        if (!hostRef.current) return;
        const {clientWidth, clientHeight} = hostRef.current;
        rendition.spread(sampleSpreadMode(clientWidth));
        rendition.resize(clientWidth, clientHeight);
      };
      resizeObserver = new ResizeObserver(resize);
      resizeObserver.observe(host);
      void book.ready.then(() => book?.locations.generate(1200)).catch(() => undefined);
    })().catch(() => {
      if (!cancelled) callbacks.current.onError();
    });
    return () => {
      cancelled = true;
      resizeObserver?.disconnect();
      controlsRef.current = null;
      renditionRef.current = null;
      pagesShownRef.current = 0;
      sampleEndedRef.current = false;
      book?.destroy();
    };
  }, [url, controlsRef]);

  useEffect(() => {
    renditionRef.current?.themes.select(theme);
  }, [theme]);

  useEffect(() => {
    renditionRef.current?.themes.fontSize(`${fontSize}px`);
  }, [fontSize]);

  return <div className="sample-reader-epub" ref={hostRef} />;
}

/** Opens the rights-cleared sample of a product in a paginated, Kindle-style reader. */
export function ReadSampleButton({bookId}: {bookId: string; title: string}) {
  const t = useTranslations('Reader');
  return (
    <LocaleLink className="read-sample-button" href={`/sample/${bookId}`}>
      <svg aria-hidden="true" viewBox="0 0 24 24"><path d="M3 5.5C5.5 4 8.5 4 12 6c3.5-2 6.5-2 9-.5V19c-2.5-1.5-5.5-1.5-9 .5-3.5-2-6.5-2-9-.5z" /><path d="M12 6v13.5" /></svg>
      {t('readSample')}
    </LocaleLink>
  );
}

export function SampleReaderPage({bookId, title, locale}: {bookId: string; title: string; locale: string}) {
  return (
    <SampleReader
      backHref={`/${locale}/books/${encodeURIComponent(bookId)}`}
      bookId={bookId}
      title={title}
      variant="page"
    />
  );
}

function SampleReader({
  bookId,
  title,
  variant,
  backHref,
  onClose
}: {
  bookId: string;
  title: string;
  variant: 'modal' | 'page';
  backHref?: string;
  onClose?: () => void;
}) {
  const t = useTranslations('Reader');
  const dialogRef = useRef<HTMLDialogElement>(null);
  const viewportRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const [sample, setSample] = useState<Sample | null>(null);
  const [state, setState] = useState<'loading' | 'ready' | 'error'>('loading');
  const [page, setPage] = useState(0);
  const [pageCount, setPageCount] = useState(1);
  // The reader only mounts after a click, so browser storage is available here.
  const [fontIndex, setFontIndex] = useState(() => readPrefs().fontIndex);
  const [theme, setTheme] = useState<Theme>(() => readPrefs().theme);
  const [panel, setPanel] = useState<'none' | 'toc' | 'search' | 'display'>('none');
  const [headings, setHeadings] = useState<Heading[]>([]);
  const [query, setQuery] = useState('');
  const [chromeHidden, setChromeHidden] = useState(false);
  const touchRef = useRef<{x: number; y: number} | null>(null);

  useEffect(() => {
    if (variant === 'modal') dialogRef.current?.showModal();
    void sendCatalogEvent({type: 'sample_open', id: bookId});
    let active = true;
    fetch(`/api/books/${encodeURIComponent(bookId)}/sample`)
      .then(async (response) => {
        if (!response.ok) throw new Error('unavailable');
        return response.json() as Promise<Sample>;
      })
      .then((data) => {
        if (!active) return;
        setSample(data);
        setState('ready');
      })
      .catch(() => active && setState('error'));
    return () => {
      active = false;
    };
  }, [bookId, variant]);

  useEffect(() => {
    const className = variant === 'page' ? 'sample-reader-active' : 'reader-active';
    document.body.classList.add(className);
    return () => document.body.classList.remove(className);
  }, [variant]);

  useEffect(() => {
    try {
      localStorage.setItem(prefsKey, JSON.stringify({fontIndex, theme}));
    } catch {
      // Preferences are optional.
    }
  }, [fontIndex, theme]);

  const spreadWidth = useCallback(() => (viewportRef.current?.clientWidth ?? 0) + gap, []);

  // Recalculate pagination whenever layout inputs change.
  const paginate = useCallback(() => {
    const viewport = viewportRef.current;
    const content = contentRef.current;
    if (!viewport || !content) return;
    const width = spreadWidth();
    const count = Math.max(1, Math.round((content.scrollWidth + gap) / width));
    setPageCount(count);
    setPage((current) => Math.min(current, count - 1));
  }, [spreadWidth]);

  useLayoutEffect(() => {
    if (state !== 'ready' || !contentRef.current) return;
    const nodes = [...contentRef.current.querySelectorAll('h2, h3')];
    setHeadings(nodes.map((node, index) => {
      node.id = `reader-heading-${index}`;
      return {id: node.id, text: node.textContent?.trim() ?? '', level: node.tagName === 'H2' ? 2 : 3};
    }).filter((heading) => heading.text));
    paginate();
    const observer = new ResizeObserver(paginate);
    if (viewportRef.current) observer.observe(viewportRef.current);
    return () => observer.disconnect();
  }, [state, fontIndex, paginate]);

  useEffect(() => {
    const viewport = viewportRef.current;
    if (viewport) viewport.scrollTo({left: page * spreadWidth(), behavior: 'smooth'});
  }, [page, spreadWidth, fontIndex]);

  const go = useCallback((delta: number) => {
    setPage((current) => Math.min(Math.max(current + delta, 0), pageCount - 1));
  }, [pageCount]);

  function jumpTo(element: Element | null) {
    const viewport = viewportRef.current;
    if (!element || !viewport) return;
    const offset = (element as HTMLElement).offsetLeft;
    setPage(Math.min(Math.floor(offset / spreadWidth()), pageCount - 1));
    setPanel('none');
  }

  const [matches, setMatches] = useState<Array<{index: number; node: Element; excerpt: string}>>([]);

  function search(value: string) {
    setQuery(value);
    const term = value.trim().toLocaleLowerCase();
    if (term.length < 2 || !contentRef.current) {
      setMatches([]);
      return;
    }
    setMatches([...contentRef.current.querySelectorAll('p, li, h2, h3, h4, blockquote')]
      .filter((node) => node.textContent?.toLocaleLowerCase().includes(term))
      .slice(0, 30)
      .map((node, index) => {
        const text = node.textContent ?? '';
        const at = text.toLocaleLowerCase().indexOf(term);
        return {index, node, excerpt: `${at > 40 ? '…' : ''}${text.slice(Math.max(0, at - 40), at + term.length + 60)}…`};
      }));
  }

  const mode: 'html' | 'pdf' | 'epub' = sample?.file ? sample.file.type : 'html';
  const [epubPosition, setEpubPosition] = useState({atStart: true, atEnd: false, percent: 0});
  const epubControls = useRef<{next: () => void; prev: () => void} | null>(null);
  const percent = mode === 'epub' ? epubPosition.percent : pageCount > 1 ? Math.round((page / (pageCount - 1)) * 100) : 100;
  const turn = (delta: number) => {
    if (mode === 'epub') {
      if (delta > 0) epubControls.current?.next(); else epubControls.current?.prev();
    } else {
      go(delta);
    }
  };

  function onViewportTouchStart(event: React.TouchEvent) {
    const touch = event.touches[0];
    touchRef.current = {x: touch.clientX, y: touch.clientY};
  }

  function onViewportTouchEnd(event: React.TouchEvent) {
    const start = touchRef.current;
    touchRef.current = null;
    if (!start || mode === 'pdf') return;
    const touch = event.changedTouches[0];
    const dx = touch.clientX - start.x;
    const dy = touch.clientY - start.y;
    if (Math.abs(dx) >= 48 && Math.abs(dx) > Math.abs(dy) * 1.35) {
      const forward = document.dir === 'rtl' ? dx > 0 : dx < 0;
      turn(forward ? 1 : -1);
      return;
    }
    if (Math.abs(dx) < 12 && Math.abs(dy) < 12) {
      setChromeHidden((hidden) => !hidden);
      setPanel('none');
    }
  }

  const rootClass = [
    'sample-reader',
    `sample-reader--${theme}`,
    variant === 'page' ? 'sample-reader--page' : undefined,
    chromeHidden ? 'sample-reader--immersive' : undefined
  ].filter(Boolean).join(' ');

  const keyHandler = (event: React.KeyboardEvent) => {
    if ((event.target as HTMLElement).tagName === 'INPUT') return;
    if (mode === 'pdf') return;
    if (event.key === 'ArrowRight' || event.key === 'PageDown') turn(1);
    if (event.key === 'ArrowLeft' || event.key === 'PageUp') turn(-1);
  };

  const inner = (
    <>
      <p className="sample-reader-banner">{t('sampleBanner')}</p>
      <header className="sample-reader-toolbar">
        {variant === 'page' && backHref ? (
          <Link className="sample-reader-back" href={backHref}>
            <span aria-hidden="true">‹</span> {t('backToBook')}
          </Link>
        ) : (
          <button className="sample-reader-back" type="button" onClick={onClose}>
            <span aria-hidden="true">‹</span> {t('backToStore')}
          </button>
        )}
        <h2 className="sample-reader-title">{sample?.title ?? title}</h2>
        <div className="sample-reader-tools">
          {mode === 'html' && (
            <>
              <button type="button" aria-label={t('contents')} aria-pressed={panel === 'toc'}
                onClick={() => setPanel(panel === 'toc' ? 'none' : 'toc')}>
                <svg aria-hidden="true" viewBox="0 0 24 24"><path d="M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01" /></svg>
              </button>
              <button type="button" aria-label={t('search')} aria-pressed={panel === 'search'}
                onClick={() => setPanel(panel === 'search' ? 'none' : 'search')}>
                <svg aria-hidden="true" viewBox="0 0 24 24"><circle cx="10.8" cy="10.8" r="6.8" /><path d="m16 16 4.5 4.5" /></svg>
              </button>
            </>
          )}
          {mode !== 'pdf' && (
            <button type="button" className="sample-reader-aa" aria-label={t('display')} aria-pressed={panel === 'display'}
              onClick={() => setPanel(panel === 'display' ? 'none' : 'display')}>
              Aa
            </button>
          )}
          {mode === 'pdf' && sample?.file && (
            <a className="sample-reader-open" href={sample.file.url} target="_blank" rel="noopener" aria-label={t('openInNewTab')}>
              <svg aria-hidden="true" viewBox="0 0 24 24"><path d="M14 5h5v5M19 5l-8 8M18 14v5H5V6h5" /></svg>
              <span>{t('openInNewTab')}</span>
            </a>
          )}
        </div>
      </header>

      {panel === 'toc' && (
        <nav className="sample-reader-panel" aria-label={t('contents')}>
          <h3>{t('contents')}</h3>
          {headings.length === 0 ? <p>{t('noContents')}</p> : (
            <ol>
              {headings.map((heading) => (
                <li key={heading.id} className={heading.level === 3 ? 'is-sub' : undefined}>
                  <button type="button" onClick={() => jumpTo(document.getElementById(heading.id))}>{heading.text}</button>
                </li>
              ))}
            </ol>
          )}
        </nav>
      )}
      {panel === 'search' && (
        <div className="sample-reader-panel" role="search">
          <label>
            <span className="visually-hidden">{t('searchLabel')}</span>
            <input autoFocus type="search" value={query} maxLength={80} placeholder={t('searchLabel')}
              onChange={(event) => search(event.target.value)} />
          </label>
          {query.trim().length >= 2 && (
            <p aria-live="polite">{t('matches', {count: matches.length})}</p>
          )}
          <ol>
            {matches.map((match) => (
              <li key={match.index}>
                <button type="button" onClick={() => jumpTo(match.node)}>{match.excerpt}</button>
              </li>
            ))}
          </ol>
        </div>
      )}
      {panel === 'display' && (
        <div className="sample-reader-panel sample-reader-display" role="group" aria-label={t('display')}>
          <div className="sample-reader-font">
            <span>{t('textSize')}</span>
            <button type="button" aria-label={t('smaller')} disabled={fontIndex === 0}
              onClick={() => setFontIndex((index) => Math.max(0, index - 1))}>A−</button>
            <button type="button" aria-label={t('larger')} disabled={fontIndex === fontSizes.length - 1}
              onClick={() => setFontIndex((index) => Math.min(fontSizes.length - 1, index + 1))}>A+</button>
          </div>
          <div className="sample-reader-themes">
            <span>{t('theme')}</span>
            {(['light', 'sepia', 'dark'] as const).map((option) => (
              <button key={option} type="button" className={`theme-${option}`} aria-pressed={theme === option}
                onClick={() => setTheme(option)}>{t(`theme_${option}`)}</button>
            ))}
          </div>
        </div>
      )}

      <div className={`sample-reader-stage sample-reader-stage--${mode}`}>
        {mode !== 'pdf' && (
          <button className="sample-reader-turn sample-reader-turn--prev" type="button" aria-label={t('previousPage')}
            disabled={mode === 'epub' ? epubPosition.atStart : page === 0} onClick={() => turn(-1)}>
            <span aria-hidden="true">‹</span>
          </button>
        )}
        <div
          className="sample-reader-viewport"
          onTouchEnd={onViewportTouchEnd}
          onTouchStart={onViewportTouchStart}
          ref={viewportRef}
        >
          {state === 'loading' && <p className="sample-reader-status">{t('sampleLoading')}</p>}
          {state === 'error' && <p className="sample-reader-status">{t('unavailable')}</p>}
          {state === 'ready' && sample?.file?.type === 'pdf' && (
            <iframe className="sample-reader-pdf" src={`${sample.file.url}#view=FitH`} title={t('dialogLabel', {title})} />
          )}
          {state === 'ready' && sample?.file?.type === 'epub' && (
            <EpubSample
              url={sample.file.url}
              fontSize={fontSizes[fontIndex]}
              theme={theme}
              controlsRef={epubControls}
              onPosition={setEpubPosition}
              onError={() => setState('error')}
            />
          )}
          {state === 'ready' && sample && mode === 'html' && (
            <div
              ref={contentRef}
              className="sample-reader-content"
              lang={sample.language}
              dir="auto"
              style={{fontSize: `${fontSizes[fontIndex]}px`, columnGap: `${gap}px`}}
              dangerouslySetInnerHTML={{__html: sample.html}}
            />
          )}
        </div>
        {mode !== 'pdf' && (
          <button className="sample-reader-turn sample-reader-turn--next" type="button" aria-label={t('nextPage')}
            disabled={mode === 'epub' ? epubPosition.atEnd : page >= pageCount - 1} onClick={() => turn(1)}>
            <span aria-hidden="true">›</span>
          </button>
        )}
      </div>

      {mode === 'html' && (
        <footer className="sample-reader-footer">
          <input
            type="range"
            min={0}
            max={Math.max(0, pageCount - 1)}
            value={page}
            aria-label={t('location')}
            aria-valuetext={t('locationValue', {current: page + 1, total: pageCount, percent})}
            onChange={(event) => setPage(Number(event.target.value))}
            style={{'--reader-progress': `${percent}%`} as React.CSSProperties}
          />
          <p>{t('locationValue', {current: page + 1, total: pageCount, percent})}</p>
          {page >= pageCount - 1 && state === 'ready' && <p className="sample-reader-end">{t('endOfSample')}</p>}
        </footer>
      )}
      {mode === 'epub' && state === 'ready' && (
        <footer className="sample-reader-footer">
          <div className="sample-reader-meter" aria-hidden="true"><span style={{width: `${percent}%`}} /></div>
          <p>{t('percentRead', {percent})}</p>
          {epubPosition.atEnd && (
            <p className="sample-reader-end">
              {t('endOfSample')}
              {backHref ? (
                <>
                  {' '}
                  <Link href={backHref}>{t('viewBook')}</Link>
                </>
              ) : null}
            </p>
          )}
        </footer>
      )}
    </>
  );

  if (variant === 'page') {
    return (
      <main aria-label={t('dialogLabel', {title})} className={rootClass} onKeyDown={keyHandler}>
        {inner}
      </main>
    );
  }

  return (
    <dialog
      ref={dialogRef}
      aria-label={t('dialogLabel', {title})}
      className={rootClass}
      onCancel={(event) => {
        event.preventDefault();
        if (panel !== 'none') setPanel('none');
        else onClose?.();
      }}
      onKeyDown={keyHandler}
    >
      {inner}
    </dialog>
  );
}

