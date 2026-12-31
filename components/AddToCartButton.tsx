"use client";

import { useState } from "react";
import Link from "next/link";
import { useCart } from "./CartProvider";
import type { StorefrontProduct } from "@/lib/api";

// Outlined in the store's brand colour (it comes from the page's `.sf-theme` wrapper) and filled on hover.
const BUTTON =
  "flex w-full items-center justify-center gap-2 border border-sf-accent bg-white py-2.5 text-xs font-semibold uppercase tracking-wider text-sf-accent-ink transition-colors hover:bg-sf-accent hover:text-sf-on-accent";

export function AddToCartButton({ product, companyCode }: { product: StorefrontProduct; /** Kept so callers need no change; the colour now comes from the page theme. */ accent?: string; companyCode: string }) {
  const { addItem } = useCart();
  const [added, setAdded] = useState(false);

  if (!product.inStock) {
    return (
      <button className="w-full cursor-not-allowed border border-sf-line bg-sf-bg py-2.5 text-xs font-semibold uppercase tracking-wider text-sf-ink-soft" disabled type="button">
        {product.notAvailableOnline ? "Not available online" : "Out of stock"}
      </button>
    );
  }

  // A "from ₹X" card has 2+ variants at different prices — product.price here is just the
  // cheapest one. Adding straight from the grid would add that cheapest price with no variantId
  // at all, so the cart/checkout would have no record of which variant was actually meant (see
  // reports/Busiman ecommerce department audit.md's BUGS list). Send the shopper to the PDP's own
  // variant picker instead, same as every real multi-variant storefront does for a catalog card.
  if (product.isFromPrice) {
    return (
      <Link className={`${BUTTON} cursor-pointer`} href={`/s/${companyCode}/products/${product.slug}`}>
        Select options
      </Link>
    );
  }

  return (
    <button
      className={`${BUTTON} cursor-pointer`}
      onClick={() => {
        addItem({ slug: product.slug, name: product.name, price: product.price, image: product.image });
        setAdded(true);
        setTimeout(() => setAdded(false), 1200);
      }}
      type="button"
    >
      {added ? (
        <svg aria-hidden="true" fill="none" height="14" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24" width="14">
          <path d="M20 6 9 17l-5-5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      ) : (
        <svg aria-hidden="true" fill="none" height="15" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.7" viewBox="0 0 24 24" width="15">
          <path d="M5.5 8h13l-1 11.5h-11L5.5 8Z" />
          <path d="M9 8V6.5a3 3 0 0 1 6 0V8" />
        </svg>
      )}
      {added ? "Added" : "Add to cart"}
    </button>
  );
}
