"use client";

/**
 * "Check availability by location": the thin strip under the header. The shopper types a pincode once;
 * the store checks delivery to it and the strip then reads "Delivering to 201001". The pincode is
 * remembered in this browser (and checkout starts with it filled in), so it is asked only once.
 */
import { useEffect, useState, type FormEvent } from "react";
import { ChevronDownIcon, PinIcon } from "./icons";

export const pincodeKey = (companyCode: string) => `sf_pincode_${companyCode}`;

type Result = { status: "idle" | "loading" | "error" } | { status: "ok"; fee: number } | { status: "unsure" };

export function LocationBar({ companyCode, currency }: { companyCode: string; currency: string }) {
  const [saved, setSaved] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const [pin, setPin] = useState("");
  const [result, setResult] = useState<Result>({ status: "idle" });

  useEffect(() => {
    try {
      const stored = localStorage.getItem(pincodeKey(companyCode));
      if (stored && /^\d{6}$/.test(stored)) setSaved(stored);
    } catch {
      /* private mode: the strip just starts empty each visit */
    }
  }, [companyCode]);

  async function check(e: FormEvent) {
    e.preventDefault();
    if (!/^\d{6}$/.test(pin)) return;
    setResult({ status: "loading" });
    try {
      const res = await fetch(`/api/storefront/${encodeURIComponent(companyCode)}/delivery-estimate?pincode=${pin}&subtotal=1`, { cache: "no-store" });
      if (res.status >= 500) throw new Error("down");
      const json = await res.json().catch(() => null);
      if (!res.ok || typeof json?.data?.shippingFee !== "number") {
        setResult({ status: "unsure" });
        return;
      }
      try {
        localStorage.setItem(pincodeKey(companyCode), pin);
      } catch {
        /* ignore */
      }
      setSaved(pin);
      setResult({ status: "ok", fee: json.data.shippingFee });
    } catch {
      setResult({ status: "error" });
    }
  }

  const money = (n: number) => new Intl.NumberFormat("en-IN", { style: "currency", currency, maximumFractionDigits: 0 }).format(n);

  return (
    <div className="relative border-b border-sf-line bg-sf-bg">
      <button
        aria-expanded={open}
        className="mx-auto flex w-full max-w-6xl cursor-pointer items-center justify-center gap-2 px-4 py-2.5 text-sm text-sf-ink"
        onClick={() => setOpen((v) => !v)}
        type="button"
      >
        <PinIcon size={18} />
        <span>{saved ? `Delivering to ${saved}` : "Check availability by location"}</span>
        <span className="text-sf-ink-soft">
          <ChevronDownIcon size={16} />
        </span>
      </button>

      {open ? (
        <>
          <button aria-label="Close" className="fixed inset-0 z-30 cursor-default" onClick={() => setOpen(false)} tabIndex={-1} type="button" />
          <div className="absolute left-1/2 top-full z-40 w-[min(92vw,22rem)] -translate-x-1/2 border border-sf-line bg-white p-4 shadow-xl">
            <p className="text-sm font-semibold text-sf-ink">Where should we deliver?</p>
            <form className="mt-3 flex gap-2" onSubmit={check}>
              <input
                aria-label="Delivery pincode"
                autoFocus
                className="min-w-0 flex-1 border border-sf-ink-soft/60 px-3 py-2.5 text-sm text-sf-ink outline-none focus:border-sf-ink"
                inputMode="numeric"
                maxLength={6}
                onChange={(e) => {
                  setPin(e.target.value.replace(/\D/g, "").slice(0, 6));
                  setResult({ status: "idle" });
                }}
                placeholder="6 digit pincode"
                value={pin}
              />
              <button
                className="cursor-pointer bg-sf-accent px-4 text-xs font-semibold uppercase tracking-wide text-sf-on-accent disabled:cursor-not-allowed disabled:opacity-50"
                disabled={pin.length !== 6 || result.status === "loading"}
                type="submit"
              >
                {result.status === "loading" ? "Checking" : "Check"}
              </button>
            </form>
            <div aria-live="polite" className="mt-2 min-h-5 text-xs">
              {result.status === "ok" ? (
                <p className="text-green-800">
                  We deliver to {pin}. {result.fee > 0 ? `Delivery charge ${money(result.fee)}.` : "Delivery is free."}
                </p>
              ) : null}
              {result.status === "unsure" ? <p className="text-sf-ink-soft">We could not confirm delivery to {pin}. Please contact the store before ordering.</p> : null}
              {result.status === "error" ? <p className="text-red-700">We could not check right now. Please try again.</p> : null}
            </div>
          </div>
        </>
      ) : null}
    </div>
  );
}
