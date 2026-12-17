export const READER_PACE_STORAGE_KEY = 'krabben-reader-pace';
export const READER_ACTIVITY_STORAGE_KEY = 'krabben-reader-activity';
export const READER_BREAK_EVERY_MS = 25 * 60 * 1000;
export const CHARS_PER_LOCATION = 1024;
export const CHARS_PER_WORD = 5;

const MIN_WPM = 80;
const MAX_WPM = 450;
const DEFAULT_WPM = 220;

export function clampWpm(value: number): number {
  return Math.min(MAX_WPM, Math.max(MIN_WPM, value));
}

export function readStoredWpm(): number {
  try {
    if (typeof localStorage === 'undefined') return DEFAULT_WPM;
    const raw = JSON.parse(localStorage.getItem(READER_PACE_STORAGE_KEY) ?? '{}') as {wpm?: number};
    if (typeof raw.wpm === 'number' && Number.isFinite(raw.wpm)) {
      return clampWpm(raw.wpm);
    }
  } catch {
    // private mode / blocked storage
  }
  return DEFAULT_WPM;
}

export function recordReadingActivity(elapsedMs: number): void {
  if (elapsedMs <= 0 || typeof localStorage === 'undefined') return;
  try {
    const current = JSON.parse(localStorage.getItem(READER_ACTIVITY_STORAGE_KEY) ?? '{}') as {
      totalMs?: number;
    };
    const totalMs = (typeof current.totalMs === 'number' ? current.totalMs : 0) + elapsedMs;
    localStorage.setItem(
      READER_ACTIVITY_STORAGE_KEY,
      JSON.stringify({totalMs, updatedAt: Date.now()})
    );
  } catch {
    // ignore
  }
}

export function readReadingActivityMs(): number {
  try {
    if (typeof localStorage === 'undefined') return 0;
    const current = JSON.parse(localStorage.getItem(READER_ACTIVITY_STORAGE_KEY) ?? '{}') as {
      totalMs?: number;
    };
    if (typeof current.totalMs !== 'number' || current.totalMs <= 0) return 0;
    return current.totalMs;
  } catch {
    return 0;
  }
}

export function readReadingActivityMinutes(): number {
  const totalMs = readReadingActivityMs();
  if (totalMs <= 0) return 0;
  return Math.max(1, Math.round(totalMs / 60_000));
}

export function formatAccountReadingDuration(
  totalMs: number,
  labels: {empty: string; minutes: string; hours: string}
): string {
  if (!Number.isFinite(totalMs) || totalMs < 30_000) return labels.empty;
  const totalMinutes = Math.round(totalMs / 60_000);
  if (totalMinutes < 60) {
    return labels.minutes.replace('{minutes}', String(Math.max(1, totalMinutes)));
  }
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  return labels.hours
    .replace('{hours}', String(hours))
    .replace('{minutes}', String(minutes));
}

export function formatBookReadingMinutes(totalMs: number | undefined, label: string): string | null {
  if (!totalMs || totalMs < 15_000) return null;
  const minutes = Math.max(1, Math.round(totalMs / 60_000));
  return label.replace('{minutes}', String(minutes));
}

export function persistWpm(wpm: number): void {
  try {
    if (typeof localStorage === 'undefined') return;
    localStorage.setItem(
      READER_PACE_STORAGE_KEY,
      JSON.stringify({wpm: Math.round(clampWpm(wpm)), updatedAt: Date.now()})
    );
  } catch {
    // ignore
  }
}

export function estimateWordsInBook(locationCount: number): number {
  if (locationCount <= 0) return 0;
  return (locationCount * CHARS_PER_LOCATION) / CHARS_PER_WORD;
}

export function estimateTotalMinutes(locationCount: number, wpm: number): number {
  const words = estimateWordsInBook(locationCount);
  if (words <= 0 || wpm <= 0) return 0;
  return words / wpm;
}

export function minutesRemaining(progressPercent: number, totalMinutes: number): number {
  const fractionLeft = Math.max(0, Math.min(1, 1 - progressPercent / 100));
  return totalMinutes * fractionLeft;
}

/** Blend a fresh pace sample into the reader's long-run WPM estimate. */
export function refineWpm(
  currentWpm: number,
  progressDeltaPercent: number,
  elapsedMs: number,
  totalBookMinutes: number
): number {
  if (
    progressDeltaPercent <= 0.05 ||
    elapsedMs < 3000 ||
    elapsedMs > 120_000 ||
    totalBookMinutes <= 0
  ) {
    return currentWpm;
  }

  const bookMinutesCovered = (progressDeltaPercent / 100) * totalBookMinutes;
  const elapsedMinutes = elapsedMs / 60_000;
  if (bookMinutesCovered <= 0 || elapsedMinutes <= 0) return currentWpm;

  const impliedWpm = currentWpm * (bookMinutesCovered / elapsedMinutes);
  if (!Number.isFinite(impliedWpm)) return currentWpm;

  return clampWpm(currentWpm * 0.82 + impliedWpm * 0.18);
}

export type ReadingTimeLabels = {
  timeLeftUnderOne: string;
  timeLeftMinutes: string;
  timeLeftHoursMinutes: string;
};

export function formatMinutesRemaining(minutes: number, labels: ReadingTimeLabels): string {
  if (!Number.isFinite(minutes) || minutes <= 0) return labels.timeLeftUnderOne;
  if (minutes < 1) return labels.timeLeftUnderOne;

  const rounded = Math.max(1, Math.round(minutes));
  if (rounded < 60) {
    return labels.timeLeftMinutes.replace('{minutes}', String(rounded));
  }

  const hours = Math.floor(rounded / 60);
  const remainder = rounded % 60;
  return labels.timeLeftHoursMinutes
    .replace('{hours}', String(hours))
    .replace('{minutes}', String(remainder));
}