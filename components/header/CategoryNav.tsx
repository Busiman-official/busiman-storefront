"use client";

/**
 * The category row under the main header bar (wide screens only; phones use the menu drawer).
 * The first few categories show as plain uppercase links, the rest tuck into "More", so a store with
 * thirty categories still has one clean line.
 */
import Link from "next/link";
import { useState } from "react";
import { useStoreCategories } from "@/components/StoreChrome";
import { ChevronDownIcon } from "./icons";

const VISIBLE = 7;

export function CategoryNav({ companyCode }: { companyCode: string }) {
  const categories = useStoreCategories();
  const [more, setMore] = useState(false);
  if (categories.length === 0) return null;

  const href = (c: string) => `/s/${companyCode}/search?category=${encodeURIComponent(c)}`;
  const shown = categories.length > VISIBLE + 1 ? categories.slice(0, VISIBLE) : categories;
  const rest = categories.length > VISIBLE + 1 ? categories.slice(VISIBLE) : [];
  const link = "relative block cursor-pointer whitespace-nowrap py-3 text-[13px] font-medium uppercase tracking-wide text-sf-ink after:absolute after:inset-x-0 after:bottom-0 after:h-0.5 after:origin-left after:scale-x-0 after:bg-sf-accent after:transition-transform hover:after:scale-x-100";

  return (
    <nav aria-label="Categories" className="hidden border-b border-sf-line bg-white lg:block">
      <ul className="mx-auto flex max-w-6xl items-center justify-center gap-8 px-4">
        {shown.map((c) => (
          <li key={c}>
            <Link className={link} href={href(c)}>
              {c}
            </Link>
          </li>
        ))}
        {rest.length > 0 ? (
          <li className="relative">
            <button aria-expanded={more} className={`${link} flex items-center gap-1`} onClick={() => setMore((v) => !v)} type="button">
              More
              <ChevronDownIcon size={14} />
            </button>
            {more ? (
              <>
                <button aria-label="Close menu" className="fixed inset-0 z-30 cursor-default" onClick={() => setMore(false)} tabIndex={-1} type="button" />
                <ul className="absolute right-0 top-full z-40 max-h-96 w-64 overflow-y-auto border border-sf-line bg-white py-2 shadow-xl">
                  {rest.map((c) => (
                    <li key={c}>
                      <Link className="block px-4 py-2 text-sm text-sf-ink hover:bg-sf-bg" href={href(c)} onClick={() => setMore(false)}>
                        {c}
                      </Link>
                    </li>
                  ))}
                </ul>
              </>
            ) : null}
          </li>
        ) : null}
      </ul>
    </nav>
  );
}
