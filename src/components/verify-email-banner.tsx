'use client';

import {useEffect, useState} from 'react';

export type VerifyBannerMessages = {
  verifyBannerTitle: string;
  verifyBannerBody: string;
  resendVerification: string;
  resendingVerification: string;
  verificationResent: string;
  verificationCooldown: string;
  verificationUnavailable: string;
};

export function VerifyEmailBanner({
  locale,
  email,
  messages
}: {
  locale: string;
  email: string;
  messages: VerifyBannerMessages;
}) {
  const [state, setState] = useState<'idle' | 'sending' | 'sent' | 'error'>('idle');
  const [wait, setWait] = useState(0);

  useEffect(() => {
    if (wait <= 0) return;
    const timer = window.setTimeout(() => setWait((seconds) => seconds - 1), 1000);
    return () => window.clearTimeout(timer);
  }, [wait]);

  async function resend() {
    setState('sending');
    try {
      const response = await fetch('/api/auth/resend-verification', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({locale})
      });
      const result = await response.json().catch(() => ({})) as {retryAfter?: number; alreadyVerified?: boolean};
      if (response.ok && result.alreadyVerified) {
        window.location.reload();
        return;
      }
      if (response.status === 429) {
        setWait(result.retryAfter ?? 60);
        setState('idle');
        return;
      }
      if (!response.ok) {
        setState('error');
        return;
      }
      setWait(60);
      setState('sent');
    } catch {
      setState('error');
    }
  }

  return (
    <section className="account-verify-banner" role="region" aria-labelledby="account-verify-title">
      <svg aria-hidden="true" viewBox="0 0 24 24">
        <rect x="3" y="5" width="18" height="14" rx="1.5" />
        <path d="m3.5 6.5 8.5 6.5 8.5-6.5" />
      </svg>
      <div>
        <h2 id="account-verify-title">{messages.verifyBannerTitle}</h2>
        <p>{messages.verifyBannerBody.replace('{email}', email)}</p>
        {state === 'sent' && <p className="account-profile-success" role="status">{messages.verificationResent}</p>}
        {state === 'error' && <p className="portal-error" role="alert">{messages.verificationUnavailable}</p>}
      </div>
      <button
        className="portal-primary-button"
        disabled={state === 'sending' || wait > 0}
        onClick={resend}
        type="button"
      >
        {state === 'sending' ? messages.resendingVerification
          : wait > 0 ? messages.verificationCooldown.replace('{seconds}', String(wait))
            : messages.resendVerification}
      </button>
    </section>
  );
}