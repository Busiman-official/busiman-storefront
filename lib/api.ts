/**
 * Public Storefront API client — talks to the main Express server's /api/v1/storefront routes.
 * Server-side fetch only (Server Components). Deliberately `cache: "no-store"` — ONE cache layer
 * (the server's own in-memory cache, storefrontCache.ts) rather than two uncoordinated ones. An
 * earlier version also cached here via `next: { revalidate: 60 }`, which meant an admin's publish
 * toggle busted the server's cache instantly but this layer kept serving its own stale copy for up
 * to 60s regardless — a real bug (re-enabling a product didn't reappear on the live site). The
 * server's cache already gives the caching benefit ADR-004 asks for, with correct bust-on-publish
 * semantics; this layer doesn't need to duplicate it.
 */

export interface StorefrontSiteDetails {
  storeName: string;
  logoUrl?: string;
  aboutText?: string;
  contactPhone?: string;
  whatsappNumber?: string;
  accentColor: string;
  currency: string;
  shippingFlatRate?: number;
  freeShippingThreshold?: number;
  announcementText?: string;
  codEnabled?: boolean;
  codMaxOrderValue?: number;
  codExtraFee?: number;
  deliveryMode?: "flat" | "banded";
  deliveryBands?: Array<{ upToKm: number; charge: number }>;
  trustStripEnabled?: boolean;
  /** Off unless a merchant turns it on (unlike the other section switches, which start on). */
  categoryRailEnabled?: boolean;
  announcementEnabled?: boolean;
  navbarStyle?: "classic";
  heroStyle?: "classic" | "carousel";
  categoryRailStyle?: "circles";
  heroCtaText?: string;
  heroCtaUrl?: string;
  heroBackgroundImage?: string;
  heroImagePositionX?: number;
  heroImagePositionY?: number;
  heroSlides?: Array<{
    image: string;
    positionX?: number;
    positionY?: number;
    heading?: string;
    description?: string;
    ctaText?: string;
    ctaUrl?: string;
    showHeading?: boolean;
    showDescription?: boolean;
    showCta?: boolean;
  }>;
  heroAutoplayMs?: number;
}

export type StorefrontTemplateId = "classic" | "modern" | "minimal";

export interface StorefrontPolicies {
  shipping?: string;
  returns?: string;
  terms?: string;
  privacy?: string;
}

export interface StorefrontSite {
  companyCode: string;
  templateId: StorefrontTemplateId;
  siteDetails: StorefrontSiteDetails;
  /** False until the store can take online payments. Missing (older server) means true. */
  onlinePaymentsAvailable?: boolean;
  policies?: StorefrontPolicies;
  policyDefaults?: Required<StorefrontPolicies>;
}

export type CatalogSort = "name" | "price_asc" | "price_desc" | "rating" | "newest";

export type StorefrontBadge = "new" | "bestseller" | "sale";

export interface StorefrontProduct {
  slug: string;
  name: string;
  description: string | null;
  price: number | null;
  /** The "original" price, struck through on the card — only ever present alongside
   * discountPercent, when it's genuinely higher than price. */
  mrp?: number | null;
  /** Computed server-side from mrp vs price, never stored — null means no real markdown. */
  discountPercent?: number | null;
  badge?: StorefrontBadge | null;
  image: string | null;
  category?: string | null;
  inStock: boolean;
  /** True when the product can never be bought online (e.g. it needs a serial number) — show "Not
   * available online" instead of "Out of stock". */
  notAvailableOnline?: boolean;
  /** True only when this product has 2+ priced variants — the card should show "From ₹{price}"
   * instead of a plain "₹{price}" (price is already the cheapest variant's price). */
  isFromPrice?: boolean;
  /** Average of the published reviews (one decimal), or null when nobody has reviewed it yet. */
  ratingAverage?: number | null;
  ratingCount?: number;
}

export interface StorefrontCatalogPage {
  items: StorefrontProduct[];
  page: number;
  hasMore: boolean;
}

function apiBase(): string {
  const base = process.env.SERVICE_API_BASE_URL?.trim().replace(/\/+$/, "");
  if (!base) {
    throw new Error("SERVICE_API_BASE_URL is not configured");
  }
  return base;
}

export async function fetchSiteConfig(companyCode: string): Promise<StorefrontSite | null> {
  const res = await fetch(
    `${apiBase()}/api/v1/storefront/${encodeURIComponent(companyCode)}/site`,
    { cache: "no-store" },
  );
  if (!res.ok) return null;
  const json = await res.json();
  return json?.data ?? null;
}

export async function fetchCategories(companyCode: string): Promise<string[]> {
  const res = await fetch(
    `${apiBase()}/api/v1/storefront/${encodeURIComponent(companyCode)}/categories`,
    { cache: "no-store" },
  );
  if (!res.ok) return [];
  const json = await res.json();
  return json?.data ?? [];
}

/** Picture links of the categories the store shows, under each category's lower-cased name.
 * Empty when none has a picture, and also when the request fails: the rail then shows letters. */
export async function fetchCategoryImages(companyCode: string): Promise<Record<string, string>> {
  try {
    const res = await fetch(
      `${apiBase()}/api/v1/storefront/${encodeURIComponent(companyCode)}/category-images`,
      { cache: "no-store" },
    );
    if (!res.ok) return {};
    const json = await res.json();
    return json?.data ?? {};
  } catch {
    return {};
  }
}

export async function fetchCatalog(
  companyCode: string,
  page = 1,
  options?: { category?: string; sort?: CatalogSort },
): Promise<StorefrontCatalogPage> {
  const params = new URLSearchParams({ page: String(page) });
  if (options?.category) params.set("category", options.category);
  if (options?.sort) params.set("sort", options.sort);
  const res = await fetch(
    `${apiBase()}/api/v1/storefront/${encodeURIComponent(companyCode)}/products?${params.toString()}`,
    { cache: "no-store" },
  );
  if (!res.ok) return { items: [], page, hasMore: false };
  const json = await res.json();
  return json?.data ?? { items: [], page, hasMore: false };
}

export interface StorefrontMediaItem {
  url: string;
  type: "image" | "video";
}

export interface StorefrontProductVariant {
  variantId: string;
  name: string;
  isDefault: boolean;
  price: number | null;
  mrp: number | null;
  discountPercent: number | null;
  badge: StorefrontBadge | null;
  seoTitle: string | null;
  seoDescription: string | null;
  /** Per-variant override of the item's spec table/about copy — already resolved server-side to
   * fall back to the item's own when the variant hasn't set its own. */
  specs: Array<{ label: string; value: string }>;
  about: string;
  media: StorefrontMediaItem[];
  inStock: boolean;
  notAvailableOnline?: boolean;
  /** Most units a shopper can add at once. null/undefined = no limit (services, non-stock items).
   * Capped by the server, so it is never the exact stock level. */
  maxQuantity?: number | null;
}

export interface StorefrontProductDetail {
  slug: string;
  name: string;
  description: string | null;
  /** The category the product is filed under, for the breadcrumb. */
  category?: string | null;
  price: number | null;
  mrp?: number | null;
  discountPercent?: number | null;
  badge?: StorefrontBadge | null;
  media: StorefrontMediaItem[];
  seoTitle: string | null;
  seoDescription: string | null;
  inStock: boolean;
  notAvailableOnline?: boolean;
  maxQuantity?: number | null;
  ratingAverage?: number | null;
  ratingCount?: number;
  /** Every publicly-visible, active variant — one entry for a single-variant product (same values
   * as the top-level fields above, which mirror the default variant). */
  variants: StorefrontProductVariant[];
  /** Amazon-style "Product details" spec table — item-level (shared across variants), empty when
   * the merchant hasn't filled any in. */
  specs: Array<{ label: string; value: string }>;
  /** Rich "About this product" copy (Markdown) — shown above the specs table, rendered through
   * MarkdownContent. Empty string when the merchant hasn't written one. */
  about: string;
  /** "Products you might like" — same-category products first, topped up with the rest of the
   * live catalog. Up to 8, excludes this product itself. */
  related: StorefrontProduct[];
}

export async function fetchProduct(companyCode: string, slug: string): Promise<StorefrontProductDetail | null> {
  const res = await fetch(
    `${apiBase()}/api/v1/storefront/${encodeURIComponent(companyCode)}/products/${encodeURIComponent(slug)}`,
    { cache: "no-store" },
  );
  if (!res.ok) return null;
  const json = await res.json();
  return json?.data ?? null;
}

export interface StorefrontSearchResult {
  items: StorefrontProduct[];
  page: number;
  hasMore: boolean;
  query: string;
  priceBounds: { min: number | null; max: number | null };
}

export interface SearchFilterOptions {
  category?: string;
  sort?: CatalogSort;
  inStockOnly?: boolean;
  minPrice?: number;
  maxPrice?: number;
  /** 4 means 4 stars and up. */
  minRating?: number;
  /** 25 means 25% off or more. */
  minDiscount?: number;
}

export async function fetchSearch(
  companyCode: string,
  query: string,
  page = 1,
  options?: SearchFilterOptions,
): Promise<StorefrontSearchResult> {
  const empty: StorefrontSearchResult = { items: [], page, hasMore: false, query, priceBounds: { min: null, max: null } };
  const params = new URLSearchParams({ q: query, page: String(page) });
  if (options?.category) params.set("category", options.category);
  if (options?.sort) params.set("sort", options.sort);
  if (options?.inStockOnly) params.set("inStockOnly", "true");
  if (options?.minPrice != null) params.set("minPrice", String(options.minPrice));
  if (options?.maxPrice != null) params.set("maxPrice", String(options.maxPrice));
  if (options?.minRating != null) params.set("minRating", String(options.minRating));
  if (options?.minDiscount != null) params.set("minDiscount", String(options.minDiscount));

  const res = await fetch(
    `${apiBase()}/api/v1/storefront/${encodeURIComponent(companyCode)}/search?${params.toString()}`,
    { cache: "no-store" },
  );
  if (!res.ok) return empty;
  const json = await res.json();
  return json?.data ?? empty;
}

export type ReviewSort = "newest" | "highest" | "lowest";

export interface StorefrontReview {
  id: string;
  rating: number;
  title: string;
  body: string;
  /** Already shortened, like "Ravi S." */
  authorName: string;
  /** True when the writer really bought this product from the store. */
  verified: boolean;
  createdAt: string;
  /** The store's own answer to the review. */
  reply: { text: string; at: string } | null;
}

export interface StorefrontReviewPage {
  summary: { average: number; count: number; /** Index 0 is one star, index 4 is five stars. */ distribution: number[] };
  items: StorefrontReview[];
  page: number;
  hasMore: boolean;
  /** The signed-in shopper's own review of this product (only when the request carried their session). */
  mine: StorefrontReview | null;
}

/** The first page of reviews for a product page. Null when the store has none to show or cannot be reached;
 * the page then simply leaves the reviews out. */
export async function fetchReviews(companyCode: string, slug: string, options?: { page?: number; sort?: ReviewSort }): Promise<StorefrontReviewPage | null> {
  const params = new URLSearchParams({ page: String(options?.page ?? 1), sort: options?.sort ?? "newest" });
  try {
    const res = await fetch(
      `${apiBase()}/api/v1/storefront/${encodeURIComponent(companyCode)}/products/${encodeURIComponent(slug)}/reviews?${params.toString()}`,
      { cache: "no-store" },
    );
    if (!res.ok) return null;
    const json = await res.json();
    return json?.data ?? null;
  } catch {
    return null;
  }
}

export interface OrderShipment {
  carrier: string | null;
  trackingNumber: string | null;
  trackingUrl: string | null;
  shippedAt: string | null;
}

export interface OrderStatus {
  status: "pending" | "paid" | "failed" | "cancelled";
  failureReason: string | null;
  subtotal: number;
  shippingFee: number;
  paymentMethod: "online" | "cod";
  codExtraFee: number;
  amount: number;
  currency: string;
  createdAt: string;
  orderNumbers: string[];
  shipment: OrderShipment;
  /** Only set once `status` is "cancelled" — null means nothing was refunded (COD/₹0 order), not
   * unknown. See checkout.service.ts's getOrderStatusByToken. */
  refundedAmount: number | null;
}

export async function fetchOrderStatus(companyCode: string, token: string): Promise<OrderStatus | null> {
  const res = await fetch(
    `${apiBase()}/api/v1/storefront/${encodeURIComponent(companyCode)}/orders/${encodeURIComponent(token)}`,
    { cache: "no-store" },
  );
  if (!res.ok) return null;
  const json = await res.json();
  return json?.data ?? null;
}

/** True only when the session cookie's token is validly signed, unexpired, AND was issued for
 * this exact companyCode — see storefront-admin.service.ts. Called server-side (admin/page.tsx)
 * on every load; never cached, since a session can be invalidated at any time. */
export async function verifyStorefrontAdminSession(companyCode: string, token: string): Promise<boolean> {
  const res = await fetch(
    `${apiBase()}/api/v1/storefront/${encodeURIComponent(companyCode)}/admin/session?token=${encodeURIComponent(token)}`,
    { cache: "no-store" },
  );
  return res.ok;
}

export interface StorefrontAdminDraft {
  templateId: StorefrontTemplateId;
  siteDetails: StorefrontSiteDetails;
  policies: StorefrontPolicies;
  policyDefaults: Required<StorefrontPolicies>;
  hasDraft: boolean;
}

/** Server-side-only fetch (admin/page.tsx) of the editor's working copy — seeded from the live
 * fields on the first load of a draft cycle, see storefront-admin.service.ts's getDraft. */
export async function fetchStorefrontAdminDraft(companyCode: string, token: string): Promise<StorefrontAdminDraft | null> {
  const res = await fetch(
    `${apiBase()}/api/v1/storefront/${encodeURIComponent(companyCode)}/admin/draft?token=${encodeURIComponent(token)}`,
    { cache: "no-store" },
  );
  if (!res.ok) return null;
  const json = await res.json();
  return json?.data ?? null;
}
