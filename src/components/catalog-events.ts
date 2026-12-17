'use client';

const consentKey = 'krabben-cookie-preferences-v1';

/** True when the visitor accepted analytics in the cookie preferences. */
export function analyticsConsentGranted(): boolean {
  try {
    const value = JSON.parse(localStorage.getItem(consentKey) ?? 'null') as {analytics?: unknown} | null;
    return value?.analytics === true;
  } catch {
    return false;
  }
}

type CatalogEvent =
  | {type: 'product_view' | 'guide_view'; id: string}
  | {type: 'search'; query: string; resultCount: number}
  | {type: 'outbound_click'; linkId: string}
  | {type: 'experience_rating'; resultCount: number}
  | {type: 'sample_open'; id: string};

const consentRequired = new Set(['product_view', 'guide_view', 'search']);

/** Sends an anonymous first-party event without delaying navigation. */
export async function sendCatalogEvent(event: CatalogEvent): Promise<void> {
  const consent = analyticsConsentGranted();
  if (consentRequired.has(event.type) && !consent) return;
  try {
    await fetch('/api/events', {
      method: 'POST',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify({...event, consent}),
      keepalive: true
    });
  } catch {
    // Analytics must never break the page.
  }
}
