/**
 * Browser-side client for the product reviews of one store: reading (with the shopper's own review when they are
 * signed in), writing, and deleting. Goes through the storefront's own /api/storefront/{code}/reviews/{slug}
 * route, which holds the sign-in cookie. Errors come back as AccountError, whose message is plain language.
 */
import { AccountError } from "@/lib/account";
import type { ReviewSort, StorefrontReview, StorefrontReviewPage } from "@/lib/api";

export const MAX_REVIEW_TITLE = 80;
export const MAX_REVIEW_BODY = 1000;

async function call<T>(companyCode: string, slug: string, init?: { method?: string; body?: unknown; query?: string }): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`/api/storefront/${encodeURIComponent(companyCode)}/reviews/${encodeURIComponent(slug)}${init?.query ?? ""}`, {
      method: init?.method ?? "GET",
      headers: { "Content-Type": "application/json" },
      body: init?.body === undefined ? undefined : JSON.stringify(init.body),
      cache: "no-store",
    });
  } catch {
    throw new AccountError("We could not reach the store. Check your internet and try again.", 0);
  }
  const json = await res.json().catch(() => null);
  if (!res.ok || json?.success === false) {
    const raw = typeof json?.error === "string" ? json.error : typeof json?.message === "string" ? json.message : "";
    throw new AccountError(raw || "Something went wrong. Please try again.", res.status, json?.errorCode ?? json?.code);
  }
  return json?.data as T;
}

export function loadReviews(companyCode: string, slug: string, page: number, sort: ReviewSort): Promise<StorefrontReviewPage> {
  return call(companyCode, slug, { query: `?page=${page}&sort=${sort}` });
}

export function saveReview(companyCode: string, slug: string, review: { rating: number; title: string; body: string; name?: string }): Promise<StorefrontReview> {
  return call(companyCode, slug, { method: "PUT", body: review });
}

export function deleteReview(companyCode: string, slug: string): Promise<{ removed: boolean }> {
  return call(companyCode, slug, { method: "DELETE" });
}
