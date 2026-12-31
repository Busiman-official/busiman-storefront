"use client";

/**
 * The icon strip on the right of the header: Account, Favourites, Cart and Track order. On a phone
 * only the icons show; on a wide screen each has a small label under it, like the big retail sites.
 * Favourites and orders belong to an account, so a signed-out shopper is asked to sign in first and
 * is then taken to the page they wanted.
 */
import Link from "next/link";
import { useState, type ReactNode } from "react";
import { CartBadge } from "@/components/CartBadge";
import { useAccount } from "@/components/account/AccountProvider";
import { BoxIcon, HeartIcon, LogoutIcon, UserIcon } from "./icons";

function ActionShell({ label, children, className = "" }: { label: string; children: ReactNode; className?: string }) {
  return (
    <span className={`flex flex-col items-center gap-1 text-sf-ink ${className}`}>
      {children}
      <span className="hidden text-[11px] font-medium leading-none lg:block">{label}</span>
    </span>
  );
}

export function HeaderActions({ companyCode, currency }: { companyCode: string; currency: string }) {
  const { status, shopper, openLogin, logout } = useAccount();
  const [menu, setMenu] = useState(false);
  const base = `/s/${companyCode}`;
  const signedIn = status === "in" && shopper;
  const who = shopper?.name || shopper?.phone || shopper?.email || "Your account";

  function needsAccount(href: string, reason: string) {
    return (e: React.MouseEvent) => {
      if (signedIn) return;
      e.preventDefault();
      openLogin({ reason, then: href });
    };
  }

  const itemClass = "relative cursor-pointer p-1.5 transition-opacity hover:opacity-70";

  return (
    <div className="flex items-center gap-1 sm:gap-3 lg:gap-5">
      <div className="relative">
        {signedIn ? (
          <button aria-expanded={menu} aria-haspopup="menu" aria-label="Account" className={itemClass} onClick={() => setMenu((v) => !v)} type="button">
            <ActionShell label="Account">
              <UserIcon />
            </ActionShell>
          </button>
        ) : (
          <button aria-label="Sign in" className={itemClass} onClick={() => openLogin({ reason: "Sign in to save favourites, track orders and check out faster." })} type="button">
            <ActionShell label="Account">
              <UserIcon />
            </ActionShell>
          </button>
        )}
        {menu && signedIn ? (
          <>
            <button aria-label="Close account menu" className="fixed inset-0 z-30 cursor-default" onClick={() => setMenu(false)} tabIndex={-1} type="button" />
            <div className="absolute right-0 top-full z-40 mt-2 w-60 border border-sf-line bg-white py-2 shadow-xl" role="menu">
              <p className="truncate border-b border-sf-line px-4 pb-3 pt-1 text-sm font-semibold text-sf-ink">{who}</p>
              {[
                { href: `${base}/account`, label: "My account" },
                { href: `${base}/account/orders`, label: "My orders" },
                { href: `${base}/account/wishlist`, label: "My favourites" },
                { href: `${base}/account/addresses`, label: "Saved addresses" },
              ].map((l) => (
                <Link className="block px-4 py-2.5 text-sm text-sf-ink hover:bg-sf-bg" href={l.href} key={l.href} onClick={() => setMenu(false)} role="menuitem">
                  {l.label}
                </Link>
              ))}
              <button
                className="flex w-full cursor-pointer items-center gap-2 border-t border-sf-line px-4 py-2.5 text-left text-sm text-sf-ink hover:bg-sf-bg"
                onClick={() => {
                  setMenu(false);
                  void logout();
                }}
                role="menuitem"
                type="button"
              >
                <LogoutIcon size={18} />
                Log out
              </button>
            </div>
          </>
        ) : null}
      </div>

      <Link
        aria-label={`Favourites${signedIn && shopper.wishlist.length ? `, ${shopper.wishlist.length}` : ""}`}
        className={itemClass}
        href={`${base}/account/wishlist`}
        onClick={needsAccount(`${base}/account/wishlist`, "Sign in to see your favourites.")}
      >
        <ActionShell label="Wishlist">
          <span className="relative">
            <HeartIcon />
            {signedIn && shopper.wishlist.length > 0 ? (
              <span className="absolute -right-2 -top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-sf-accent px-1 text-[10px] font-semibold text-sf-on-accent">
                {shopper.wishlist.length}
              </span>
            ) : null}
          </span>
        </ActionShell>
      </Link>

      <CartBadge companyCode={companyCode} currency={currency} showLabel />

      <Link
        aria-label="Track order"
        className={`${itemClass} hidden sm:block`}
        href={`${base}/account/orders`}
        onClick={needsAccount(`${base}/account/orders`, "Sign in to see and track your orders.")}
      >
        <ActionShell label="Track Order">
          <BoxIcon />
        </ActionShell>
      </Link>
    </div>
  );
}
