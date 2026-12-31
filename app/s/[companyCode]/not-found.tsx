"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { SearchIcon } from "@/components/header/icons";

/**
 * Shown for any missing page under /s/[companyCode]: a wrong order link, a removed product, a mistyped
 * address. The root not-found page only talks about a missing store, which is the wrong thing to tell
 * someone whose store is fine. Next gives a not-found page no params, so the store comes from the URL.
 */
export default function StorefrontNotFound() {
  const pathname = usePathname() ?? "";
  const code = pathname.split("/")[2] ?? "";
  const home = code ? `/s/${code}` : "/";

  return (
    <div className="mx-auto flex w-full max-w-md flex-1 flex-col items-center justify-center gap-4 px-4 py-20 text-center">
      <span className="text-sf-ink-soft">
        <SearchIcon size={36} />
      </span>
      <h1 className="font-heading text-xl font-semibold text-sf-ink">We couldn&apos;t find that page</h1>
      <p className="text-sm text-sf-ink-soft">The link may be old or mistyped, or the order or product may have been removed.</p>
      <div className="flex flex-wrap justify-center gap-3 pt-2">
        <Link className="flex h-11 items-center bg-sf-accent px-6 text-xs font-semibold uppercase tracking-wider text-sf-on-accent hover:opacity-90" href={home}>
          Go to the store
        </Link>
        {code ? (
          <Link className="flex h-11 items-center border border-sf-accent px-6 text-xs font-semibold uppercase tracking-wider text-sf-accent-ink transition-colors hover:bg-sf-accent hover:text-sf-on-accent" href={`${home}/account/orders`}>
            Track an order
          </Link>
        ) : null}
      </div>
    </div>
  );
}
