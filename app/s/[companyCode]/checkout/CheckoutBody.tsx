"use client";

import Link from "next/link";
import Script from "next/script";
import { useEffect, useMemo, useRef, useState } from "react";
import { useAccount } from "@/components/account/AccountProvider";
import { useCart } from "@/components/CartProvider";
import { formatPrice } from "@/components/templates/shared";

type ClientConfig =
  | { mock: true; note?: string }
  | {
      provider: "razorpay";
      mode: "test" | "live";
      keyId: string;
      orderId: string;
      /** In paise, exactly as Razorpay created the order. */
      amount: number;
      currency: string;
      prefill?: { name?: string; contact?: string; email?: string };
    }
  | { provider: "cashfree"; mode: "sandbox" | "production"; paymentSessionId: string; orderId: string };

type CashfreeResult = { error?: { message?: string }; paymentDetails?: unknown; redirect?: boolean } | undefined;

type RazorpayResponse = { razorpay_payment_id: string; razorpay_order_id: string; razorpay_signature: string };

type RazorpayInstance = {
  open: () => void;
  on: (event: "payment.failed", handler: (response: unknown) => void) => void;
};

type PaymentMethod = "online" | "cod";

type Stage = { kind: "form" } | { kind: "processing" } | { kind: "success"; orderNumbers: string[]; orderStatusToken: string } | { kind: "error"; message: string };

declare global {
  interface Window {
    Razorpay?: new (options: {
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
    Cashfree?: (options: { mode: "sandbox" | "production" }) => {
      checkout: (options: { paymentSessionId: string; redirectTarget: "_modal" }) => Promise<CashfreeResult>;
    };
  }
}

const CASHFREE_SDK_URL = "https://sdk.cashfree.com/js/v3/cashfree.js";

/** The Cashfree script is only fetched once we know this store uses Cashfree (the choice arrives with
 * the checkout response), so Razorpay-only and card-free stores never load it. */
function loadCashfreeSdk(): Promise<boolean> {
  if (window.Cashfree) return Promise.resolve(true);
  return new Promise((resolve) => {
    const el = document.createElement("script");
    el.src = CASHFREE_SDK_URL;
    el.async = true;
    el.onload = () => resolve(Boolean(window.Cashfree));
    el.onerror = () => resolve(false);
    document.head.appendChild(el);
  });
}

function todayYmd(): string {
  return new Date().toISOString().slice(0, 10);
}

/** A plain field label + input wrapper, used throughout the form below — one place to keep
 * label/input spacing consistent rather than repeating the pair's markup at every field. */
function Field({ label, htmlFor, hint, children }: { label: string; htmlFor: string; hint?: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1">
      <label className="text-xs font-medium text-sf-ink-soft" htmlFor={htmlFor}>
        {label}
      </label>
      {children}
      {hint ? <p className="text-xs text-sf-ink-soft">{hint}</p> : null}
    </div>
  );
}

const inputClass = "w-full rounded-md border border-sf-line bg-sf-surface px-3 py-2 text-sm text-sf-ink outline-none focus:border-sf-ink-soft";

export function CheckoutBody({
  companyCode,
  accent,
  currency,
  codEnabled,
  onlineAvailable = true,
  codMaxOrderValue,
  codExtraFee,
  storeName,
  paymentCancelled,
}: {
  paymentCancelled?: boolean;
  companyCode: string;
  accent: string;
  currency: string;
  codEnabled: boolean;
  /** False until the store can take online payments. Undefined (older server) counts as true. */
  onlineAvailable?: boolean;
  codMaxOrderValue?: number;
  codExtraFee: number;
  storeName?: string;
}) {
  const { items, totalAmount, clear } = useCart();
  const { status: accountStatus, shopper, openLogin } = useAccount();

  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [address, setAddress] = useState("");
  const [pincode, setPincode] = useState("");
  const [deliveryDate, setDeliveryDate] = useState("");
  const [deliveryInstructions, setDeliveryInstructions] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>(onlineAvailable ? "online" : "cod");
  const [stage, setStage] = useState<Stage>(
    paymentCancelled ? { kind: "error", message: "Payment was not completed. You can try again." } : { kind: "form" }
  );

  const [deliveryEstimate, setDeliveryEstimate] = useState<number | null>(null);
  const [estimatingDelivery, setEstimatingDelivery] = useState(false);

  const minDeliveryDate = useMemo(() => todayYmd(), []);

  // Start with what we already know: a signed-in shopper's saved address (or their name, mobile and
  // email), otherwise the pincode they gave in the header. Runs once, and never over what they typed.
  const prefilled = useRef(false);
  useEffect(() => {
    if (prefilled.current || accountStatus === "loading") return;
    prefilled.current = true;
    const first = shopper?.addresses[0];
    if (first) {
      setName(first.name);
      setPhone(first.phone);
      setAddress(first.address);
      setPincode(first.pincode);
    } else {
      if (shopper?.name) setName(shopper.name);
      if (shopper?.phone) setPhone(shopper.phone);
      try {
        const remembered = localStorage.getItem(`sf_pincode_${companyCode}`);
        if (remembered && /^\d{6}$/.test(remembered)) setPincode(remembered);
      } catch {
        /* private mode: the shopper types it */
      }
    }
    if (shopper?.email) setEmail(shopper.email);
  }, [accountStatus, shopper, companyCode]);

  // Back button from the payment page can restore this page from the browser's cache while it still
  // says "Please wait". Put the form back so the shopper can continue.
  useEffect(() => {
    const onPageShow = (event: PageTransitionEvent) => {
      if (event.persisted) setStage((s) => (s.kind === "processing" ? { kind: "form" } : s));
    };
    window.addEventListener("pageshow", onPageShow);
    return () => window.removeEventListener("pageshow", onPageShow);
  }, []);

  // Live delivery-charge preview — fires as soon as a valid 6-digit pincode is typed, debounced so
  // it doesn't fire on every keystroke. Read-only lookup, no checkout record created.
  // Runs for every store, not only distance-priced ones: with a courier connected the server answers with the real
  // courier rate, otherwise with the store's flat or distance charge, so the shopper always sees the delivery amount here.
  useEffect(() => {
    const trimmed = pincode.trim();
    if (!/^\d{6}$/.test(trimmed)) {
      setDeliveryEstimate(null);
      setEstimatingDelivery(false);
      return;
    }
    let cancelled = false;
    setEstimatingDelivery(true);
    const itemsParam = encodeURIComponent(items.map((i) => `${i.slug}:${i.variantId ?? ""}:${i.quantity}`).join(";"));
    const timer = setTimeout(() => {
      fetch(`/api/storefront/${companyCode}/delivery-estimate?pincode=${trimmed}&subtotal=${totalAmount}&items=${itemsParam}`, { cache: "no-store" })
        .then((r) => r.json())
        .then((json) => {
          if (cancelled) return;
          setDeliveryEstimate(json.success ? json.data.shippingFee : null);
        })
        .catch(() => {
          if (!cancelled) setDeliveryEstimate(null);
        })
        .finally(() => {
          if (!cancelled) setEstimatingDelivery(false);
        });
    }, 400);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pincode, companyCode, totalAmount, items.map((i) => `${i.slug}:${i.variantId ?? ""}:${i.quantity}`).join(",")]);

  // A rough, client-side-only eligibility check (the real gate is server-side, re-checked against
  // the final amount including delivery) — just enough to decide whether COD is worth offering
  // before the shopper fills in the rest of the form.
  const codOverCap = codEnabled && codMaxOrderValue != null && totalAmount > codMaxOrderValue;
  const codAvailable = codEnabled && !codOverCap;
  // Online payment not ready for this store: cash on delivery is the only way to pay. Never fall
  // back to "online" here, the server would refuse it.
  const codOnly = !onlineAvailable;
  const noPaymentWay = codOnly && !codAvailable;
  const method: PaymentMethod = codOnly ? "cod" : codAvailable ? paymentMethod : "online";

  // Always needed: the seller's courier cannot be booked without it, even when delivery is a flat charge.
  const pincodeValid = /^\d{6}$/.test(pincode.trim());
  const canSubmit =
    name.trim().length > 0 && phone.trim().length >= 10 && address.trim().length > 0 && pincodeValid && items.length > 0 && !noPaymentWay;

  // Razorpay's window reports back through `handler` (payment done) or `ondismiss` (closed without
  // paying). The result it hands us is only passed on — the server checks Razorpay's signature AND
  // asks Razorpay itself whether the order is paid before creating anything.
  function openRazorpayCheckout(checkoutId: string, orderStatusToken: string, config: Extract<ClientConfig, { provider: "razorpay" }>) {
    if (!window.Razorpay) {
      setStage({ kind: "error", message: "Payment could not load — please refresh and try again" });
      return;
    }
    const notCompleted = "Payment was not completed. You can try again.";
    let settled = false;
    const rzp = new window.Razorpay({
      key: config.keyId,
      order_id: config.orderId,
      amount: config.amount,
      currency: config.currency,
      name: storeName?.trim() || "Checkout",
      prefill: config.prefill,
      theme: { color: accent },
      handler: (response) => {
        settled = true;
        void finalizeCheckout(checkoutId, orderStatusToken, response);
      },
      modal: {
        ondismiss: () => {
          if (!settled) setStage({ kind: "error", message: notCompleted });
        },
      },
    });
    rzp.on("payment.failed", () => {
      // The shopper can retry inside the same window, so the window stays open; this only updates
      // the message they will see if they close it.
      setStage({ kind: "error", message: "Your payment did not go through. You can try again." });
    });
    // Back to the form (cart untouched) behind the window; processing shows again once it is paid.
    setStage({ kind: "form" });
    rzp.open();
  }
  // Cashfree has no result we can verify in the browser: when its window closes without an error we
  // ask the server (empty body), and the server checks with Cashfree itself.
  async function openCashfreeCheckout(checkoutId: string, orderStatusToken: string, config: Extract<ClientConfig, { provider: "cashfree" }>) {
    if (!(await loadCashfreeSdk()) || !window.Cashfree) {
      setStage({ kind: "error", message: "Payment could not load — please refresh and try again" });
      return;
    }
    setStage({ kind: "form" });
    try {
      const result = await window.Cashfree({ mode: config.mode }).checkout({
        paymentSessionId: config.paymentSessionId,
        redirectTarget: "_modal",
      });
      if (result?.error) {
        setStage({ kind: "error", message: "Payment was not completed. You can try again." });
        return;
      }
      await finalizeCheckout(checkoutId, orderStatusToken);
    } catch {
      setStage({ kind: "error", message: "Your payment did not go through. You can try again." });
    }
  }
  async function finalizeCheckout(checkoutId: string, orderStatusToken: string, razorpayResult?: RazorpayResponse) {
    setStage({ kind: "processing" });
    try {
      const res = await fetch(`/api/storefront/${companyCode}/checkout/${checkoutId}/confirm`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          razorpayResult
            ? {
                razorpay_payment_id: razorpayResult.razorpay_payment_id,
                razorpay_order_id: razorpayResult.razorpay_order_id,
                razorpay_signature: razorpayResult.razorpay_signature,
              }
            : {}
        ),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        setStage({ kind: "error", message: json?.error || "Payment could not be completed" });
        return;
      }
      clear();
      setStage({ kind: "success", orderNumbers: json.data.orderNumbers, orderStatusToken });
    } catch {
      setStage({ kind: "error", message: "Network error — please check your connection and try again" });
    }
  }

  async function startCheckout() {
    setStage({ kind: "processing" });
    try {
      const res = await fetch(`/api/storefront/${companyCode}/checkout`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customer: {
            name: name.trim(),
            phone: phone.trim(),
            email: email.trim() || undefined,
            address: address.trim(),
            pincode: pincode.trim(),
            deliveryDate: deliveryDate || undefined,
            deliveryInstructions: deliveryInstructions.trim() || undefined,
          },
          lines: items.map((i) => ({ slug: i.slug, quantity: i.quantity, variantId: i.variantId })),
          paymentMethod: method,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        setStage({ kind: "error", message: json?.error || "Could not start checkout" });
        return;
      }
      if (json.data.paymentMethod === "cod") {
        clear();
        setStage({ kind: "success", orderNumbers: json.data.orderNumbers, orderStatusToken: json.data.orderStatusToken });
        return;
      }
      // Online payment — open the gateway immediately. No separate "awaiting payment" screen: one
      // click on "Continue to payment" goes straight to the gateway (Razorpay opens as a window over
      // this same page, never a page navigation).
      const { checkoutId, orderStatusToken, clientConfig, payUrl } = json.data as {
        checkoutId: string;
        orderStatusToken: string;
        clientConfig: ClientConfig;
        payUrl?: string;
      };
      // When the platform has a central payment page, the shopper pays there and comes back to their
      // order page. The cart stays until they return paid, so a cancelled payment loses nothing.
      if (payUrl) {
        window.location.assign(payUrl);
        return;
      }
      if ("mock" in clientConfig) {
        await finalizeCheckout(checkoutId, orderStatusToken);
      } else if (clientConfig.provider === "cashfree") {
        await openCashfreeCheckout(checkoutId, orderStatusToken, clientConfig);
      } else {
        openRazorpayCheckout(checkoutId, orderStatusToken, clientConfig);
      }
    } catch {
      setStage({ kind: "error", message: "Network error — please check your connection and try again" });
    }
  }

  if (items.length === 0 && stage.kind !== "success") {
    return (
      <main className="mx-auto w-full max-w-md flex-1 space-y-4 px-4 py-12 text-center">
        <p className="text-sm text-sf-ink-soft">Your cart is empty.</p>
        <Link className="text-sm font-medium underline" href={`/s/${companyCode}`}>
          Back to store
        </Link>
      </main>
    );
  }

  if (stage.kind === "success") {
    return (
      <main className="mx-auto w-full max-w-md flex-1 space-y-4 px-4 py-12 text-center">
        <h1 className="font-heading text-xl font-semibold text-sf-ink">Order placed</h1>
        <p className="text-sm text-sf-ink-soft">
          {stage.orderNumbers.length === 1
            ? `Your order ${stage.orderNumbers[0]} has been placed.`
            : `Your orders ${stage.orderNumbers.join(", ")} have been placed.`}
        </p>
        <div className="space-y-2">
          <Link className="block rounded-md px-4 py-2 text-sm font-semibold text-sf-on-accent" href={`/s/${companyCode}`} style={{ backgroundColor: accent }}>
            Continue shopping
          </Link>
          <Link className="block text-sm font-medium underline" href={`/s/${companyCode}/orders/${stage.orderStatusToken}`}>
            Track your order
          </Link>
        </div>
      </main>
    );
  }

  const showCodFee = method === "cod" && codAvailable && codExtraFee > 0;
  const deliveryKnown = deliveryEstimate != null;
  const formTotal = totalAmount + (showCodFee ? codExtraFee : 0) + (deliveryKnown ? deliveryEstimate! : 0);

  const summary = (
    <div className="space-y-4 rounded-lg border border-sf-line bg-sf-surface p-4">
      <ul className="space-y-2.5">
        {items.map((item) => (
          <li className="flex items-start justify-between gap-3 text-sm" key={`${item.slug}:${item.variantId ?? ""}`}>
            <div className="min-w-0">
              <p className="truncate text-sf-ink">
                {item.name}
                <span className="text-sf-ink-soft"> × {item.quantity}</span>
              </p>
              {item.variantName ? <p className="text-xs text-sf-ink-soft">{item.variantName}</p> : null}
            </div>
            <span className="sf-price flex-none text-sf-ink">{formatPrice((item.price ?? 0) * item.quantity, currency)}</span>
          </li>
        ))}
      </ul>

      <div className="space-y-1.5 border-t border-sf-line pt-3 text-sm">
        <div className="flex items-center justify-between text-sf-ink-soft">
          <span>Subtotal</span>
          <span className="sf-price">{formatPrice(totalAmount, currency)}</span>
        </div>
        <div className="flex items-center justify-between text-sf-ink-soft">
          <span>Delivery</span>
          <span className="sf-price">
            {deliveryKnown
              ? deliveryEstimate! > 0
                ? formatPrice(deliveryEstimate!, currency)
                : "Free"
              : estimatingDelivery
                ? "Calculating…"
                : "Enter your pincode"}
          </span>
        </div>
        {showCodFee ? (
          <div className="flex items-center justify-between text-sf-ink-soft">
            <span>Cash on Delivery fee</span>
            <span className="sf-price">{formatPrice(codExtraFee, currency)}</span>
          </div>
        ) : null}
        <div className="flex items-center justify-between border-t border-sf-line pt-1.5 font-semibold text-sf-ink">
          <span>Total</span>
          <span className="sf-price">{formatPrice(formTotal, currency)}</span>
        </div>
      </div>
    </div>
  );

  return (
    <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8" id="section-page-content">
      <Script src="https://checkout.razorpay.com/v1/checkout.js" strategy="afterInteractive" />
      <h1 className="font-heading text-lg font-semibold text-sf-ink">Checkout</h1>

      <div className="mt-6 grid grid-cols-1 gap-8 lg:grid-cols-[1fr_340px] lg:items-start">
        <div className="space-y-6 lg:order-1">
          {stage.kind === "error" ? (
            <p className="rounded-md bg-red-50 p-3 text-sm text-red-700">{stage.message}</p>
          ) : null}

          <form
            className="space-y-5"
            onSubmit={(e) => {
              e.preventDefault();
              void startCheckout();
            }}
          >
            <div className="space-y-4 rounded-lg border border-sf-line bg-sf-surface p-4">
              <h2 className="font-heading text-sm font-semibold text-sf-ink">Contact & delivery</h2>
              {shopper && shopper.addresses.length > 0 ? (
                <div aria-label="Saved addresses" className="flex flex-wrap items-center gap-2" role="group">
                  <span className="text-xs text-sf-ink-soft">Use a saved address:</span>
                  {shopper.addresses.map((a) => (
                    <button
                      className="cursor-pointer border border-sf-line px-3 py-1.5 text-xs font-medium text-sf-ink transition-colors hover:border-sf-ink"
                      key={a.id}
                      onClick={() => {
                        setName(a.name);
                        setPhone(a.phone);
                        setAddress(a.address);
                        setPincode(a.pincode);
                      }}
                      type="button"
                    >
                      {a.label}
                    </button>
                  ))}
                </div>
              ) : null}
              {accountStatus === "guest" ? (
                <p className="text-xs text-sf-ink-soft">
                  Have an account?{" "}
                  <button
                    className="cursor-pointer font-medium text-sf-ink underline underline-offset-2"
                    onClick={() => openLogin({ reason: "Sign in to use your saved details and to track this order later." })}
                    type="button"
                  >
                    Sign in
                  </button>{" "}
                  to fill this in and see your orders later.
                </p>
              ) : null}
              <Field htmlFor="name" label="Your name">
                <input className={inputClass} id="name" onChange={(e) => setName(e.target.value)} required value={name} />
              </Field>
              <Field htmlFor="phone" label="Phone number">
                <input className={inputClass} id="phone" inputMode="tel" onChange={(e) => setPhone(e.target.value)} required value={phone} />
              </Field>
              <Field htmlFor="address" label="Delivery address">
                <textarea
                  className={inputClass}
                  id="address"
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="House/flat, street, locality, city"
                  required
                  rows={3}
                  value={address}
                />
              </Field>
              <Field
                hint="Delivery charge is calculated from your pincode, and the seller sends your parcel there."
                htmlFor="pincode"
                label="Delivery pincode"
              >
                <input
                  autoComplete="postal-code"
                  className={inputClass}
                  id="pincode"
                  inputMode="numeric"
                  maxLength={6}
                  onChange={(e) => setPincode(e.target.value.replace(/\D/g, ""))}
                  placeholder="6-digit pincode"
                  required
                  value={pincode}
                />
              </Field>
              <Field htmlFor="email" label="Email (optional)">
                <input className={inputClass} id="email" onChange={(e) => setEmail(e.target.value)} type="email" value={email} />
              </Field>
            </div>

            <div className="space-y-4 rounded-lg border border-sf-line bg-sf-surface p-4">
              <h2 className="font-heading text-sm font-semibold text-sf-ink">Delivery preferences (optional)</h2>
              <Field hint="A preference, not a guaranteed slot — the seller will confirm." htmlFor="deliveryDate" label="Preferred delivery date">
                <input className={inputClass} id="deliveryDate" min={minDeliveryDate} onChange={(e) => setDeliveryDate(e.target.value)} type="date" value={deliveryDate} />
              </Field>
              <Field htmlFor="deliveryInstructions" label="Delivery instructions">
                <textarea
                  className={inputClass}
                  id="deliveryInstructions"
                  maxLength={500}
                  onChange={(e) => setDeliveryInstructions(e.target.value)}
                  placeholder="E.g. leave at the gate, call before arriving, landmark near your address"
                  rows={2}
                  value={deliveryInstructions}
                />
              </Field>
            </div>

            {codOnly ? (
              <div className="space-y-2 rounded-lg border border-sf-line bg-sf-surface p-4">
                <span className="text-xs font-medium text-sf-ink-soft">Payment method</span>
                {noPaymentWay ? (
                  <p className="text-sm text-sf-ink" role="alert">
                    {codEnabled && codMaxOrderValue != null
                      ? `This order is above the Pay on Delivery limit of ${formatPrice(codMaxOrderValue, currency)}, and this store cannot take online payments yet. Please remove some items or contact the store.`
                      : "This store cannot take orders right now. Please contact the store."}
                  </p>
                ) : (
                  <div
                    aria-label="Payment method: Pay on Delivery"
                    className="flex min-h-11 items-center rounded-md border px-3 py-2.5 text-sm font-medium"
                    role="group"
                    style={{ borderColor: accent, color: "var(--sf-accent-ink)", backgroundColor: `color-mix(in srgb, ${accent} 8%, transparent)` }}
                  >
                    Cash on Delivery (COD)
                  </div>
                )}
                <p className="text-xs text-sf-ink-soft">Online payment is not available for this store yet.</p>
              </div>
            ) : codEnabled ? (
              <div className="space-y-2 rounded-lg border border-sf-line bg-sf-surface p-4">
                <span className="text-xs font-medium text-sf-ink-soft">Payment method</span>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    className="cursor-pointer rounded-md border px-3 py-2.5 text-left text-sm font-medium transition-colors"
                    onClick={() => setPaymentMethod("online")}
                    style={
                      paymentMethod === "online"
                        ? { borderColor: accent, color: "var(--sf-accent-ink)", backgroundColor: `color-mix(in srgb, ${accent} 8%, transparent)` }
                        : { borderColor: "var(--sf-line)", color: "var(--sf-ink)" }
                    }
                    type="button"
                  >
                    Pay online
                  </button>
                  <button
                    className="cursor-pointer rounded-md border px-3 py-2.5 text-left text-sm font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-50"
                    disabled={!codAvailable}
                    onClick={() => setPaymentMethod("cod")}
                    style={
                      paymentMethod === "cod" && codAvailable
                        ? { borderColor: accent, color: "var(--sf-accent-ink)", backgroundColor: `color-mix(in srgb, ${accent} 8%, transparent)` }
                        : { borderColor: "var(--sf-line)", color: "var(--sf-ink)" }
                    }
                    type="button"
                  >
                    Cash on Delivery (COD)
                  </button>
                </div>
                {codOverCap ? (
                  <p className="text-xs text-sf-ink-soft">
                    Cash on Delivery is available for orders up to {formatPrice(codMaxOrderValue!, currency)}.
                  </p>
                ) : null}
              </div>
            ) : null}

            {/* Summary + submit repeat here below lg (no sticky sidebar on a narrow screen). */}
            <div className="lg:hidden">{summary}</div>

            <button
              className="w-full cursor-pointer rounded-md py-3 text-sm font-semibold text-sf-on-accent transition-[filter] hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50"
              disabled={!canSubmit || stage.kind === "processing"}
              style={{ backgroundColor: accent }}
              type="submit"
            >
              {stage.kind === "processing" ? "Please wait…" : method === "cod" ? "Place order" : "Continue to payment"}
            </button>
          </form>
        </div>

        <aside className="hidden lg:sticky lg:top-24 lg:order-2 lg:block lg:self-start">{summary}</aside>
      </div>
    </main>
  );
}
