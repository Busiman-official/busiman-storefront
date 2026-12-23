/**
 * Host-header routing — one deployment serves every tenant's storefront. Resolves a request's
 * subdomain OR a verified custom domain (Phase 3) to a companyCode and rewrites it into
 * /s/[companyCode], so page code never has to parse hostnames itself.
 * See specs/ecommerce_storefront.spec.md §3.1 (Vercel "Platforms" pattern) and ADR-002/003.
 * Named `proxy.ts` per Next.js 16's renamed middleware convention (the old `middleware.ts` file is
 * deprecated as of this version).
 *
 * Deliberately `cache: "no-store"` on the custom-domain lookup — ONE cache layer (the server's own
 * resolve-domain cache, ~5min TTL, busted on every domain status change) rather than two
 * uncoordinated ones. An earlier version of this app's catalog/site fetches made exactly this
 * mistake (see lib/api.ts's own header comment for the real bug it caused) — not repeating it here.
 */
import { NextRequest, NextResponse } from "next/server";
import { isPayHost, resolveCompanyCodeFromHost } from "./lib/resolveTenant";

export async function proxy(req: NextRequest) {
  // Next.js's own top-level /api/* route handlers (storefront's checkout, admin login, etc.) are
  // not tenant pages — they must never get a `/s/{companyCode}` prefix, or they 404.
  if (req.nextUrl.pathname.startsWith("/api/")) return NextResponse.next();

  // The central payment host (pay.busiman.org) is not a store: every path is served from app/pay.
  // `/` is the about page, `/terms` etc. are the info pages, `/{companyCode}/{token}` is a payment.
  if (isPayHost(req.headers.get("host") || "")) {
    const url = req.nextUrl.clone();
    url.pathname = `/pay${req.nextUrl.pathname === "/" ? "" : req.nextUrl.pathname}`;
    const res = NextResponse.rewrite(url);
    // next.config headers match the path before this rewrite, so they never see /pay. Set them here:
    // never framed by another site, and the payment token in the address must not leak via Referer.
    res.headers.set("Content-Security-Policy", "frame-ancestors 'none'");
    res.headers.set("X-Frame-Options", "DENY");
    res.headers.set("Referrer-Policy", "no-referrer");
    return res;
  }

  const companyCode = await resolveCompanyCodeFromHost(req.headers.get("host") || "", req.nextUrl.searchParams);
  if (!companyCode) return NextResponse.next();

  // Every in-app <Link> is built as an absolute `/s/{companyCode}/...` path (see AdminNavGuard.tsx's
  // header comment for why) — so a client-side navigation's request path already carries that
  // prefix. Only the very first request into a tenant (bare host, no path) doesn't. Prepending
  // unconditionally would double the prefix on every second+ navigation; only rewrite when it's
  // actually missing.
  const encoded = encodeURIComponent(companyCode);
  const publicRoot = `/s/${encoded}`;
  if (req.nextUrl.pathname === publicRoot || req.nextUrl.pathname.startsWith(`${publicRoot}/`)) {
    return NextResponse.next();
  }

  const url = req.nextUrl.clone();
  const suffix = req.nextUrl.pathname === "/" ? "" : req.nextUrl.pathname;
  url.pathname = `${publicRoot}${suffix}`;
  return NextResponse.rewrite(url);
}

export const config = {
  matcher: ["/((?!_next|favicon.ico|robots.txt|sitemap.xml).*)"],
};
