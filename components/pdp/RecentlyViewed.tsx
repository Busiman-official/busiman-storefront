"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { formatPrice } from "@/lib/format";

interface Seen {
  slug: string;
  name: string;
  image: string | null;
  price: number | null;
  mrp?: number | null;
  discountPercent?: number | null;
}

const MAX_KEPT = 12;
const MAX_SHOWN = 8;
const storeKey = (companyCode: string) => `sf_recent_${companyCode}`;

function readSeen(companyCode: string): Seen[] {
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(storeKey(companyCode)) ?? "[]");
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((p): p is Seen => typeof p?.slug === "string" && typeof p?.name === "string");
  } catch {
    return [];
  }
}

function Tile({ item, companyCode, currency }: { item: Seen; companyCode: string; currency: string }) {
  // A saved photo link can run out after a day; the tile then shows the letter instead of a broken image.
  const [broken, setBroken] = useState(false);
  return (
    <Link className="group block w-40 flex-none sm:w-48" href={`/s/${companyCode}/products/${item.slug}`}>
      <div className="relative aspect-square overflow-hidden bg-sf-bg">
        {item.image && !broken ? (
          <Image alt={item.name} className="object-cover transition-transform duration-500 group-hover:scale-[1.04]" fill onError={() => setBroken(true)} sizes="192px" src={item.image} />
        ) : (
          <span aria-hidden="true" className="flex h-full w-full items-center justify-center font-heading text-4xl font-medium text-sf-ink-soft">
            {Array.from(item.name.trim())[0]?.toLocaleUpperCase() ?? "•"}
          </span>
        )}
      </div>
      <p className="mt-3 line-clamp-2 text-sm font-medium leading-snug text-sf-ink">{item.name}</p>
      {item.price != null ? (
        <p className="sf-price mt-1 text-sm text-sf-ink">
          <span className="font-semibold">{formatPrice(item.price, currency)}</span>
          {item.discountPercent != null && item.mrp != null ? <span className="ml-2 text-xs text-sf-ink-soft line-through">{formatPrice(item.mrp, currency)}</span> : null}
        </p>
      ) : null}
    </Link>
  );
}

/** "Recently viewed": the other products this shopper opened in this browser lately. It remembers the
 * product being viewed now and shows the earlier ones; nothing is sent anywhere. Shows nothing on a
 * first visit. */
export function RecentlyViewed({ companyCode, currency, current }: { companyCode: string; currency: string; current: Seen }) {
  const [others, setOthers] = useState<Seen[]>([]);

  useEffect(() => {
    const before = readSeen(companyCode).filter((p) => p.slug !== current.slug);
    setOthers(before.slice(0, MAX_SHOWN));
    try {
      localStorage.setItem(storeKey(companyCode), JSON.stringify([current, ...before].slice(0, MAX_KEPT)));
    } catch {
      /* private mode: nothing is remembered, the row just stays empty */
    }
    // current's fields are plain values from the same product; re-running on a new product is the point
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [companyCode, current.slug]);

  if (others.length === 0) return null;
  return (
    <section aria-labelledby="recent-heading" className="mt-16">
      <h2 className="font-heading text-xl font-semibold text-sf-ink sm:text-2xl" id="recent-heading">
        Recently viewed
      </h2>
      <div className="sf-no-scrollbar -mx-4 mt-5 flex gap-4 overflow-x-auto px-4 pb-2 sm:mx-0 sm:px-0">
        {others.map((item) => (
          <Tile companyCode={companyCode} currency={currency} item={item} key={item.slug} />
        ))}
      </div>
    </section>
  );
}
