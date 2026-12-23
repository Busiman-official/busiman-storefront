/**
 * Proxies the browser's checkout POST to the Express API server-side, so the storefront's own
 * origin is the only one the browser ever talks to (no CORS configuration needed on the Express
 * side for arbitrary storefront subdomains/custom domains).
 */
import { NextRequest, NextResponse } from "next/server";

function apiBase(): string {
  const base = process.env.SERVICE_API_BASE_URL?.trim().replace(/\/+$/, "");
  if (!base) throw new Error("SERVICE_API_BASE_URL is not configured");
  return base;
}

export async function POST(req: NextRequest, { params }: { params: Promise<{ companyCode: string }> }) {
  const { companyCode } = await params;
  // Which store address the shopper is on, taken here on the server from the request's own host (never
  // from the browser's body). The API only uses it, after checking it belongs to this store, to send the
  // shopper back from the central payment page.
  let body = await req.text();
  try {
    const host = (req.headers.get("x-forwarded-host") || req.headers.get("host") || "").split(",")[0].trim();
    const parsed = JSON.parse(body) as Record<string, unknown>;
    delete parsed.returnOrigin;
    if (host) parsed.returnOrigin = `https://${host}`;
    body = JSON.stringify(parsed);
  } catch {
    // Not JSON: forward untouched and let the API reject it.
  }
  const res = await fetch(`${apiBase()}/api/v1/storefront/${encodeURIComponent(companyCode)}/checkout`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body,
    cache: "no-store",
  });
  const json = await res.json();
  return NextResponse.json(json, { status: res.status });
}
