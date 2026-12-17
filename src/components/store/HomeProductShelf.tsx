import { BookCard } from "@/components/store/BookCard";
import { Link } from "@/i18n/navigation";
import type { CatalogBook } from "@/lib/store/types";
import type { StorefrontFilter } from "@/lib/storefront";

type Props = {
  id?: string;
  eyebrow: string;
  title: string;
  books: CatalogBook[];
  catalogFilter?: StorefrontFilter;
  viewAllLabel?: string;
};

export function HomeProductShelf({
  id,
  eyebrow,
  title,
  books,
  catalogFilter = "all",
  viewAllLabel = "View all →",
}: Props) {
  if (books.length === 0) return null;

  const shelf = books.slice(0, 8);
  const catalogHref =
    catalogFilter === "all"
      ? "/catalog"
      : ({ pathname: "/catalog", query: { type: catalogFilter } } as const);

  return (
    <section
      id={id}
      className="store-shelf-section relative mx-auto max-w-6xl px-4 sm:px-6"
    >
      <header className="store-shelf-header mb-7 flex flex-col gap-2 sm:mb-8 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="store-shelf-eyebrow">{eyebrow}</p>
          <h2 className="store-shelf-title">{title}</h2>
        </div>
        <Link href={catalogHref} className="store-shelf-link">
          {viewAllLabel}
        </Link>
      </header>
      <div className="store-shelf-grid">
        {shelf.map((book) => (
          <BookCard key={book.$id} book={book} />
        ))}
      </div>
    </section>
  );
}