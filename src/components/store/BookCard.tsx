import { Link } from "@/i18n/navigation";

import { RatingStars } from "@/components/rating-stars";
import { formatBookPrice, resolveBookCover } from "@/lib/storefront";
import type { CatalogBook } from "@/lib/store/types";

export function BookCard({ book }: { book: CatalogBook }) {
  const cover = resolveBookCover(book);
  const price = formatBookPrice(book);

  return (
    <article className="group flex h-full flex-col">
      <Link href={`/books/${book.$id}`} className="flex flex-1 flex-col">
        <div className="cover-depth relative mb-3 overflow-hidden rounded-none bg-white transition duration-300 group-hover:-translate-y-1 group-hover:shadow-[var(--shadow-float)]">
          <div className="aspect-[2/3] w-full bg-surface-muted">
            {cover ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={cover}
                alt={`${book.title} cover`}
                className="h-full w-full object-cover object-center"
                loading="lazy"
                decoding="async"
              />
            ) : (
              <div className="flex h-full flex-col justify-end bg-gradient-to-br from-brand-yellow via-[#ffe566] to-brand-yellow-soft p-4">
                <p className="font-display text-base font-bold leading-snug text-brand-ink">
                  {book.title}
                </p>
              </div>
            )}
          </div>
        </div>
        <h3 className="line-clamp-2 text-sm font-semibold leading-snug text-brand-ink">
          {book.title}
        </h3>
        <p className="mt-1 text-xs leading-relaxed text-neutral-500">
          {book.author}
        </p>
        <RatingStars
          average={book.ratingAverage}
          count={book.ratingCount}
          label={`${book.ratingAverage ?? 0} out of 5 stars`}
          countLabel={String(book.ratingCount ?? 0)}
        />
        <p className="mt-2 text-base font-bold leading-none text-brand-ink">
          {price}
        </p>
      </Link>
    </article>
  );
}