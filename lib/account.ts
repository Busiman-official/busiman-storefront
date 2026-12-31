/**
 * Shopper account types and the small browser-side client for the storefront's own
 * /api/storefront/{companyCode}/account/* proxy (see that route for why the browser never sees the token).
 */

export type LoginMode = "mobile" | "email";

export interface ShopperAddress {
  id: string;
  label: string;
  name: string;
  phone: string;
  address: string;
  pincode: string;
}

export interface Shopper {
  id: string;
  name: string | null;
  email: string | null;
  phone: string | null;
  addresses: ShopperAddress[];
  /** Product slugs the shopper hearted, oldest first. */
  wishlist: string[];
}

export interface ShopperOrder {
  token: string;
  placedAt: string;
  status: "paid" | "cancelled" | "pending";
  paymentMethod: "online" | "cod";
  amount: number;
  currency: string;
  itemCount: number;
  lines: Array<{ name: string; quantity: number }>;
  moreLines: number;
}

export interface CodeRequested {
  mode: LoginMode;
  maskedTarget: string;
  codeLength: number;
  expiresInMinutes: number;
  resendAfterSeconds: number;
}

/** A failed call: `message` is already plain language, safe to show as it is. */
export class AccountError extends Error {
  constructor(
    message: string,
    public readonly status: number,
    public readonly code?: string,
    public readonly details?: Record<string, unknown>,
  ) {
    super(message);
  }
}

export async function accountApi<T>(companyCode: string, path: string, init?: { method?: string; body?: unknown }): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`/api/storefront/${encodeURIComponent(companyCode)}/account/${path}`, {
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
    throw new AccountError(raw || "Something went wrong. Please try again.", res.status, json?.errorCode ?? json?.code, json?.details);
  }
  return json?.data as T;
}
