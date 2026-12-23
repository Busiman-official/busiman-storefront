import type { Metadata } from "next";
import Link from "next/link";
import { PayBody, type PayState } from "./PayBody";

export const metadata: Metadata = {
  title: "Pay",
  robots: { index: false, follow: false },
};

async function loadState(companyCode: string, token: string): Promise<PayState | null> {
  const base = process.env.SERVICE_API_BASE_URL?.trim().replace(/\/+$/, "");
  if (!base) return null;
  try {
    const res = await fetch(
      `${base}/api/v1/storefront/${encodeURIComponent(companyCode)}/pay/${encodeURIComponent(token)}`,
      { cache: "no-store" }
    );
    if (!res.ok) return null;
    const json = (await res.json()) as { success?: boolean; data?: PayState };
    return json.success && json.data ? json.data : null;
  } catch {
    return null;
  }
}

export default async function PayPage({ params }: { params: Promise<{ companyCode: string; token: string }> }) {
  const { companyCode, token } = await params;
  const state = await loadState(companyCode, token);

  if (!state) {
    return (
      <main className="mx-auto w-full max-w-md space-y-3 px-4 py-16 text-center">
        <h1 className="text-lg font-semibold">This payment link is not valid</h1>
        <p className="text-sm text-slate-600">Go back to the store and check out again.</p>
        <Link className="text-sm font-medium underline" href="/">
          Busiman Pay
        </Link>
      </main>
    );
  }

  return <PayBody companyCode={companyCode} initial={state} token={token} />;
}
