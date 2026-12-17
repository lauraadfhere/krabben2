'use client';

import {useState} from 'react';
import type {BookDocument, BookReviewDocument} from '@/lib/store/types';

export function AdminReviewsPanel({
  books,
  initialReviews,
  messages,
}: {
  books: Pick<BookDocument, '$id' | 'title'>[];
  initialReviews: BookReviewDocument[];
  messages: {
    reviewModeration: string;
    noReviews: string;
    approveReview: string;
    rejectReview: string;
    reviewPending: string;
    reviewApproved: string;
    reviewRejected: string;
    tryAgain: string;
  };
}) {
  const [reviews, setReviews] = useState(initialReviews);
  const [error, setError] = useState('');

  async function moderateReview(reviewId: string, status: 'approved' | 'rejected') {
    setError('');
    const response = await fetch('/api/admin/reviews', {
      method: 'PATCH',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify({reviewId, status}),
    });
    const result = (await response.json()) as {review?: BookReviewDocument; error?: string};
    if (!response.ok || !result.review) {
      setError(result.error ?? messages.tryAgain);
      return;
    }
    setReviews((current) =>
      current.map((review) => (review.$id === reviewId ? result.review! : review)),
    );
  }

  const pending = reviews.filter((review) => review.status === 'pending').length;

  return (
    <section className="dashboard-section review-moderation-section">
      <div className="dashboard-section-heading">
        <h1>{messages.reviewModeration}</h1>
        <span className="dashboard-count">{pending}</span>
      </div>
      {error ? (
        <p className="shelf-message" role="alert">
          {error}
        </p>
      ) : null}
      {reviews.length === 0 && <p className="shelf-message">{messages.noReviews}</p>}
      <div className="dashboard-list">
        {reviews.map((review) => (
          <article className="admin-review-row" key={review.$id}>
            <strong>{books.find((book) => book.$id === review.bookId)?.title ?? review.bookId}</strong>
            <span>
              {review.customerName} · {'★'.repeat(review.rating)} ·{' '}
              {review.status === 'approved'
                ? messages.reviewApproved
                : review.status === 'rejected'
                  ? messages.reviewRejected
                  : messages.reviewPending}
            </span>
            {review.title ? <h3>{review.title}</h3> : null}
            <p>{review.body}</p>
            {review.status === 'pending' && (
              <div className="admin-review-actions">
                <button
                  className="portal-secondary-button"
                  type="button"
                  onClick={() => moderateReview(review.$id, 'approved')}
                >
                  {messages.approveReview}
                </button>
                <button
                  className="portal-secondary-button"
                  type="button"
                  onClick={() => moderateReview(review.$id, 'rejected')}
                >
                  {messages.rejectReview}
                </button>
              </div>
            )}
          </article>
        ))}
      </div>
    </section>
  );
}