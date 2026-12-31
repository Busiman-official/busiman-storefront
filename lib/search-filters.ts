/**
 * What the product list can be sorted and filtered by, in one place: the public pages, the editor's copies
 * of them, the "show more" actions and the filter panel all read the same lists, so they cannot drift apart.
 * Every value comes from the page address, so each one is checked before it is used.
 */
import type { CatalogSort } from "@/lib/api";

export const VALID_SORTS: CatalogSort[] = ["name", "price_asc", "price_desc", "rating", "newest"];

export const SORT_LABELS: Record<CatalogSort, string> = {
  name: "Name A-Z",
  price_asc: "Price: low to high",
  price_desc: "Price: high to low",
  rating: "Top rated",
  newest: "Newest first",
};

export function parseSort(value: string | undefined): CatalogSort | undefined {
  return value && VALID_SORTS.includes(value as CatalogSort) ? (value as CatalogSort) : undefined;
}

/** The "stars and up" choices the filter panel offers. */
export const RATING_CHOICES = [4, 3] as const;
/** The "or more off" choices the filter panel offers. */
export const DISCOUNT_CHOICES = [10, 25, 50] as const;

export function parseMinRating(value: string | undefined): number | undefined {
  const n = Number(value);
  return value && Number.isFinite(n) && n >= 1 && n <= 5 ? n : undefined;
}

export function parseMinDiscount(value: string | undefined): number | undefined {
  const n = Number(value);
  return value && Number.isInteger(n) && n >= 1 && n <= 90 ? n : undefined;
}

export interface PriceRange {
  /** Missing `min` means "under", missing `max` means "and above". */
  min?: number;
  max?: number;
}

/** The biggest tidy step (1, 2, 5, 10, 20, 50, 100 ...) that is not above `raw`. */
function niceStep(raw: number): number {
  const power = 10 ** Math.floor(Math.log10(raw));
  const unit = raw / power;
  return (unit >= 5 ? 5 : unit >= 2 ? 2 : 1) * power;
}

/**
 * Up to four one-tap price bands that fit the store's own prices: "Under ₹1,000", "₹1,000 to ₹2,000" and so on.
 * Cut points are whole, round numbers, and a band no product could fall into is never offered. A store whose
 * prices are all the same, or very close together, or that has none, gets no bands.
 */
export function priceBands(bounds: { min: number | null; max: number | null }): PriceRange[] {
  const { min, max } = bounds;
  if (min == null || max == null || !(max > min)) return [];
  const step = niceStep((max - min) / 3);
  if (step < 1) return [];
  const cuts: number[] = [];
  for (let c = Math.ceil((min + 1) / step) * step; c < max && cuts.length < 3; c += step) cuts.push(c);
  if (cuts.length === 0) return [];
  const bands: PriceRange[] = [{ max: cuts[0] }];
  for (let i = 0; i < cuts.length - 1; i += 1) bands.push({ min: cuts[i], max: cuts[i + 1] });
  bands.push({ min: cuts[cuts.length - 1] });
  return bands;
}
