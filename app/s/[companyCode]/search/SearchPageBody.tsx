import Link from "next/link";
import { loadMoreSearch } from "@/actions/load-more";
import { InfiniteLoader } from "@/components/InfiniteLoader";
import { CloseIcon, SearchIcon } from "@/components/header/icons";
import { SearchFilterSidebar } from "@/components/SearchFilterSidebar";
import { SearchCard } from "@/components/templates/cards";
import { NavbarFromSite, StoreFooter, formatPrice } from "@/components/templates/shared";
import type { CatalogSort, StorefrontSearchResult, StorefrontSite } from "@/lib/api";
import { SORT_LABELS } from "@/lib/search-filters";

export function SearchPageBody({
  companyCode,
  site,
  results,
  categories,
  q,
  page,
  category,
  sort,
  inStockOnly,
  minPrice,
  maxPrice,
  minRating,
  minDiscount,
  /** `/s/{companyCode}/search` on the public page, `/s/{companyCode}/admin/search` inside the
   * editor — every Link/sidebar filter on this page is built from this one value, so the admin
   * mirror route only has to pass a different basePath to stay inside the editor. */
  basePath,
  homeHref,
}: {
  companyCode: string;
  site: StorefrontSite;
  results: StorefrontSearchResult;
  categories: string[];
  q: string;
  page: number;
  category?: string;
  sort?: CatalogSort;
  inStockOnly: boolean;
  minPrice?: number;
  maxPrice?: number;
  minRating?: number;
  minDiscount?: number;
  basePath: string;
  homeHref: string;
}) {
  const { siteDetails } = site;
  const accent = siteDetails.accentColor || "#2563EB";
  const hasActiveFilters = Boolean(category || sort || inStockOnly || minPrice != null || maxPrice != null || minRating != null || minDiscount != null);

  function hrefWithout(omit: "category" | "sort" | "inStockOnly" | "price" | "rating" | "discount"): string {
    const p = new URLSearchParams({ q });
    if (category && omit !== "category") p.set("category", category);
    if (sort && omit !== "sort") p.set("sort", sort);
    if (inStockOnly && omit !== "inStockOnly") p.set("inStockOnly", "true");
    if (omit !== "price") {
      if (minPrice != null) p.set("minPrice", String(minPrice));
      if (maxPrice != null) p.set("maxPrice", String(maxPrice));
    }
    if (minRating != null && omit !== "rating") p.set("minRating", String(minRating));
    if (minDiscount != null && omit !== "discount") p.set("minDiscount", String(minDiscount));
    return `${basePath}?${p.toString()}`;
  }

  function hrefWithPage(nextPage: number): string {
    const p = new URLSearchParams({ q, page: String(nextPage) });
    if (category) p.set("category", category);
    if (sort) p.set("sort", sort);
    if (inStockOnly) p.set("inStockOnly", "true");
    if (minPrice != null) p.set("minPrice", String(minPrice));
    if (maxPrice != null) p.set("maxPrice", String(maxPrice));
    if (minRating != null) p.set("minRating", String(minRating));
    if (minDiscount != null) p.set("minDiscount", String(minDiscount));
    return `${basePath}?${p.toString()}`;
  }

  const countText =
    results.items.length === 0 && !results.hasMore
      ? "No products"
      : `${results.items.length}${results.hasMore ? "+" : ""} product${results.items.length === 1 && !results.hasMore ? "" : "s"}`;
  const chipClass = "flex h-8 cursor-pointer items-center gap-2 border border-sf-accent bg-white px-3 text-xs font-medium text-sf-accent-ink transition-colors hover:bg-sf-accent hover:text-sf-on-accent";

  return (
    <>
      <NavbarFromSite companyCode={companyCode} site={site} />

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8" id="section-page-content">
        <div className="flex flex-wrap items-end justify-between gap-2 border-b border-sf-line pb-4">
          <h1 className="font-heading text-xl font-semibold text-sf-ink sm:text-2xl">
            {q.trim() ? `Results for "${q}"` : category ? category : "All products"}
          </h1>
          <p className="text-sm text-sf-ink-soft">{countText}</p>
        </div>

        <div className="mt-6 flex flex-col gap-6 md:flex-row md:items-start">
          <SearchFilterSidebar
            activeCategory={category}
            activeSort={sort}
            basePath={basePath}
            categories={categories}
            currency={siteDetails.currency}
            inStockOnly={inStockOnly}
            maxPrice={maxPrice}
            minDiscount={minDiscount}
            minPrice={minPrice}
            minRating={minRating}
            priceBounds={results.priceBounds}
            query={q}
          />

          <div className="min-w-0 flex-1 space-y-4">
            {hasActiveFilters ? (
              <div className="flex flex-wrap items-center gap-2">
                {category ? (
                  <Link aria-label={`Remove ${category} filter`} className={chipClass} href={hrefWithout("category")}>
                    {category}
                    <CloseIcon size={12} />
                  </Link>
                ) : null}
                {sort ? (
                  <Link aria-label="Remove sorting" className={chipClass} href={hrefWithout("sort")}>
                    {SORT_LABELS[sort]}
                    <CloseIcon size={12} />
                  </Link>
                ) : null}
                {inStockOnly ? (
                  <Link aria-label="Remove in stock filter" className={chipClass} href={hrefWithout("inStockOnly")}>
                    In stock only
                    <CloseIcon size={12} />
                  </Link>
                ) : null}
                {minPrice != null || maxPrice != null ? (
                  <Link aria-label="Remove price filter" className={chipClass} href={hrefWithout("price")}>
                    {minPrice != null ? formatPrice(minPrice, siteDetails.currency) : "0"}–{maxPrice != null ? formatPrice(maxPrice, siteDetails.currency) : "any"}
                    <CloseIcon size={12} />
                  </Link>
                ) : null}
                {minRating != null ? (
                  <Link aria-label="Remove rating filter" className={chipClass} href={hrefWithout("rating")}>
                    {minRating} stars & up
                    <CloseIcon size={12} />
                  </Link>
                ) : null}
                {minDiscount != null ? (
                  <Link aria-label="Remove discount filter" className={chipClass} href={hrefWithout("discount")}>
                    {minDiscount}% off or more
                    <CloseIcon size={12} />
                  </Link>
                ) : null}
              </div>
            ) : null}

            {results.items.length === 0 ? (
              <div className="flex flex-col items-center gap-3 border border-sf-line bg-white px-6 py-14 text-center text-sm text-sf-ink-soft">
                <SearchIcon size={32} />
                {q.trim() && hasActiveFilters ? (
                  <>
                    No products matched &quot;{q}&quot; with these filters. Try{" "}
                    <Link className="underline" href={`${basePath}?q=${encodeURIComponent(q)}`}>
                      clearing your filters
                    </Link>
                    , or a different word.
                  </>
                ) : q.trim() ? (
                  <>
                    No products matched &quot;{q}&quot;. Try a different word, or{" "}
                    <Link className="underline" href={homeHref}>
                      browse the full store
                    </Link>
                    .
                  </>
                ) : (
                  <>
                    No products found with these filters. Try{" "}
                    <Link className="underline" href={homeHref}>
                      browsing the full store
                    </Link>
                    .
                  </>
                )}
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
                {results.items.map((item) => (
                  <SearchCard accent={accent} companyCode={companyCode} currency={siteDetails.currency} homeHref={homeHref} item={item} key={item.slug} />
                ))}
                {results.hasMore ? (
                  <InfiniteLoader
                    action={loadMoreSearch.bind(null, { companyCode, q, homeHref, category, sort, inStockOnly, minPrice, maxPrice, minRating, minDiscount })}
                    fallbackHref={hrefWithPage(page + 1)}
                    startPage={page}
                  />
                ) : null}
              </div>
            )}
          </div>
        </div>
      </main>

      <StoreFooter companyCode={companyCode} site={site} />
    </>
  );
}
