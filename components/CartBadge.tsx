"use client";

import Link from "next/link";
import { useCart } from "./CartProvider";

/** The bag icon in every header. One tap opens the cart page directly. */
export function CartBadge({ companyCode, showLabel = false }: { companyCode: string; currency?: string; showLabel?: boolean }) {
  const { totalCount } = useCart();

  return (
    <Link
      aria-label={`Cart, ${totalCount} item${totalCount === 1 ? "" : "s"}`}
      className="relative flex cursor-pointer flex-col items-center gap-1 p-1.5 text-sf-ink transition-opacity hover:opacity-70"
      href={`/s/${companyCode}/cart`}
    >
      <span className="relative">
        <svg aria-hidden="true" fill="none" height="22" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" viewBox="0 0 24 24" width="22">
          <path d="M5.5 8h13l-1 11.5h-11L5.5 8Z" />
          <path d="M9 8V6.5a3 3 0 0 1 6 0V8" />
        </svg>
        {totalCount > 0 ? (
          <span className="absolute -right-2 -top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-sf-accent px-1 text-[10px] font-semibold text-sf-on-accent">
            {totalCount}
          </span>
        ) : null}
      </span>
      {showLabel ? <span className="hidden text-[11px] font-medium leading-none lg:block">Cart</span> : null}
    </Link>
  );
}
