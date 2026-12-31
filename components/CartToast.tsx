"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect } from "react";
import { useCart } from "./CartProvider";

const SHOW_MS = 4500;

/** The bar that slides up from the bottom when something is added to the cart: what was added, and
 * a button straight to the cart. It leaves by itself after a few seconds, and adding another product
 * shows it again. Buying now skips the cart, so it never shows for that. */
export function CartToast({ companyCode }: { companyCode: string }) {
  const { lastAdded, dismissAdded } = useCart();
  const id = lastAdded?.id;

  useEffect(() => {
    if (id === undefined) return;
    const timer = setTimeout(dismissAdded, SHOW_MS);
    return () => clearTimeout(timer);
  }, [id, dismissAdded]);

  if (!lastAdded) return null;

  return (
    // key restarts the slide-up each time another product is added.
    <div
      aria-live="polite"
      className="sf-toast-in pointer-events-none fixed inset-x-0 bottom-0 z-[60] flex justify-center px-3 pb-3 sm:pb-5"
      key={lastAdded.id}
      role="status"
    >
      <div className="pointer-events-auto flex w-full max-w-md items-center gap-3 border border-sf-accent-deep bg-sf-accent-deep p-2.5 pr-2 text-white shadow-2xl">
        <div className="relative h-11 w-11 shrink-0 overflow-hidden bg-white/10">
          {lastAdded.image ? (
            <Image alt="" className="object-cover" fill sizes="44px" src={lastAdded.image} />
          ) : (
            <span aria-hidden="true" className="flex h-full w-full items-center justify-center text-sf-accent-light">
              <svg fill="none" height="20" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.7" viewBox="0 0 24 24" width="20">
                <path d="M5.5 8h13l-1 11.5h-11L5.5 8Z" />
                <path d="M9 8V6.5a3 3 0 0 1 6 0V8" />
              </svg>
            </span>
          )}
        </div>
        <div className="min-w-0 flex-1">
          <p className="flex items-center gap-1.5 text-sm font-semibold">
            <svg aria-hidden="true" className="shrink-0 text-emerald-400" fill="none" height="15" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24" width="15">
              <path d="M20 6 9 17l-5-5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            Added to your cart
          </p>
          <p className="truncate text-xs text-white/70">{lastAdded.name}</p>
        </div>
        <Link
          className="shrink-0 cursor-pointer bg-white px-4 py-2.5 text-xs font-semibold uppercase tracking-wide text-sf-ink transition-opacity hover:opacity-90"
          href={`/s/${companyCode}/cart`}
          onClick={dismissAdded}
        >
          Go to cart
        </Link>
        <button aria-label="Close" className="shrink-0 cursor-pointer p-1.5 text-white/60 transition-colors hover:text-white" onClick={dismissAdded} type="button">
          <svg aria-hidden="true" fill="none" height="16" stroke="currentColor" strokeLinecap="round" strokeWidth="1.8" viewBox="0 0 24 24" width="16">
            <path d="M6 6l12 12M18 6 6 18" />
          </svg>
        </button>
      </div>
    </div>
  );
}
