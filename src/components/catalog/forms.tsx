'use client';

import {useTranslations} from 'next-intl';
import {FormEvent, useState} from 'react';

async function postJson(url: string, body: Record<string, unknown>) {
  const response = await fetch(url, {
    method: 'POST',
    headers: {'Content-Type': 'application/json'},
    body: JSON.stringify(body)
  });
  if (!response.ok) {
    const data = await response.json().catch(() => ({})) as {error?: string};
    throw new Error(data.error || 'error');
  }
}

export function NewsletterSignup({locale, source = 'site', compact = false}: {locale: string; source?: string; compact?: boolean}) {
  const t = useTranslations('Discovery');
  const [state, setState] = useState<'idle' | 'sending' | 'done'>('idle');
  const [error, setError] = useState('');

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = Object.fromEntries(new FormData(event.currentTarget));
    setState('sending');
    setError('');
    try {
      await postJson('/api/newsletter', {
        email: data.email,
        consent: data.consent === 'on',
        website: data.website,
        locale,
        source
      });
      setState('done');
    } catch (submitError) {
      setError(submitError instanceof Error && submitError.message !== 'error' ? submitError.message : t('formError'));
      setState('idle');
    }
  }

  if (state === 'done') return <p className="newsletter-done" role="status">{t('newsletterThanks')}</p>;
  return (
    <form className={`newsletter-form${compact ? ' newsletter-form--compact' : ''}`} onSubmit={submit}>
      <label htmlFor={`newsletter-email-${source}`}>{t('newsletterEmail')}</label>
      <div>
        <input id={`newsletter-email-${source}`} name="email" type="email" required maxLength={320} autoComplete="email" />
        <button type="submit" disabled={state === 'sending'}>{state === 'sending' ? t('sending') : t('subscribe')}</button>
      </div>
      <label className="checkbox-field">
        <input type="checkbox" name="consent" required />
        <span>{t('newsletterConsent')}</span>
      </label>
      <input className="visually-hidden" tabIndex={-1} autoComplete="off" name="website" aria-hidden="true" />
      {error && <p className="portal-error" role="alert">{error}</p>}
    </form>
  );
}

const topics = ['general', 'correction', 'takedown', 'publisher-claim', 'privacy', 'partnership'] as const;

export function ContactForm({locale, initialTopic, initialPage}: {locale: string; initialTopic?: string; initialPage?: string}) {
  const t = useTranslations('Discovery');
  const [state, setState] = useState<'idle' | 'sending' | 'done'>('idle');
  const [error, setError] = useState('');
  const [topic, setTopic] = useState(topics.includes(initialTopic as (typeof topics)[number]) ? initialTopic! : 'general');

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = Object.fromEntries(new FormData(event.currentTarget));
    setState('sending');
    setError('');
    try {
      await postJson('/api/contact', {...data, locale});
      setState('done');
    } catch (submitError) {
      setError(submitError instanceof Error && submitError.message !== 'error' ? submitError.message : t('formError'));
      setState('idle');
    }
  }

  if (state === 'done') return <p className="dashboard-notice" role="status">{t('contactThanks')}</p>;
  return (
    <form className="portal-form contact-form" onSubmit={submit}>
      <label>
        <span>{t('contactTopic')}</span>
        <select name="topic" value={topic} onChange={(event) => setTopic(event.target.value)}>
          {topics.map((value) => <option key={value} value={value}>{t(`topic_${value}`)}</option>)}
        </select>
      </label>
      <p className="form-hint">{t(`topicHint_${topic}`)}</p>
      <div className="form-grid">
        <label><span>{t('contactName')}</span><input name="name" required maxLength={160} autoComplete="name" /></label>
        <label><span>{t('contactEmail')}</span><input name="email" type="email" required maxLength={320} autoComplete="email" /></label>
      </div>
      {(topic === 'publisher-claim' || topic === 'partnership') && (
        <label><span>{t('contactOrganization')}</span><input name="organization" maxLength={200} autoComplete="organization" /></label>
      )}
      {(topic === 'correction' || topic === 'takedown' || topic === 'publisher-claim') && (
        <label>
          <span>{t('contactPageUrl')}</span>
          <input name="pageUrl" type="url" maxLength={2048} defaultValue={initialPage} placeholder="https://" />
        </label>
      )}
      <label>
        <span>{t('contactMessage')}</span>
        <textarea name="message" required minLength={10} maxLength={5000} rows={7} />
      </label>
      <input className="visually-hidden" tabIndex={-1} autoComplete="off" name="website" aria-hidden="true" />
      <p className="form-hint">{t('contactPrivacy')}</p>
      {error && <p className="portal-error" role="alert">{error}</p>}
      <button className="portal-primary-button" type="submit" disabled={state === 'sending'}>
        {state === 'sending' ? t('sending') : t('sendMessage')}
      </button>
    </form>
  );
}
