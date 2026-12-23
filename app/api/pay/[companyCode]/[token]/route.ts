/**
 * Payment-page status for the pay host's own browser code (used to notice a payment that finished
 * while the shopper was away in a UPI app). Server-side proxy to the Express API, like the checkout ones.
 */
import { NextRequest, NextResponse } from "next/server";

function apiBase(): string {
  const base = process.env.SERVICE_API_BASE_URL?.trim().replace(/\/+$/, "");
  if (!base) throw new Error("SERVICE_API_BASE_URL is not configured");
  return base;
}

export async function GET(_req: NextRequest, { params }: { params: Promise<{ companyCode: string; token: string }> }) {
  const { companyCode, token } = await params;
  try {
    const res = await fetch(`${apiBase()}/api/v1/storefront/${encodeURIComponent(companyCode)}/pay/${encodeURIComponent(token)}`, {
      cache: "no-store",
    });
    const json = await res.json().catch(() => ({ success: false, error: "Could not load this payment" }));
    return NextResponse.json(json, { status: res.status, headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json(
      { success: false, error: "Could not reach payments. Try again." },
      { status: 502, headers: { "Cache-Control": "no-store" } }
    );
  }
}
