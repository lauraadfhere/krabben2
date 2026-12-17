export const readerPositionKey = (bookId: string) => `krabben-reader-pos:${bookId}`;

export type StoredReaderPosition = {
  cfi: string;
  progress: number;
  updatedAt: number;
  /** TOC section title when the EPUB navigation map provides one. */
  chapterLabel?: string;
  /** Time spent in this book on this device (milliseconds). */
  totalReadingMs?: number;
};

export function parseStoredPosition(raw: string | null): StoredReaderPosition | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as Partial<StoredReaderPosition>;
    if (
      typeof parsed.cfi === 'string' &&
      parsed.cfi.length > 0 &&
      typeof parsed.progress === 'number' &&
      typeof parsed.updatedAt === 'number'
    ) {
      const chapterLabel = typeof parsed.chapterLabel === 'string' && parsed.chapterLabel.trim()
        ? parsed.chapterLabel.trim()
        : undefined;
      const totalReadingMs = typeof parsed.totalReadingMs === 'number' && parsed.totalReadingMs > 0
        ? parsed.totalReadingMs
        : undefined;
      return {
        cfi: parsed.cfi,
        progress: Math.min(100, Math.max(0, parsed.progress)),
        updatedAt: parsed.updatedAt,
        ...(chapterLabel ? {chapterLabel} : {}),
        ...(totalReadingMs ? {totalReadingMs} : {})
      };
    }
  } catch {
  }
  if (raw.startsWith('epubcfi(')) {
    return {cfi: raw, progress: 0, updatedAt: 0};
  }
  return null;
}

export function serializeStoredPosition(value: StoredReaderPosition): string {
  return JSON.stringify(value);
}

/** Merge CFI, progress, chapter, and optional newly elapsed reading time for one book. */
export function upsertReaderPosition(
  bookId: string,
  update: {
    cfi: string;
    progress: number;
    chapterLabel?: string;
    addReadingMs?: number;
  }
): void {
  if (typeof localStorage === 'undefined') return;
  const existing = parseStoredPosition(localStorage.getItem(readerPositionKey(bookId)));
  const added = typeof update.addReadingMs === 'number' && update.addReadingMs > 0 ? update.addReadingMs : 0;
  const totalReadingMs = (existing?.totalReadingMs ?? 0) + added;
  const chapterLabel = update.chapterLabel?.trim() || existing?.chapterLabel;
  const payload: StoredReaderPosition = {
    cfi: update.cfi,
    progress: Math.min(100, Math.max(0, update.progress)),
    updatedAt: Date.now(),
    ...(chapterLabel ? {chapterLabel} : {}),
    ...(totalReadingMs > 0 ? {totalReadingMs} : {})
  };
  localStorage.setItem(readerPositionKey(bookId), serializeStoredPosition(payload));
}

export function listStoredReaderPositions(): Array<{bookId: string} & StoredReaderPosition> {
  if (typeof localStorage === 'undefined') return [];
  const results: Array<{bookId: string} & StoredReaderPosition> = [];
  for (let index = 0; index < localStorage.length; index += 1) {
    const key = localStorage.key(index);
    if (!key?.startsWith('krabben-reader-pos:')) continue;
    const bookId = key.slice('krabben-reader-pos:'.length);
    const parsed = parseStoredPosition(localStorage.getItem(key));
    if (!parsed || !bookId) continue;
    results.push({bookId, ...parsed});
  }
  return results.sort((a, b) => b.updatedAt - a.updatedAt);
}