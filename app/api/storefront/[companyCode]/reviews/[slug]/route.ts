/**
 * Product reviews, for the shopper's browser. Reading is open to everyone; if the shopper is signed in their
 * own review comes back too. Writing and deleting need the session, which lives in an httpOnly cookie that only
 * this server can read; it is turned into a Bearer header on the way to the store's server.
 *
 * Only these three calls are forwarded, nothing else.
 */
import { NextRequest, NextResponse } from "next/server";

function apiBase(): string {
  const base = process.env.SERVICE_API_BASE_URL?.trim().replace(/\/+$/, "");
  if (!base) throw new Error("SERVICE_API_BASE_URL is not configured");
  return base;
}

const SLUG = /^[A-Za-z0-9][A-Za-z0-9._~-]{0,159}$/;
const cookieName = (companyCode: string) => `sf_shopper_${companyCode}`;

async function handle(req: NextRequest, { params }: { params: Promise<{ companyCode: string; slug: string }> }) {
  const { companyCode, slug } = await params;
  const method = req.method.toUpperCase();
  if (!SLUG.test(slug) || !["GET", "PUT", "DELETE"].includes(method)) {
    return NextResponse.json({ success: false, error: "Not found" }, { status: 404 });
  }

  const token = req.cookies.get(cookieName(companyCode))?.value;
  const headers: Record<string, string> = { "Content-Type": "application/json" };
  if (token) headers.Authorization = `Bearer ${token}`;
  const forwardedFor = req.headers.get("x-forwarded-for");
  if (forwardedFor) headers["X-Forwarded-For"] = forwardedFor;

  const base = `${apiBase()}/api/v1/storefront/${encodeURIComponent(companyCode)}`;
  const url = method === "GET" ? `${base}/products/${encodeURIComponent(slug)}/reviews${req.nextUrl.search}` : `${base}/account/reviews/${encodeURIComponent(slug)}`;

  let upstream: Response;
  try {
    upstream = await fetch(url, { method, headers, body: method === "PUT" ? await req.text() : undefined, cache: "no-store" });
  } catch {
    return NextResponse.json({ success: false, error: "We could not reach the store. Please try again." }, { status: 503 });
  }

  const json = await upstream.json().catch(() => ({ success: false, error: "Something went wrong. Please try again." }));
  const res = NextResponse.json(json, { status: upstream.status });
  // A rejected session (signed out elsewhere, or expired) must not stay in the browser.
  if (upstream.status === 401 && token) {
    res.cookies.set(cookieName(companyCode), "", { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", maxAge: 0 });
  }
  return res;
}

export { handle as GET, handle as PUT, handle as DELETE };
