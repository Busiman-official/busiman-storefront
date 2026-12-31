"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { BagIcon, CheckIcon } from "@/components/header/icons";
import { useCart } from "./CartProvider";

export function PdpAddToCart({
  slug,
  name,
  price,
  image,
  accent,
  inStock,
  notAvailableOnline = false,
  maxQuantity = null,
  companyCode,
  variantId,
  variantName,
}: {
  slug: string;
  name: string;
  price: number | null;
  image: string | null;
  accent: string;
  inStock: boolean;
  /** Product can never be bought online — the buttons say "Not available online", not "Out of stock". */
  notAvailableOnline?: boolean;
  /** Most units allowed at once (null = no limit). Comes from the server for stock-tracked products. */
  maxQuantity?: number | null;
  /** For the "Buy Now" button's jump straight to checkout. */
  companyCode: string;
  /** The shopper's selected variant, when the product has more than one. */
  variantId?: string;
  variantName?: string;
}) {
  const { addItem, buyNow } = useCart();
  const router = useRouter();
  const [wanted, setWanted] = useState(1);
  const [added, setAdded] = useState(false);
  const [buying, setBuying] = useState(false);

  if (price == null) return null;

  // Never let the shopper ask for more than the store can supply; if they switch to an option with
  // fewer units, the shown quantity follows it down.
  const cap = maxQuantity != null && maxQuantity > 0 ? maxQuantity : null;
  const quantity = cap != null ? Math.min(wanted, cap) : wanted;
  const setQuantity = (update: (q: number) => number) => setWanted(update(quantity));
  const atMax = cap != null && quantity >= cap;
  const unavailableLabel = notAvailableOnline ? "Not available online" : "Out of stock";
  const step = "flex h-12 w-11 cursor-pointer items-center justify-center text-lg text-sf-ink transition-colors hover:bg-sf-bg disabled:cursor-not-allowed disabled:opacity-35 disabled:hover:bg-transparent";

  return (
    <div className="space-y-3">
      <div className="flex items-stretch gap-3">
        <div className="flex flex-none items-center border border-sf-line">
          <button aria-label="Decrease quantity" className={step} disabled={quantity <= 1} onClick={() => setQuantity((q) => Math.max(1, q - 1))} type="button">
            −
          </button>
          <span aria-live="polite" className="sf-price w-8 text-center text-sm font-semibold text-sf-ink">
            {quantity}
          </span>
          <button aria-label="Increase quantity" className={step} disabled={atMax} onClick={() => setQuantity((q) => q + 1)} type="button">
            +
          </button>
        </div>
        <button
          className="flex h-12 min-w-0 flex-1 cursor-pointer items-center justify-center gap-2 border border-sf-accent bg-white px-2 text-xs font-semibold uppercase tracking-wider text-sf-accent-ink transition-colors hover:bg-sf-accent hover:text-sf-on-accent disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:bg-white disabled:hover:text-sf-accent-ink"
          disabled={!inStock}
          onClick={() => {
            addItem({ slug, name, price, image, variantId, variantName }, quantity);
            setAdded(true);
            setTimeout(() => setAdded(false), 1200);
          }}
          type="button"
        >
          {added ? <CheckIcon size={18} /> : <BagIcon size={18} />}
          <span className="truncate">{!inStock ? unavailableLabel : added ? "Added" : "Add to cart"}</span>
        </button>
      </div>
      <button
        className="h-12 w-full cursor-pointer text-xs font-semibold uppercase tracking-wider text-sf-on-accent transition-[filter] duration-200 hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50"
        disabled={!inStock || buying}
        onClick={() => {
          buyNow({ slug, name, price, image, variantId, variantName }, quantity);
          setBuying(true);
          router.push(`/s/${companyCode}/checkout`);
        }}
        style={{ backgroundColor: accent }}
        type="button"
      >
        {!inStock ? unavailableLabel : buying ? "Taking you to checkout…" : "Buy now"}
      </button>
      {inStock && atMax ? <p className="text-center text-xs text-sf-ink-soft">That is the most you can order right now.</p> : null}
    </div>
  );
}
