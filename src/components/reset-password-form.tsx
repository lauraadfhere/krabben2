'use client';

import Link from 'next/link';
import {FormEvent, useState} from 'react';

export type ResetMessages = {
  resetTitle: string;
  newPassword: string;
  showPassword: string;
  hidePassword: string;
  resetPassword: string;
  resetting: string;
  resetDone: string;
  resetDoneBody: string;
  invalidResetLink: string;
  backToSignIn: string;
  goToAccount: string;
  tryAgain: string;
};

type ResetPasswordFormProps = {
  locale: string;
  userId: string;
  secret: string;
  messages: ResetMessages;
};

export function ResetPasswordForm({locale, userId, secret, messages}: ResetPasswordFormProps) {
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [done, setDone] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');
    setIsSubmitting(true);

    try {
      const formData = new FormData(event.currentTarget);
      const response = await fetch('/api/auth/reset-password', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({
          userId,
          secret,
          password: formData.get('password')
        })
      });
      const result = await response.json() as {error?: string};
      if (!response.ok) {
        setError(result.error ?? messages.tryAgain);
        return;
      }
      setDone(true);
    } catch {
      setError(messages.tryAgain);
    } finally {
      setIsSubmitting(false);
    }
  }

  if (done) {
    return (
      <section className="portal-panel auth-entry-card">
        <h1>{messages.resetDone}</h1>
        <p className="auth-forgot-intro">{messages.resetDoneBody}</p>
        <p className="portal-switch">
          <Link className="portal-text-button" href={`/${locale}/account`}>
            {messages.goToAccount}
          </Link>
        </p>
      </section>
    );
  }

  return (
    <section className="portal-panel auth-entry-card">
      <h1>{messages.resetTitle}</h1>
      <form className="portal-form" onSubmit={submit}>
        <label>
          <span className="auth-password-label-row">
            <span>{messages.newPassword}</span>
            <button
              aria-pressed={showPassword}
              className="auth-password-toggle"
              onClick={() => setShowPassword((visible) => !visible)}
              type="button"
            >
              {showPassword ? messages.hidePassword : messages.showPassword}
            </button>
          </span>
          <input
            autoComplete="new-password"
            name="password"
            type={showPassword ? 'text' : 'password'}
            minLength={8}
            maxLength={256}
            required
          />
        </label>
        {error && <p className="portal-error" role="alert">{error}</p>}
        <button className="portal-primary-button" disabled={isSubmitting} type="submit">
          {isSubmitting ? messages.resetting : messages.resetPassword}
        </button>
      </form>
      <p className="portal-switch">
        <Link className="portal-text-button" href={`/${locale}/account/access`}>
          {messages.backToSignIn}
        </Link>
      </p>
    </section>
  );
}
