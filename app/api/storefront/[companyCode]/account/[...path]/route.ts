/**
 * The one door between a shopper's browser and the customer-account endpoints of the Express server.
 * The browser only ever talks to the storefront's own origin: the sign-in token lives in an httpOnly
 * cookie that this file sets and reads, so page scripts can never see it. The token is turned into a
 * Bearer header here, on the way to Express, and is stripped from the answer that goes back.
 *
 * Only the paths below are forwarded, so this can never be used to reach any other server route.
 */
import { NextRequest, NextResponse } from "next/server";

const SESSION_MAX_AGE_SECONDS = 30 * 24 * 60 * 60; // matches SHOPPER_SESSION_DAYS on the server

function apiBase(): string {
  const base = process.env.SERVICE_API_BASE_URL?.trim().replace(/\/+$/, "");
  if (!base) throw new Error("SERVICE_API_BASE_URL is not configured");
  return base;
}

/** [method, path pattern]. `:slug` is one path piece. */
const ALLOWED: Array<[string, RegExp]> = [
  ["GET", /^options$/],
  ["POST", /^code$/],
  ["POST", /^verify$/],
  ["GET", /^me$/],
  ["PATCH", /^me$/],
  ["PUT", /^addresses$/],
  ["POST", /^email\/code$/],
  ["POST", /^email\/verify$/],
  ["GET", /^wishlist$/],
  ["PUT", /^wishlist\/[A-Za-z0-9._~-]{1,160}$/],
  ["DELETE", /^wishlist\/[A-Za-z0-9._~-]{1,160}$/],
  ["GET", /^orders$/],
  ["POST", /^logout-all$/],
  ["POST", /^logout$/], // handled here: clears the cookie, nothing to forward
];

const cookieName = (companyCode: string) => `sf_shopper_${companyCode}`;

function clearCookie(res: NextResponse, companyCode: string) {
  res.cookies.set(cookieName(companyCode), "", { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", maxAge: 0 });
}

async function handle(req: NextRequest, { params }: { params: Promise<{ companyCode: string; path: string[] }> }) {
  const { companyCode, path } = await params;
  const sub = path.join("/");
  const method = req.method.toUpperCase();
  if (!ALLOWED.some(([m, re]) => m === method && re.test(sub))) {
    return NextResponse.json({ success: false, error: "Not found" }, { status: 404 });
  }

  if (sub === "logout") {
    const res = NextResponse.json({ success: true, data: { signedOut: true } });
    clearCookie(res, companyCode);
    return res;
  }

  const token = req.cookies.get(cookieName(companyCode))?.value;
  const headers: Record<string, string> = { "Content-Type": "application/json" };
  if (token) headers.Authorization = `Bearer ${token}`;
  const forwardedFor = req.headers.get("x-forwarded-for");
  if (forwardedFor) headers["X-Forwarded-For"] = forwardedFor;

  const hasBody = method !== "GET" && method !== "DELETE";
  let upstream: Response;
  try {
    upstream = await fetch(`${apiBase()}/api/v1/storefront/${encodeURIComponent(companyCode)}/account/${sub}${req.nextUrl.search}`, {
      method,
      headers,
      body: hasBody ? await req.text() : undefined,
      cache: "no-store",
    });
  } catch {
    return NextResponse.json({ success: false, error: "We could not reach the store. Please try again." }, { status: 503 });
  }

  const json = await upstream.json().catch(() => ({ success: false, error: "Something went wrong. Please try again." }));
  const data = json?.data as { token?: string } | undefined;

  if (sub === "verify" && upstream.ok && typeof data?.token === "string") {
    const { token: newToken, ...rest } = data;
    const res = NextResponse.json({ ...json, data: rest }, { status: upstream.status });
    res.cookies.set(cookieName(companyCode), newToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: SESSION_MAX_AGE_SECONDS,
    });
    return res;
  }

  const res = NextResponse.json(json, { status: upstream.status });
  // A rejected session (signed out elsewhere, or expired) must not stay in the browser.
  if (upstream.status === 401 && token) clearCookie(res, companyCode);
  return res;
}

export { handle as GET, handle as POST, handle as PUT, handle as PATCH, handle as DELETE };
