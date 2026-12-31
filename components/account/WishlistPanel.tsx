"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { SearchCard } from "@/components/templates/cards";
import { HeartIcon } from "@/components/header/icons";
import type { StorefrontProduct } from "@/lib/api";
import { accountApi } from "@/lib/account";
import { useAccount } from "./AccountProvider";
import { cardClass, secondaryButton } from "./ui";

export function WishlistPanel({ accent, currency }: { accent: string; currency: string }) {
  const { companyCode, wishlist } = useAccount();
  const [items, setItems] = useState<StorefrontProduct[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let live = true;
    accountApi<StorefrontProduct[]>(companyCode, "wishlist")
      .then((list) => live && setItems(list))
      .catch((e) => live && setError(e instanceof Error ? e.message : "We could not load your favourites."));
    return () => {
      live = false;
    };
    // Loaded once per visit; hearts toggled afterwards just hide or show cards from this list below.
  }, [companyCode]);

  if (error) {
    return (
      <div className={`${cardClass} text-center`}>
        <p className="text-sm text-red-700" role="alert">
          {error}
        </p>
        <button className={`${secondaryButton} mt-4`} onClick={() => window.location.reload()} type="button">
          Try again
        </button>
      </div>
    );
  }

  if (items === null) {
    return (
      <div aria-busy="true" className="grid grid-cols-2 gap-6 sm:grid-cols-3">
        {[0, 1, 2].map((i) => (
          <div className="aspect-square animate-pulse bg-sf-bg" key={i} />
        ))}
      </div>
    );
  }

  // A heart removed on this page leaves the grid at once, without asking the store again.
  const shown = items.filter((p) => wishlist.has(p.slug));

  if (shown.length === 0) {
    return (
      <div className={`${cardClass} py-14 text-center`}>
        <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-sf-bg text-sf-ink">
          <HeartIcon size={26} />
        </span>
        <p className="mt-4 text-base font-semibold text-sf-ink">Your favourites list is empty</p>
        <p className="mx-auto mt-1 max-w-sm text-sm text-sf-ink-soft">Tap the heart on any product to keep it here for later.</p>
        <Link className={`${secondaryButton} mt-6 inline-block`} href={`/s/${companyCode}`}>
          Continue shopping
        </Link>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-2 gap-x-4 gap-y-10 sm:grid-cols-3 sm:gap-x-6">
      {shown.map((item) => (
        <SearchCard accent={accent} companyCode={companyCode} currency={currency} homeHref={`/s/${companyCode}`} item={item} key={item.slug} />
      ))}
    </div>
  );
}
