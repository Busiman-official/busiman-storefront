import type { Metadata } from "next";
import Link from "next/link";
import { PayBody, type PayState } from "./PayBody";

export const metadata: Metadata = {
  title: "Pay",
  robots: { index: false, follow: false },
};

type Loaded = { kind: "ok"; state: PayState } | { kind: "invalid" } | { kind: "error" };

async function loadState(companyCode: string, token: string): Promise<Loaded> {
  const base = process.env.SERVICE_API_BASE_URL?.trim().replace(/\/+$/, "");
  if (!base) return { kind: "error" };
  try {
    const res = await fetch(
      `${base}/api/v1/storefront/${encodeURIComponent(companyCode)}/pay/${encodeURIComponent(token)}`,
      { cache: "no-store" }
    );
    if (res.status === 404) return { kind: "invalid" };
    if (!res.ok) return { kind: "error" };
    const json = (await res.json()) as { success?: boolean; data?: PayState };
    return json.success && json.data ? { kind: "ok", state: json.data } : { kind: "error" };
  } catch {
    return { kind: "error" };
  }
}

export default async function PayPage({ params }: { params: Promise<{ companyCode: string; token: string }> }) {
  const { companyCode, token } = await params;
  const loaded = await loadState(companyCode, token);

  if (loaded.kind === "error") {
    return (
      <main className="mx-auto w-full max-w-md space-y-3 px-4 py-16 text-center">
        <h1 className="text-lg font-semibold">We could not load this page</h1>
        <p className="text-sm text-slate-600">Please check your connection and try again.</p>
        <a className="text-sm font-medium underline" href={`/${encodeURIComponent(companyCode)}/${encodeURIComponent(token)}`}>
          Retry
        </a>
      </main>
    );
  }

  if (loaded.kind === "invalid") {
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

  return <PayBody companyCode={companyCode} initial={loaded.state} token={token} />;
}
