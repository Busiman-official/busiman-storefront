"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { useCart } from "@/components/CartProvider";
import { BagIcon, CheckIcon } from "@/components/header/icons";
import { formatPrice } from "@/lib/format";

/** On a phone this bar stays at the bottom of the screen for the whole product page, so a shopper can
 * add to the cart or buy right away from wherever they have scrolled to. It never shows on a wide
 * screen, where the buy box sticks beside the photos instead. */
export function StickyBuyBar({
  companyCode,
  slug,
  name,
  price,
  mrp,
  discountPercent,
  image,
  variantId,
  variantName,
  currency,
}: {
  companyCode: string;
  slug: string;
  name: string;
  price: number;
  mrp?: number | null;
  discountPercent?: number | null;
  image: string | null;
  variantId?: string;
  variantName?: string;
  currency: string;
}) {
  const { addItem, buyNow } = useCart();
  const router = useRouter();
  const [added, setAdded] = useState(false);
  const [buying, setBuying] = useState(false);
  const item = { slug, name, price, image, variantId, variantName };

  return (
    <div
      className="fixed inset-x-0 bottom-0 z-40 border-t border-sf-line bg-white px-3 pt-2.5 shadow-[0_-6px_18px_rgba(0,0,0,0.07)] pb-[max(0.625rem,env(safe-area-inset-bottom))] lg:hidden"
      data-sticky-buy-bar
    >
      <div className="mx-auto flex max-w-md items-center gap-2">
        <div className="min-w-0 flex-none pr-1">
          <p className="sf-price text-base font-semibold leading-tight text-sf-ink">{formatPrice(price, currency)}</p>
          {discountPercent != null && mrp != null ? (
            <p className="text-[11px] font-semibold leading-tight text-green-700">{discountPercent}% off</p>
          ) : null}
        </div>
        <button
          className="flex h-12 min-w-0 flex-1 cursor-pointer items-center justify-center gap-1.5 border border-sf-accent bg-white px-2 text-xs font-semibold uppercase tracking-wider text-sf-accent-ink transition-colors active:bg-sf-accent active:text-sf-on-accent"
          onClick={() => {
            addItem(item);
            setAdded(true);
            setTimeout(() => setAdded(false), 1200);
          }}
          type="button"
        >
          {added ? <CheckIcon size={16} /> : <BagIcon size={16} />}
          <span className="truncate">{added ? "Added" : "Add to cart"}</span>
        </button>
        <button
          className="h-12 min-w-0 flex-1 cursor-pointer bg-sf-accent px-2 text-xs font-semibold uppercase tracking-wider text-sf-on-accent transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
          disabled={buying}
          onClick={() => {
            buyNow(item, 1);
            setBuying(true);
            router.push(`/s/${companyCode}/checkout`);
          }}
          type="button"
        >
          <span className="truncate">{buying ? "Please wait…" : "Buy now"}</span>
        </button>
      </div>
    </div>
  );
}
