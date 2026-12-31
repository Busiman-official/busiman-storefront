"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";

/** The key a category's picture is saved under: its name, spaces tidied, in lower case. Same rule as the server. */
function pictureKey(name: string): string {
  return name.replace(/\s+/g, " ").trim().toLocaleLowerCase("en-US");
}

function initialOf(name: string): string {
  return Array.from(name.trim())[0]?.toLocaleUpperCase() ?? "•";
}

// Without a photo a circle gets a soft tint and the category's first letter. The tint is one of three
// that come from the store's one brand colour (two strengths, plus a neutral grey), picked from the name, so the row has some variety but
// never looks random, and a category keeps the same look every time the page loads.
const TINTS = [
  { background: "linear-gradient(150deg, color-mix(in srgb, var(--sf-accent) 24%, white), color-mix(in srgb, var(--sf-accent) 8%, white))", color: "var(--sf-accent-ink)" },
  { background: "linear-gradient(150deg, color-mix(in srgb, var(--sf-accent) 13%, white), color-mix(in srgb, var(--sf-accent) 4%, white))", color: "var(--sf-accent-ink)" },
  { background: "linear-gradient(150deg, color-mix(in srgb, var(--sf-ink) 14%, white), color-mix(in srgb, var(--sf-ink) 4%, white))", color: "var(--sf-ink)" },
];

function tintFor(name: string) {
  let sum = 0;
  for (const ch of name) sum = (sum + (ch.codePointAt(0) ?? 0)) % 9973;
  return TINTS[sum % TINTS.length];
}

/** Round category shortcuts above the product grid. Each circle opens the search page for that
 * category. A category with a picture shows it; one without gets a tinted circle with its first
 * letter, so the row looks finished either way. The row scrolls sideways when it does not fit and
 * sits in the middle when it does. */
export function CategoryRail({
  companyCode,
  categories,
  images = {},
}: {
  companyCode: string;
  categories: string[];
  images?: Record<string, string>;
  /** Kept so callers need no change; the colour comes from the page theme. */
  accent?: string;
}) {
  // A picture that fails to load falls back to the letter circle instead of a broken image.
  const [broken, setBroken] = useState<Set<string>>(() => new Set());
  if (categories.length === 0) return null;

  return (
    <div className="sf-no-scrollbar -mx-4 overflow-x-auto px-4 pb-2">
      <ul className="flex w-max min-w-full snap-x gap-4 sm:gap-7 lg:justify-center">
        {categories.map((category) => {
          const key = pictureKey(category);
          const photo = broken.has(key) ? undefined : images[key];
          const tint = tintFor(category);
          return (
            <li className="snap-start" key={category}>
              <Link
                className="group flex w-20 cursor-pointer flex-col items-center gap-2.5 sm:w-28"
                href={`/s/${companyCode}/search?category=${encodeURIComponent(category)}`}
              >
                <span className="block rounded-full p-[3px] ring-1 ring-sf-line transition-shadow duration-200 group-hover:ring-2 group-hover:ring-sf-accent">
                  <span
                    className="relative flex h-[4.5rem] w-[4.5rem] items-center justify-center overflow-hidden rounded-full sm:h-[6.25rem] sm:w-[6.25rem]"
                    style={photo ? undefined : { background: tint.background }}
                  >
                    {photo ? (
                      <Image
                        alt=""
                        className="object-cover transition-transform duration-300 group-hover:scale-105"
                        fill
                        onError={() => setBroken((prev) => new Set(prev).add(key))}
                        sizes="(min-width: 640px) 100px, 72px"
                        src={photo}
                      />
                    ) : (
                      <span aria-hidden="true" className="font-heading text-3xl font-medium sm:text-4xl" style={{ color: tint.color }}>
                        {initialOf(category)}
                      </span>
                    )}
                  </span>
                </span>
                <span className="line-clamp-2 w-full text-balance break-words text-center text-xs font-medium leading-snug text-sf-ink decoration-sf-accent decoration-1 underline-offset-4 group-hover:underline sm:text-sm">
                  {category}
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
