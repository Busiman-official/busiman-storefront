"use client";

/**
 * "Delivery to your pincode" on the product page: the same pincode -> delivery charge lookup that
 * checkout does, shown before the shopper has added anything. It starts with the pincode the shopper
 * already gave the strip under the header (remembered in this browser), checks it by itself, and
 * remembers a new one for the next page. `subtotal` is this product's own price (one unit): a preview,
 * not a quote. The real charge at checkout counts the whole cart.
 */
import { useEffect, useRef, useState, type FormEvent } from "react";
import { pincodeKey } from "@/components/header/LocationBar";
import { TruckIcon } from "@/components/header/icons";

type State = { status: "idle" | "loading" | "error" } | { status: "done"; fee: number; pin: string };

export function DeliveryCheck({
  companyCode,
  subtotal,
  currency,
  slug,
  variantId,
}: {
  companyCode: string;
  subtotal: number;
  currency: string;
  /** This product and the option picked: with them the estimate uses its weight and size (one unit). */
  slug?: string;
  variantId?: string;
}) {
  const [pincode, setPincode] = useState("");
  const [state, setState] = useState<State>({ status: "idle" });
  // The pincode that was last checked, so a new price (another option picked) re-checks the same one.
  const checked = useRef<string | null>(null);

  async function run(pin: string) {
    setState({ status: "loading" });
    try {
      const items = slug ? `&items=${encodeURIComponent(`${slug}:${variantId ?? ""}:1`)}` : "";
      const res = await fetch(`/api/storefront/${encodeURIComponent(companyCode)}/delivery-estimate?pincode=${pin}&subtotal=${subtotal}${items}`);
      const json = await res.json();
      if (!res.ok || typeof json?.data?.shippingFee !== "number") throw new Error("failed");
      checked.current = pin;
      try {
        localStorage.setItem(pincodeKey(companyCode), pin);
      } catch {
        /* private mode: just not remembered */
      }
      setState({ status: "done", fee: json.data.shippingFee, pin });
    } catch {
      setState({ status: "error" });
    }
  }

  // On arrival: use the remembered pincode. After that: only re-check when the price changes.
  useEffect(() => {
    if (checked.current === null) {
      try {
        const saved = localStorage.getItem(pincodeKey(companyCode));
        if (saved && /^\d{6}$/.test(saved)) {
          setPincode(saved);
          void run(saved);
        }
      } catch {
        /* private mode */
      }
      return;
    }
    void run(checked.current);
    // run() only reads companyCode and subtotal, which are the dependencies
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [companyCode, subtotal, slug, variantId]);

  function submit(e: FormEvent) {
    e.preventDefault();
    if (pincode.length === 6) void run(pincode);
  }

  const money = (n: number) => new Intl.NumberFormat("en-IN", { style: "currency", currency, maximumFractionDigits: 0 }).format(n);

  return (
    <div className="space-y-2.5">
      <p className="flex items-center gap-2 text-sm font-semibold text-sf-ink">
        <span className="text-sf-accent-ink">
          <TruckIcon size={20} />
        </span>
        Delivery
      </p>
      <form className="flex" onSubmit={submit}>
        <input
          aria-label="Delivery pincode"
          className="min-w-0 flex-1 border border-sf-ink-soft/60 bg-white px-3.5 py-3 text-sm text-sf-ink outline-none focus:border-sf-ink"
          inputMode="numeric"
          maxLength={6}
          onChange={(e) => {
            setPincode(e.target.value.replace(/\D/g, "").slice(0, 6));
            setState({ status: "idle" });
          }}
          placeholder="Enter your 6 digit pincode"
          value={pincode}
        />
        <button
          className="flex-none cursor-pointer border border-sf-accent bg-sf-accent px-5 text-xs font-semibold uppercase tracking-wider text-sf-on-accent transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
          disabled={pincode.length !== 6 || state.status === "loading"}
          type="submit"
        >
          {state.status === "loading" ? "Checking" : "Check"}
        </button>
      </form>
      <div aria-live="polite" className="min-h-5 text-sm">
        {state.status === "done" ? (
          state.fee > 0 ? (
            <p className="text-sf-ink-soft">
              Approx delivery to {state.pin}: <span className="font-semibold text-sf-ink">{money(state.fee)}</span>
            </p>
          ) : (
            <p className="font-medium text-green-700">Free delivery to {state.pin}</p>
          )
        ) : null}
        {state.status === "error" ? <p className="text-red-700">We could not check that pincode. Please try again.</p> : null}
      </div>
    </div>
  );
}
