import { NextRequest, NextResponse } from "next/server";

function apiBase(): string {
  const base = process.env.SERVICE_API_BASE_URL?.trim().replace(/\/+$/, "");
  if (!base) throw new Error("SERVICE_API_BASE_URL is not configured");
  return base;
}

export async function POST(req: NextRequest, { params }: { params: Promise<{ companyCode: string; token: string }> }) {
  const { companyCode, token } = await params;
  // Razorpay's signed result is forwarded as-is and checked by the server. Only these three string
  // fields are passed on, nothing else the browser sends.
  // Cashfree sends an empty body (the server asks Cashfree itself); a missing or invalid body is `{}`.
  const parsed: unknown = await req.json().catch(() => ({}));
  const incoming = (parsed && typeof parsed === "object" ? parsed : {}) as Record<string, unknown>;
  const body: Record<string, string> = {};
  for (const key of ["razorpay_payment_id", "razorpay_order_id", "razorpay_signature"]) {
    if (typeof incoming[key] === "string") body[key] = incoming[key] as string;
  }
  try {
    const res = await fetch(
      `${apiBase()}/api/v1/storefront/${encodeURIComponent(companyCode)}/pay/${encodeURIComponent(token)}/confirm`,
      { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body), cache: "no-store" }
    );
    const json = await res.json().catch(() => ({ success: false, error: "Payment could not be completed" }));
    return NextResponse.json(json, { status: res.status, headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json(
      { success: false, error: "Could not reach payments. Try again." },
      { status: 502, headers: { "Cache-Control": "no-store" } }
    );
  }
}
