"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Stars } from "@/components/reviews/Stars";
import type { CatalogSort } from "@/lib/api";
import { formatPrice } from "@/lib/format";
import { DISCOUNT_CHOICES, priceBands, RATING_CHOICES, SORT_LABELS, type PriceRange } from "@/lib/search-filters";

function XIcon() {
  return (
    <svg aria-hidden="true" fill="none" height="18" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24" width="18">
      <path d="M18 6 6 18M6 6l12 12" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function FilterIcon() {
  return (
    <svg aria-hidden="true" fill="none" height="16" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24" width="16">
      <path d="M4 6h16M7 12h10M10 18h4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

const heading = "text-xs font-semibold uppercase tracking-wide text-sf-ink-soft";
const box = "h-11 w-full min-w-0 border border-sf-line bg-white px-3 text-sm text-sf-ink focus:border-sf-ink focus:outline-none";

/**
 * Search results filter sidebar — URL-driven like CatalogFilterBar (every filter state is a real,
 * shareable link, never client-only state). Renders as a persistent left column at md+ that stays in
 * view while the results scroll, and collapses into a "Filters" button + bottom sheet below that.
 */
export function SearchFilterSidebar({
  basePath,
  query,
  categories,
  priceBounds,
  activeCategory,
  activeSort,
  inStockOnly,
  minPrice,
  maxPrice,
  minRating,
  minDiscount,
  currency,
}: {
  basePath: string;
  query: string;
  categories: string[];
  priceBounds: { min: number | null; max: number | null };
  activeCategory?: string;
  activeSort?: CatalogSort;
  inStockOnly: boolean;
  minPrice?: number;
  maxPrice?: number;
  minRating?: number;
  minDiscount?: number;
  currency: string;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [minInput, setMinInput] = useState(minPrice != null ? String(minPrice) : "");
  const [maxInput, setMaxInput] = useState(maxPrice != null ? String(maxPrice) : "");

  const activeFilterCount = [activeCategory, activeSort, inStockOnly || undefined, minPrice, maxPrice, minRating, minDiscount].filter((v) => v != null).length;

  function navigate(next: {
    category?: string | null;
    sort?: CatalogSort | null;
    inStockOnly?: boolean;
    minPrice?: number | null;
    maxPrice?: number | null;
    minRating?: number | null;
    minDiscount?: number | null;
  }) {
    const category = next.category !== undefined ? next.category : activeCategory;
    const sort = next.sort !== undefined ? next.sort : activeSort;
    const nextInStock = next.inStockOnly !== undefined ? next.inStockOnly : inStockOnly;
    const nextMin = next.minPrice !== undefined ? next.minPrice : minPrice;
    const nextMax = next.maxPrice !== undefined ? next.maxPrice : maxPrice;
    const nextRating = next.minRating !== undefined ? next.minRating : minRating;
    const nextDiscount = next.minDiscount !== undefined ? next.minDiscount : minDiscount;

    const params = new URLSearchParams({ q: query });
    if (category) params.set("category", category);
    if (sort) params.set("sort", sort);
    if (nextInStock) params.set("inStockOnly", "true");
    if (nextMin != null) params.set("minPrice", String(nextMin));
    if (nextMax != null) params.set("maxPrice", String(nextMax));
    if (nextRating != null) params.set("minRating", String(nextRating));
    if (nextDiscount != null) params.set("minDiscount", String(nextDiscount));

    router.push(`${basePath}?${params.toString()}`);
    setOpen(false);
  }

  const hasPriceRange = priceBounds.min != null && priceBounds.max != null && priceBounds.min < priceBounds.max;
  const bands = hasPriceRange ? priceBands(priceBounds) : [];
  const bandLabel = (b: PriceRange) =>
    b.min == null ? `Under ${formatPrice(b.max ?? 0, currency)}` : b.max == null ? `${formatPrice(b.min, currency)} and above` : `${formatPrice(b.min, currency)} to ${formatPrice(b.max, currency)}`;
  const bandActive = (b: PriceRange) => (b.min ?? null) === (minPrice ?? null) && (b.max ?? null) === (maxPrice ?? null);

  const controls = (
    <div className="space-y-6">
      <div className="space-y-2">
        <p className={heading}>Sort</p>
        <select
          className="h-11 w-full cursor-pointer border border-sf-line bg-white px-3 text-sm text-sf-ink focus:border-sf-ink focus:outline-none"
          onChange={(e) => navigate({ sort: (e.target.value || null) as CatalogSort | null })}
          value={activeSort ?? ""}
        >
          <option value="">Relevance</option>
          {(Object.keys(SORT_LABELS) as CatalogSort[]).map((key) => (
            <option key={key} value={key}>
              {SORT_LABELS[key]}
            </option>
          ))}
        </select>
      </div>

      {categories.length > 0 ? (
        <div className="space-y-2">
          <p className={heading}>Category</p>
          <div className="space-y-1.5">
            <label className="flex cursor-pointer items-center gap-2 text-sm text-sf-ink">
              <input checked={!activeCategory} className="accent-sf-ink" name="category" onChange={() => navigate({ category: null })} type="radio" />
              All
            </label>
            {categories.map((c) => (
              <label className="flex cursor-pointer items-center gap-2 text-sm text-sf-ink" key={c}>
                <input checked={activeCategory === c} className="accent-sf-ink" name="category" onChange={() => navigate({ category: c })} type="radio" />
                {c}
              </label>
            ))}
          </div>
        </div>
      ) : null}

      {hasPriceRange ? (
        <div className="space-y-2">
          <p className={heading}>Price</p>
          {bands.length > 0 ? (
            <div className="flex flex-wrap gap-2">
              {bands.map((b) => {
                const on = bandActive(b);
                return (
                  <button
                    aria-pressed={on}
                    className={`cursor-pointer border px-3 py-1.5 text-xs font-medium transition-colors ${on ? "border-sf-accent bg-sf-accent text-sf-on-accent" : "border-sf-line bg-white text-sf-ink hover:border-sf-ink-soft"}`}
                    key={`${b.min ?? ""}-${b.max ?? ""}`}
                    onClick={() => navigate(on ? { minPrice: null, maxPrice: null } : { minPrice: b.min ?? null, maxPrice: b.max ?? null })}
                    type="button"
                  >
                    {bandLabel(b)}
                  </button>
                );
              })}
            </div>
          ) : null}
          <div className="flex items-center gap-2">
            <input aria-label="Lowest price" className={box} inputMode="numeric" onChange={(e) => setMinInput(e.target.value.replace(/\D/g, ""))} placeholder={String(priceBounds.min)} value={minInput} />
            <span className="text-sf-ink-soft">–</span>
            <input aria-label="Highest price" className={box} inputMode="numeric" onChange={(e) => setMaxInput(e.target.value.replace(/\D/g, ""))} placeholder={String(priceBounds.max)} value={maxInput} />
          </div>
          <button
            className="h-11 w-full cursor-pointer border border-sf-accent text-xs font-semibold uppercase tracking-wider text-sf-accent-ink transition-colors hover:bg-sf-accent hover:text-sf-on-accent"
            onClick={() => navigate({ minPrice: minInput ? Number(minInput) : null, maxPrice: maxInput ? Number(maxInput) : null })}
            type="button"
          >
            Apply price
          </button>
        </div>
      ) : null}

      <div className="space-y-2">
        <p className={heading}>Customer rating</p>
        <div className="space-y-1.5">
          <label className="flex cursor-pointer items-center gap-2 text-sm text-sf-ink">
            <input checked={minRating == null} className="accent-sf-ink" name="rating" onChange={() => navigate({ minRating: null })} type="radio" />
            Any
          </label>
          {RATING_CHOICES.map((n) => (
            <label className="flex cursor-pointer items-center gap-2 text-sm text-sf-ink" key={n}>
              <input checked={minRating === n} className="accent-sf-ink" name="rating" onChange={() => navigate({ minRating: n })} type="radio" />
              <Stars size={14} value={n} />
              <span>& up</span>
            </label>
          ))}
        </div>
      </div>

      <div className="space-y-2">
        <p className={heading}>Discount</p>
        <div className="space-y-1.5">
          <label className="flex cursor-pointer items-center gap-2 text-sm text-sf-ink">
            <input checked={minDiscount == null} className="accent-sf-ink" name="discount" onChange={() => navigate({ minDiscount: null })} type="radio" />
            Any
          </label>
          {DISCOUNT_CHOICES.map((n) => (
            <label className="flex cursor-pointer items-center gap-2 text-sm text-sf-ink" key={n}>
              <input checked={minDiscount === n} className="accent-sf-ink" name="discount" onChange={() => navigate({ minDiscount: n })} type="radio" />
              {n}% off or more
            </label>
          ))}
        </div>
      </div>

      <label className="flex cursor-pointer items-center gap-2 text-sm text-sf-ink">
        <input checked={inStockOnly} className="accent-sf-ink" onChange={(e) => navigate({ inStockOnly: e.target.checked })} type="checkbox" />
        In stock only
      </label>

      {activeFilterCount > 0 ? (
        <button
          className="w-full cursor-pointer text-center text-xs font-medium text-sf-ink-soft underline-offset-2 hover:underline"
          onClick={() => navigate({ category: null, sort: null, inStockOnly: false, minPrice: null, maxPrice: null, minRating: null, minDiscount: null })}
          type="button"
        >
          Clear all filters
        </button>
      ) : null}
    </div>
  );

  return (
    <>
      {/* Stays in view while the results scroll; if the panel is taller than the screen it scrolls on its own. */}
      <aside className="sf-no-scrollbar hidden w-56 shrink-0 md:sticky md:top-28 md:block md:max-h-[calc(100vh-8rem)] md:self-start md:overflow-y-auto md:pr-1">{controls}</aside>

      <div className="md:hidden">
        <button
          className="flex h-11 cursor-pointer items-center gap-2 border border-sf-line bg-white px-4 text-sm font-medium text-sf-ink"
          onClick={() => setOpen(true)}
          type="button"
        >
          <FilterIcon />
          Filters{activeFilterCount > 0 ? ` (${activeFilterCount})` : ""}
        </button>

        {open ? (
          <>
            <button aria-label="Close filters" className="fixed inset-0 z-40 cursor-default bg-black/30" onClick={() => setOpen(false)} type="button" />
            <div className="fixed inset-x-0 bottom-0 z-50 max-h-[80vh] overflow-y-auto border-t border-sf-line bg-white p-5 shadow-[0_-8px_24px_rgba(0,0,0,0.12)]">
              <div className="mb-4 flex items-center justify-between">
                <p className="font-heading text-base font-semibold text-sf-ink">Filters</p>
                <button aria-label="Close filters" className="cursor-pointer text-sf-ink-soft" onClick={() => setOpen(false)} type="button">
                  <XIcon />
                </button>
              </div>
              {controls}
            </div>
          </>
        ) : null}
      </div>
    </>
  );
}
