'use client';

import {useTranslations} from 'next-intl';
import {FormEvent, useEffect, useMemo, useState} from 'react';
import {sendCatalogEvent} from '@/components/catalog-events';
import {QUESTION_LIMITS, QuestionComposer} from '@/components/question-composer';

type Review = {$id: string; $createdAt: string; customerName: string; rating: number; title: string; body: string};
type Question = {
  $id: string;
  $createdAt: string;
  question: string;
  askerName: string;
  answer: string;
  answeredBy: string;
  answeredAt: string | null;
};

function Stars({value, label}: {value: number; label: string}) {
  const rounded = Math.round(value * 2) / 2;
  return (
    <span className="community-stars" role="img" aria-label={label}>
      {[1, 2, 3, 4, 5].map((star) => (
        <span
          key={star}
          aria-hidden="true"
          className={rounded >= star ? 'is-full' : rounded >= star - 0.5 ? 'is-half' : undefined}
        >★</span>
      ))}
    </span>
  );
}

function matchesTerm(term: string, ...values: string[]) {
  return !term || values.some((value) => value.toLocaleLowerCase().includes(term));
}

/**
 * Reviews and questions & answers for a product. Everything customers submit
 * is moderated before it appears; only approved content is loaded here.
 */
export function ProductCommunity({bookId, locale, isDemo = false}: {bookId: string; locale: string; isDemo?: boolean}) {
  const t = useTranslations('Community');
  const [reviews, setReviews] = useState<Review[]>([]);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [state, setState] = useState<'loading' | 'ready' | 'error'>(isDemo ? 'ready' : 'loading');
  const [searchInput, setSearchInput] = useState('');
  const [term, setTerm] = useState('');
  const [starFilter, setStarFilter] = useState<number | null>(null);
  const [form, setForm] = useState<'none' | 'review' | 'question'>('none');
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [rating, setRating] = useState(0);
  const [questionHtml, setQuestionHtml] = useState('');
  const [questionLength, setQuestionLength] = useState(0);
  const [reviewLength, setReviewLength] = useState(0);

  useEffect(() => {
    if (isDemo) return;
    let active = true;
    Promise.all([
      fetch(`/api/books/${encodeURIComponent(bookId)}/reviews`).then((response) =>
        response.ok ? response.json() as Promise<{reviews: Review[]}> : {reviews: []}),
      fetch(`/api/books/${encodeURIComponent(bookId)}/questions`).then((response) =>
        response.ok ? response.json() as Promise<{questions: Question[]}> : {questions: []})
    ])
      .then(([reviewData, questionData]) => {
        if (!active) return;
        setReviews(reviewData.reviews);
        setQuestions(questionData.questions);
        setState('ready');
      })
      .catch(() => active && setState('error'));
    return () => {
      active = false;
    };
  }, [bookId, isDemo]);

  useEffect(() => {
    if (form === 'none') return;
    const target = document.getElementById(`community-${form}-form`);
    if (target && target.getBoundingClientRect().top > window.innerHeight * 0.6) {
      target.scrollIntoView({behavior: 'smooth', block: 'start'});
    }
  }, [form]);

  const average = reviews.length ? reviews.reduce((total, review) => total + review.rating, 0) / reviews.length : 0;
  const histogram = [5, 4, 3, 2, 1].map((star) => {
    const count = reviews.filter((review) => review.rating === star).length;
    return {star, count, percent: reviews.length ? Math.round((count / reviews.length) * 100) : 0};
  });
  const visibleReviews = useMemo(() => reviews.filter((review) =>
    (starFilter === null || review.rating === starFilter) &&
    matchesTerm(term, review.title, review.body, review.customerName)), [reviews, starFilter, term]);
  const visibleQuestions = useMemo(() => questions.filter((question) =>
    matchesTerm(term, question.question, question.answer)), [questions, term]);
  const dateFormat = new Intl.DateTimeFormat(locale, {dateStyle: 'long'});

  async function submit(event: FormEvent<HTMLFormElement>, kind: 'review' | 'question') {
    event.preventDefault();
    const data = Object.fromEntries(new FormData(event.currentTarget));
    if (kind === 'review' && rating === 0) {
      setError(t('chooseRating'));
      return;
    }
    if (kind === 'question' && (questionLength < QUESTION_LIMITS.min || questionLength > QUESTION_LIMITS.max)) {
      setError(questionLength < QUESTION_LIMITS.min
        ? t('composerTooShort', {min: QUESTION_LIMITS.min})
        : t('composerTooLong', {max: QUESTION_LIMITS.max}));
      return;
    }
    setSubmitting(true);
    setError('');
    try {
      const response = await fetch(
        `/api/books/${encodeURIComponent(bookId)}/${kind === 'review' ? 'reviews' : 'questions'}`,
        {
          method: 'POST',
          headers: {'Content-Type': 'application/json'},
          body: JSON.stringify(kind === 'review' ? {...data, rating} : {...data, question: questionHtml})
        }
      );
      if (response.status === 409) throw new Error(t('reviewDuplicate'));
      if (!response.ok) {
        const body = await response.json().catch(() => ({})) as {error?: string};
        throw new Error(body.error || t('submitError'));
      }
      setNotice(kind === 'review' ? t('reviewPending') : t('questionPending'));
      setForm('none');
      setRating(0);
      setQuestionHtml('');
      setQuestionLength(0);
      setReviewLength(0);
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : t('submitError'));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section id="reviews" className="product-community" aria-labelledby="community-title">
      <h2 id="community-title" className="visually-hidden">{t('title')}</h2>

      <form
        className="community-search"
        role="search"
        onSubmit={(event) => {
          event.preventDefault();
          setTerm(searchInput.trim().toLocaleLowerCase());
        }}
      >
        <h3>{t('lookingForInfo')}</h3>
        <div>
          <label className="visually-hidden" htmlFor={`community-search-${bookId}`}>{t('searchPlaceholder')}</label>
          <svg aria-hidden="true" viewBox="0 0 24 24"><circle cx="10.8" cy="10.8" r="6.8" /><path d="m16 16 4.5 4.5" /></svg>
          <input
            id={`community-search-${bookId}`}
            type="search"
            maxLength={80}
            value={searchInput}
            placeholder={t('searchPlaceholder')}
            onChange={(event) => {
              setSearchInput(event.target.value);
              if (!event.target.value) setTerm('');
            }}
          />
          <button type="submit">{t('search')}</button>
        </div>
        {term && (
          <p className="community-search-summary" aria-live="polite">
            {t('searchSummary', {reviews: visibleReviews.length, questions: visibleQuestions.length, term})}
            {' '}<button type="button" onClick={() => { setTerm(''); setSearchInput(''); }}>{t('clear')}</button>
          </p>
        )}
      </form>

      <div className="community-layout">
        <aside className="community-summary">
          <h3>{t('customerReviews')}</h3>
          {reviews.length > 0 && (
            <p className="community-average">
              <Stars value={average} label={t('averageLabel', {value: average.toFixed(1)})} />
              <strong>{t('outOfFive', {value: average.toFixed(1)})}</strong>
            </p>
          )}
          <p className="community-count">{t('ratingCount', {count: reviews.length})}</p>
          {reviews.length > 0 && (
            <ul className="community-histogram">
              {histogram.map(({star, count, percent}) => (
                <li key={star}>
                  <button
                    type="button"
                    aria-pressed={starFilter === star}
                    disabled={count === 0}
                    onClick={() => setStarFilter(starFilter === star ? null : star)}
                  >
                    <span>{t('starLabel', {count: star})}</span>
                    <span className="community-bar" aria-hidden="true"><span style={{width: `${percent}%`}} /></span>
                    <span>{percent}%</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
          <div className="community-cta">
            <h3>{t('reviewThisProduct')}</h3>
            <p>{t('shareThoughts')}</p>
            <button type="button" className="community-outline-button" disabled={isDemo}
              onClick={() => { setForm(form === 'review' ? 'none' : 'review'); setNotice(''); setError(''); }}>
              {t('writeReview')}
            </button>
          </div>
          <div className="community-cta">
            <h3>{t('haveQuestion')}</h3>
            <p>{t('questionHint')}</p>
            <button type="button" className="community-outline-button" disabled={isDemo}
              onClick={() => { setForm(form === 'question' ? 'none' : 'question'); setNotice(''); setError(''); }}>
              {t('askQuestion')}
            </button>
          </div>
        </aside>

        <div className="community-main">
          {notice && <p className="dashboard-notice" role="status">{notice}</p>}
          {form === 'review' && (
            <form id="community-review-form" className="community-form" onSubmit={(event) => submit(event, 'review')}>
              <h3>{t('writeReview')}</h3>
              <fieldset className="community-rating-input">
                <legend>{t('overallRating')}</legend>
                {[1, 2, 3, 4, 5].map((star) => (
                  <label key={star} className={rating >= star ? 'is-active' : undefined}>
                    <input type="radio" name="rating-choice" value={star} checked={rating === star}
                      onChange={() => setRating(star)} />
                    <span aria-hidden="true">★</span>
                    <span className="visually-hidden">{t('starLabel', {count: star})}</span>
                  </label>
                ))}
              </fieldset>
              <label><span>{t('headline')}</span><input name="title" maxLength={120} /></label>
              <label>
                <span>{t('reviewBody')}</span>
                <textarea name="body" required minLength={10} maxLength={3000} rows={5}
                  onChange={(event) => setReviewLength(event.target.value.length)} />
                <small className="community-field-count" data-state={reviewLength >= 10 ? 'ok' : undefined}>
                  {t('composerCount', {count: reviewLength, max: 3000})}
                </small>
              </label>
              <label><span>{t('publicName')}</span><input name="name" maxLength={128} autoComplete="nickname" /></label>
              <p className="form-hint">{t('moderationNote')}</p>
              {error && <p className="portal-error" role="alert">{error}</p>}
              <div className="community-form-actions">
                <button className="portal-primary-button" type="submit" disabled={submitting}>
                  {submitting ? t('submitting') : t('submitReview')}
                </button>
                <button type="button" className="community-link-button" onClick={() => setForm('none')}>{t('cancel')}</button>
              </div>
            </form>
          )}
          {form === 'question' && (
            <form id="community-question-form" className="community-form community-form--question" onSubmit={(event) => submit(event, 'question')}>
              <h3>{t('askQuestion')}</h3>
              <div className="community-rich-field">
                <span className="community-field-label" id="community-question-label">{t('yourQuestion')}</span>
                <QuestionComposer
                  id="community-question"
                  labelledBy="community-question-label"
                  dir={locale === 'ar' ? 'rtl' : 'ltr'}
                  uploadEndpoint={`/api/books/${encodeURIComponent(bookId)}/questions/media`}
                  onChange={(html, length) => {
                    setQuestionHtml(html);
                    setQuestionLength(length);
                  }}
                  onError={setError}
                />
              </div>
              <label><span>{t('publicName')}</span><input name="name" maxLength={80} autoComplete="nickname" /></label>
              <input className="visually-hidden" tabIndex={-1} autoComplete="off" name="website" aria-hidden="true" />
              <p className="form-hint">{t('questionModeration')}</p>
              {error && <p className="portal-error" role="alert">{error}</p>}
              <div className="community-form-actions">
                <button className="portal-primary-button" type="submit" disabled={submitting}>
                  {submitting ? t('submitting') : t('postQuestion')}
                </button>
                <button type="button" className="community-link-button" onClick={() => setForm('none')}>{t('cancel')}</button>
              </div>
            </form>
          )}

          {state === 'loading' && <p className="community-empty">{t('loading')}</p>}
          {state === 'error' && <p className="community-empty">{t('unavailable')}</p>}

          {state === 'ready' && (
            <>
              <div className="community-block" id="questions">
                <h3>{t('questionsAndAnswers')}</h3>
                {visibleQuestions.length === 0 ? (
                  <p className="community-empty">{t('noQuestions')}</p>
                ) : (
                  <dl className="community-qa-list">
                    {visibleQuestions.map((question) => (
                      <div key={question.$id}>
                        <dt><span>{t('questionLabel')}</span><div className="community-question" dangerouslySetInnerHTML={{__html: question.question}} /></dt>
                        <dd>
                          <span>{t('answerLabel')}</span>
                          <div>
                            <div className="community-answer" dangerouslySetInnerHTML={{__html: question.answer}} />
                            <p className="community-meta">
                              {t('answeredBy', {
                                name: question.answeredBy || 'Krabben Books',
                                date: dateFormat.format(new Date(question.answeredAt ?? question.$createdAt))
                              })}
                            </p>
                          </div>
                        </dd>
                      </div>
                    ))}
                  </dl>
                )}
              </div>

              <div className="community-block">
                <h3>{starFilter ? t('filteredReviews', {count: starFilter}) : t('topReviews')}</h3>
                {visibleReviews.length === 0 ? (
                  <p className="community-empty">{t('noReviews', {count: reviews.length})}</p>
                ) : (
                  <ul className="community-review-list">
                    {visibleReviews.map((review) => (
                      <li key={review.$id}>
                        <p className="community-reviewer">
                          <span className="community-avatar" aria-hidden="true">{review.customerName.slice(0, 1).toUpperCase()}</span>
                          {review.customerName}
                        </p>
                        <p className="community-review-heading">
                          <Stars value={review.rating} label={t('averageLabel', {value: String(review.rating)})} />
                          {review.title && <strong>{review.title}</strong>}
                        </p>
                        <p className="community-meta">{t('reviewedOn', {date: dateFormat.format(new Date(review.$createdAt))})}</p>
                        <p className="community-body">{review.body}</p>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </section>
  );
}

const ratingStorageKey = 'krabben-experience-rated';

/** Lightweight “Rate today's shopping experience” prompt (anonymous, one per session). */
export function ExperienceRating() {
  const t = useTranslations('Community');
  const [status, setStatus] = useState<'hidden' | 'open' | 'thanks'>('hidden');

  useEffect(() => {
    try {
      if (!sessionStorage.getItem(ratingStorageKey)) {
        const timer = window.setTimeout(() => setStatus('open'), 0);
        return () => window.clearTimeout(timer);
      }
    } catch {
      // Storage unavailable: keep the prompt hidden.
    }
  }, []);

  function close(next: 'hidden' | 'thanks') {
    try {
      sessionStorage.setItem(ratingStorageKey, '1');
    } catch {
      // Ignore storage errors.
    }
    setStatus(next);
  }

  if (status === 'hidden') return null;
  const options = ['veryPoor', 'poor', 'neutral', 'good', 'great'] as const;
  return (
    <section className="experience-rating" aria-labelledby="experience-rating-title">
      <button className="experience-rating-close" type="button" aria-label={t('close')} onClick={() => close('hidden')}>×</button>
      {status === 'thanks' ? (
        <p id="experience-rating-title" role="status">{t('thanksForFeedback')}</p>
      ) : (
        <>
          <h2 id="experience-rating-title">{t('rateExperience')}</h2>
          <ol>
            {options.map((option, index) => (
              <li key={option}>
                <button
                  type="button"
                  onClick={() => {
                    void sendCatalogEvent({type: 'experience_rating', resultCount: index + 1});
                    close('thanks');
                  }}
                >
                  <span aria-hidden="true" className="experience-rating-dot" />
                  {t(option)}
                </button>
              </li>
            ))}
          </ol>
        </>
      )}
    </section>
  );
}
