/** Read-only star rating for cards. Renders nothing when there are no approved reviews. */
export function RatingStars({
  average,
  count,
  label,
  countLabel
}: {
  average?: number | null;
  count?: number | null;
  label: string;
  countLabel: string;
}) {
  if (!average || !count) return null;
  const rounded = Math.round(average * 2) / 2;
  return (
    <p className="card-rating">
      <span className="card-rating-stars" role="img" aria-label={label}>
        {[1, 2, 3, 4, 5].map((star) => (
          <span
            key={star}
            aria-hidden="true"
            className={rounded >= star ? 'is-full' : rounded >= star - 0.5 ? 'is-half' : undefined}
          >★</span>
        ))}
      </span>
      <span className="card-rating-value" aria-hidden="true">{Number.isInteger(average) ? average : average.toFixed(1)}/5</span>
      <span className="card-rating-count">({countLabel})</span>
    </p>
  );
}
