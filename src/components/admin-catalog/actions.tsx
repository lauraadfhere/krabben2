'use client';

import {useRouter} from 'next/navigation';
import {useState} from 'react';
import {useCatalogLabels} from '@/components/admin-catalog/field-input';

/** Runs the polite link checker for specific links (or the least recently checked batch). */
export function LinkCheckButton({linkIds}: {linkIds?: string[]}) {
  const {t} = useCatalogLabels();
  const router = useRouter();
  const [state, setState] = useState<'idle' | 'running' | 'done' | 'error'>('idle');
  const [summary, setSummary] = useState('');
  return (
    <span className="admin-inline-action">
      <button
        type="button"
        className="community-outline-button"
        disabled={state === 'running'}
        onClick={async () => {
          setState('running');
          const response = await fetch('/api/admin/link-check', {
            method: 'POST',
            headers: {'Content-Type': 'application/json'},
            body: JSON.stringify({linkIds})
          });
          const body = await response.json().catch(() => ({})) as {results?: unknown[]; error?: string};
          if (!response.ok) {
            setState('error');
            setSummary(body.error ?? t('saveFailed'));
            return;
          }
          setState('done');
          setSummary(t('linksChecked', {count: body.results?.length ?? 0}));
          router.refresh();
        }}
      >
        {state === 'running' ? t('checking') : t('checkLinks')}
      </button>
      {summary && <span role="status" className={state === 'error' ? 'portal-error' : 'form-hint'}>{summary}</span>}
    </span>
  );
}
