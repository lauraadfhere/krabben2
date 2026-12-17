"use client";

import { useRouter } from "@/i18n/navigation";
import type { StorefrontFilter } from "@/lib/storefront";

const tabIds: StorefrontFilter[] = ["all", "ebook", "notebook", "paperback"];

export function CatalogFilters({
  active,
  query,
  labels,
}: {
  active: StorefrontFilter;
  query: string;
  labels: Record<StorefrontFilter, string>;
}) {
  const router = useRouter();

  function go(filter: StorefrontFilter) {
    const params = new URLSearchParams();
    if (filter !== "all") params.set("type", filter);
    if (query.trim()) params.set("q", query.trim());
    const qs = params.toString();
    router.push(qs ? `/catalog?${qs}` : "/catalog");
  }

  return (
    <div className="catalog-store-filters" role="tablist" aria-label="Product type">
      {tabIds.map((id) => (
        <button
          key={id}
          type="button"
          role="tab"
          aria-selected={active === id}
          className={active === id ? "is-active" : undefined}
          onClick={() => go(id)}
        >
          {labels[id]}
        </button>
      ))}
    </div>
  );
}