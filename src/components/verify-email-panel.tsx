'use client';

import Link from 'next/link';
import {useEffect, useRef, useState} from 'react';

export type VerifyMessages = {
  verifyTitle: string;
  verifying: string;
  verifyDone: string;
  verifyDoneBody: string;
  verifyExpired: string;
  verifyInvalid: string;
  goToAccount: string;
  tryAgain: string;
};

type VerifyState = 'working' | 'done' | 'expired' | 'invalid' | 'error';

export function VerifyEmailPanel({
  locale,
  userId,
  secret,
  messages
}: {
  locale: string;
  userId: string;
  secret: string;
  messages: VerifyMessages;
}) {
  const [state, setState] = useState<VerifyState>(userId && secret ? 'working' : 'invalid');
  const started = useRef(false);

  useEffect(() => {
    if (started.current || !userId || !secret) return;
    started.current = true;
    fetch('/api/auth/verify-email', {
      method: 'POST',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify({userId, secret, locale})
    })
      .then(async (response) => {
        if (response.ok) return setState('done');
        const result = await response.json().catch(() => ({})) as {error?: string};
        setState(result.error === 'expired' ? 'expired' : result.error === 'invalid' ? 'invalid' : 'error');
      })
      .catch(() => setState('error'));
  }, [userId, secret, locale]);

  const failure = state === 'expired' ? messages.verifyExpired
    : state === 'invalid' ? messages.verifyInvalid
      : state === 'error' ? messages.tryAgain : '';

  return (
    <section className="portal-panel auth-entry-card verify-email-card" aria-live="polite">
      <h1>{state === 'done' ? messages.verifyDone : messages.verifyTitle}</h1>
      {state === 'working' && (
        <p className="verify-email-progress">
          <span className="verify-email-spinner" aria-hidden="true" />
          {messages.verifying}
        </p>
      )}
      {state === 'done' && <p className="auth-forgot-intro">{messages.verifyDoneBody}</p>}
      {failure && <p className="portal-error" role="alert">{failure}</p>}
      {state !== 'working' && (
        <p className="portal-switch">
          <Link className="portal-text-button" href={`/${locale}/account`}>
            {messages.goToAccount}
          </Link>
        </p>
      )}
    </section>
  );
}
