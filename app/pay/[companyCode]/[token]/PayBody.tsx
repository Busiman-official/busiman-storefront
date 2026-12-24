"use client";

import Script from "next/script";
import { useCallback, useEffect, useRef, useState } from "react";

type RazorpayResponse = { razorpay_payment_id: string; razorpay_order_id: string; razorpay_signature: string };

type ClientConfig =
  | { mock: true }
  | {
      provider: "razorpay";
      mode: "test" | "live";
      keyId: string;
      orderId: string;
      amount: number;
      currency: string;
      prefill?: { name?: string; contact?: string; email?: string };
    }
  | { provider: "cashfree"; mode: "sandbox" | "production"; paymentSessionId: string; orderId: string };

type CashfreeResult = { error?: { message?: string }; paymentDetails?: unknown; redirect?: boolean } | undefined;

declare global {
  interface Window {
    Cashfree?: (options: { mode: "sandbox" | "production" }) => {
      checkout: (options: { paymentSessionId: string; redirectTarget: "_modal" }) => Promise<CashfreeResult>;
    };
  }
}

export type PayState =
  | { state: "ready"; storeName: string; accent: string; amount: number; currency: string; clientConfig: ClientConfig; cancelUrl: string }
  | { state: "paid"; storeName: string; accent: string; redirectUrl: string }
  | { state: "confirming"; storeName: string; accent: string; cancelUrl: string }
  | { state: "closed"; storeName: string; accent: string; cancelUrl: string }
  | { state: "expired"; storeName: string; accent: string; cancelUrl: string };

type RazorpayInstance = { open: () => void; on: (event: string, cb: () => void) => void };
type RazorpayCtor = new (options: {
  key: string;
  order_id: string;
  amount: number;
  currency: string;
  name: string;
  prefill?: { name?: string; contact?: string; email?: string };
  theme?: { color?: string };
  handler: (response: RazorpayResponse) => void;
  modal?: { ondismiss?: () => void };
}) => RazorpayInstance;

/** The page's `amount` comes from the server in major units (rupees, e.g. 499), not paise. Only the
 * Razorpay window's own `clientConfig.amount` is in paise. */
function money(amount: number, currency: string): string {
  try {
    return new Intl.NumberFormat("en-IN", { style: "currency", currency }).format(amount);
  } catch {
    return `${amount.toFixed(2)} ${currency}`;
  }
}

const POLL_MS = 8000;

export function PayBody({ companyCode, token, initial }: { companyCode: string; token: string; initial: PayState }) {
  const [state, setState] = useState<PayState>(initial);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [scriptReady, setScriptReady] = useState(false);
  const [scriptError, setScriptError] = useState(false);
  const [scriptAttempt, setScriptAttempt] = useState(0);
  const opened = useRef(false);
  const windowOpen = useRef(false);
  const finished = useRef(false);

  const goTo = useCallback((url: string) => {
    if (finished.current) return;
    finished.current = true;
    window.location.replace(url);
  }, []);

  const confirm = useCallback(
    async (proof?: RazorpayResponse) => {
      setBusy(true);
      setMessage(null);
      try {
        const res = await fetch(`/api/pay/${encodeURIComponent(companyCode)}/${encodeURIComponent(token)}/confirm`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(proof ?? {}),
        });
        const json = await res.json().catch(() => null);
        if (res.ok && json?.success && json.data?.redirectUrl) {
          goTo(json.data.redirectUrl as string);
          return;
        }
        const errText = typeof json?.error === "string" ? json.error : "";
        if (res.status === 409 || errText.includes("already been processed")) {
          // The server is already finishing this payment (usually from Razorpay's own notice).
          setState((s) =>
            s.state === "ready" ? { state: "confirming", storeName: s.storeName, accent: s.accent, cancelUrl: s.cancelUrl } : s
          );
          return;
        }
        setMessage(errText || "We could not confirm your payment yet. If money was deducted, it will be matched to your order automatically.");
      } catch {
        setMessage("Network error. Please check your connection. If money was deducted, it will be matched to your order automatically.");
      } finally {
        setBusy(false);
      }
    },
    [companyCode, token, goTo]
  );

  const openModal = useCallback(() => {
    if (state.state !== "ready" || windowOpen.current) return;
    const cfg = state.clientConfig;
    if ("mock" in cfg) {
      void confirm();
      return;
    }
    if (cfg.provider === "cashfree") {
      const Cashfree = window.Cashfree;
      if (!Cashfree) {
        setMessage("Payment could not load. Please refresh and try again.");
        return;
      }
      setMessage(null);
      windowOpen.current = true;
      void (async () => {
        try {
          const result = await Cashfree({ mode: cfg.mode }).checkout({
            paymentSessionId: cfg.paymentSessionId,
            redirectTarget: "_modal",
          });
          windowOpen.current = false;
          if (result?.error) {
            setMessage("Payment was not completed. You can try again.");
            return;
          }
          void confirm();
        } catch {
          windowOpen.current = false;
          setMessage("Your payment did not go through. You can try again.");
        }
      })();
      return;
    }
    const Razorpay = (window as unknown as { Razorpay?: RazorpayCtor }).Razorpay;
    if (!Razorpay) {
      setMessage("Payment could not load. Please refresh and try again.");
      return;
    }
    setMessage(null);
    windowOpen.current = true;
    const rzp = new Razorpay({
      key: cfg.keyId,
      order_id: cfg.orderId,
      amount: cfg.amount,
      currency: cfg.currency,
      name: state.storeName,
      prefill: cfg.prefill,
      theme: { color: state.accent },
      handler: (response) => {
        windowOpen.current = false;
        void confirm(response);
      },
      modal: {
        ondismiss: () => {
          windowOpen.current = false;
          setMessage("Payment was not completed. You can try again.");
        },
      },
    });
    rzp.on("payment.failed", () => {
      windowOpen.current = false;
      setMessage("Your payment did not go through. You can try again.");
    });
    rzp.open();
  }, [state, confirm]);

  const retryScript = useCallback(() => {
    setScriptError(false);
    setScriptAttempt((n) => n + 1);
  }, []);

  // Open once automatically as soon as the payment script is ready.
  useEffect(() => {
    if (state.state !== "ready" || !scriptReady || opened.current) return;
    opened.current = true;
    openModal();
  }, [state, scriptReady, openModal]);

  // Paid or closed on arrival: go straight back to the store.
  useEffect(() => {
    if (state.state === "paid") goTo(state.redirectUrl);
  }, [state, goTo]);

  // A UPI app can finish the payment while this page was in the background and the browser never
  // delivers the result. Keep asking the server; the webhook confirms it, and we move on when it does.
  useEffect(() => {
    if (state.state !== "ready" && state.state !== "confirming") return;
    const waitingOn = state.state;
    const startedAt = Date.now();
    const id = window.setInterval(async () => {
      // The payment link only lives for 30 minutes; stop asking after that.
      if (Date.now() - startedAt > 30 * 60 * 1000) {
        window.clearInterval(id);
        return;
      }
      try {
        const res = await fetch(`/api/pay/${encodeURIComponent(companyCode)}/${encodeURIComponent(token)}`, { cache: "no-store" });
        const json = await res.json().catch(() => null);
        const next = json?.data?.state;
        if (res.ok && json?.success && (next === "paid" || (waitingOn === "confirming" && (next === "closed" || next === "expired")))) {
          setState(json.data as PayState);
        }
      } catch {
        // Keep waiting.
      }
    }, POLL_MS);
    return () => window.clearInterval(id);
  }, [state.state, companyCode, token]);

  if (state.state === "paid") {
    return (
      <main className="mx-auto w-full max-w-md px-4 py-16 text-center">
        <p className="text-sm text-slate-600" role="status">
          Payment received. Taking you back to {state.storeName}…
        </p>
      </main>
    );
  }

  if (state.state === "confirming") {
    return (
      <main className="mx-auto w-full max-w-md space-y-4 px-4 py-16 text-center">
        <p className="text-sm text-slate-600" role="status">
          Confirming your payment…
        </p>
        <p className="text-xs text-slate-500">Please keep this page open. We will take you back to {state.storeName} when it is done.</p>
        <a className="inline-block text-sm text-slate-600 underline" href={state.cancelUrl}>
          Back to {state.storeName}
        </a>
      </main>
    );
  }

  if (state.state === "closed" || state.state === "expired") {
    return (
      <main className="mx-auto w-full max-w-md space-y-4 px-4 py-16 text-center">
        <h1 className="text-lg font-semibold">
          {state.state === "expired" ? "This payment link has expired" : "This payment is closed"}
        </h1>
        <p className="text-sm text-slate-600">Go back to {state.storeName} and check out again.</p>
        <a className="inline-block rounded-md px-4 py-2 text-sm font-medium text-white" href={state.cancelUrl} style={{ backgroundColor: state.accent }}>
          Back to {state.storeName}
        </a>
      </main>
    );
  }

  return (
    <main className="mx-auto w-full max-w-md space-y-5 px-4 py-12">
      {"mock" in state.clientConfig ? null : (
        <Script
          key={scriptAttempt}
          id={`${state.clientConfig.provider}-checkout-${scriptAttempt}`}
          src={
            state.clientConfig.provider === "cashfree"
              ? `https://sdk.cashfree.com/js/v3/cashfree.js${scriptAttempt > 0 ? `?retry=${scriptAttempt}` : ""}`
              : `https://checkout.razorpay.com/v1/checkout.js${scriptAttempt > 0 ? `?retry=${scriptAttempt}` : ""}`
          }
          strategy="afterInteractive"
          onReady={() => {
            setScriptError(false);
            setScriptReady(true);
          }}
          onError={() => setScriptError(true)}
        />
      )}
      <h1 className="sr-only">Pay {state.storeName}</h1>
      <div className="rounded-lg border border-slate-200 bg-white p-5 text-center">
        <p className="text-sm text-slate-600">Paying {state.storeName}</p>
        <p className="mt-1 text-3xl font-semibold">{money(state.amount, state.currency)}</p>
        {"mock" in state.clientConfig || state.clientConfig.provider !== "razorpay" || !state.clientConfig.prefill?.name ? null : (
          <p className="mt-2 text-xs text-slate-500">Order for {state.clientConfig.prefill.name}</p>
        )}
      </div>
      {scriptError && !scriptReady ? (
        <p className="rounded-md bg-amber-50 px-3 py-2 text-sm text-amber-900" role="alert">
          Payment could not load. Check your connection and try again.
        </p>
      ) : null}
      {message ? (
        <p className="rounded-md bg-amber-50 px-3 py-2 text-sm text-amber-900" role="alert">
          {message}
        </p>
      ) : null}
      <button
        className="w-full rounded-md px-4 py-3 text-sm font-medium text-white disabled:opacity-60"
        disabled={busy || (!scriptReady && !scriptError && !("mock" in state.clientConfig))}
        onClick={scriptError && !scriptReady ? retryScript : openModal}
        style={{ backgroundColor: state.accent }}
        type="button"
      >
        {busy ? "Confirming payment…" : scriptError && !scriptReady ? "Retry" : `Pay ${money(state.amount, state.currency)}`}
      </button>
      <p className="text-center text-sm">
        <a className="text-slate-600 underline" href={state.cancelUrl}>
          Cancel and go back
        </a>
      </p>
    </main>
  );
}
