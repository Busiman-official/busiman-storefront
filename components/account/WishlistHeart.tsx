"use client";

import { useAccount } from "./AccountProvider";

/** The heart on a product card or product page. Signed-out shoppers are asked to sign in first. */
export function WishlistHeart({ slug, name, className = "" }: { slug: string; name: string; className?: string }) {
  const { wishlist, toggleWish } = useAccount();
  const on = wishlist.has(slug);
  return (
    <button
      aria-label={on ? `Remove ${name} from favourites` : `Save ${name} to favourites`}
      aria-pressed={on}
      className={`flex h-9 w-9 cursor-pointer items-center justify-center rounded-full bg-white/95 text-sf-ink shadow-sm transition-transform hover:scale-105 ${className}`}
      onClick={(e) => {
        // The card around this button is a link: tapping the heart must not open the product.
        e.preventDefault();
        e.stopPropagation();
        void toggleWish(slug);
      }}
      type="button"
    >
      <svg aria-hidden="true" fill={on ? "currentColor" : "none"} height="18" stroke="currentColor" strokeWidth="1.7" viewBox="0 0 24 24" width="18">
        <path d="M12 20.5s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 7.6a4.3 4.3 0 0 1 7.5 2.7c0 5.6-7.5 10.2-7.5 10.2Z" strokeLinejoin="round" />
      </svg>
    </button>
  );
}
