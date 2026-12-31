"use client";

/**
 * The phone menu: a hamburger in the header that opens a drawer from the left. Top: sign in (or who
 * is signed in). Then every category, then the account and help links. Closes on a tap outside,
 * on Escape, or on any link, and locks the page behind it from scrolling while open.
 */
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useAccount } from "@/components/account/AccountProvider";
import { useStoreCategories } from "@/components/StoreChrome";
import { BoxIcon, ChevronRightIcon, CloseIcon, HeartIcon, HelpIcon, InfoIcon, LogoutIcon, MenuIcon, PhoneIcon, ShieldIcon, TruckIcon, UserIcon, WhatsAppIcon } from "./icons";

export function MobileMenu({
  companyCode,
  storeName,
  announcementText,
  contactPhone,
  whatsappNumber,
}: {
  companyCode: string;
  storeName: string;
  announcementText?: string;
  contactPhone?: string;
  whatsappNumber?: string;
}) {
  const [open, setOpen] = useState(false);
  const categories = useStoreCategories();
  const { status, shopper, openLogin, logout } = useAccount();
  const closeRef = useRef<HTMLButtonElement>(null);
  const base = `/s/${companyCode}`;
  const signedIn = status === "in" && shopper;

  useEffect(() => {
    if (!open) return;
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [open]);

  const close = () => setOpen(false);
  const row = "flex items-center justify-between px-5 py-3.5 text-[15px] text-sf-ink active:bg-sf-bg";
  const accountRow = "flex items-center gap-4 px-5 py-3 text-[15px] text-sf-ink active:bg-sf-bg";

  function needsAccount(href: string, reason: string) {
    return (e: React.MouseEvent) => {
      close();
      if (signedIn) return;
      e.preventDefault();
      openLogin({ reason, then: href });
    };
  }

  const wa = whatsappNumber?.replace(/\D/g, "");

  return (
    <>
      <button aria-label="Open menu" className="-ml-1.5 cursor-pointer p-1.5 text-sf-ink lg:hidden" onClick={() => setOpen(true)} type="button">
        <MenuIcon size={26} />
      </button>

      {open ? (
        <div className="fixed inset-0 z-[90] lg:hidden">
          <button aria-label="Close menu" className="absolute inset-0 cursor-default bg-black/55" onClick={close} tabIndex={-1} type="button" />
          <aside aria-label={`${storeName} menu`} className="absolute inset-y-0 left-0 flex w-[86%] max-w-sm flex-col overflow-y-auto bg-white shadow-2xl" role="dialog">
            <div className="flex items-center justify-between gap-3 bg-sf-bg px-5 py-5">
              <div className="min-w-0">
                {signedIn ? (
                  <>
                    <p className="truncate text-base font-semibold text-sf-ink">Hi, {shopper.name || "there"}</p>
                    <p className="truncate text-xs text-sf-ink-soft">{shopper.phone || shopper.email}</p>
                  </>
                ) : (
                  <p className="text-sm leading-snug text-sf-ink">{announcementText || "Sign in to save favourites and track your orders."}</p>
                )}
              </div>
              {signedIn ? (
                <Link className="shrink-0 bg-sf-accent px-4 py-2.5 text-xs font-semibold uppercase tracking-wide text-sf-on-accent" href={`${base}/account`} onClick={close}>
                  My account
                </Link>
              ) : (
                <button
                  className="shrink-0 cursor-pointer bg-sf-accent px-4 py-2.5 text-xs font-semibold uppercase tracking-wide text-sf-on-accent"
                  onClick={() => {
                    close();
                    openLogin({ reason: "Sign in to save favourites, track orders and check out faster." });
                  }}
                  type="button"
                >
                  Login / Signup
                </button>
              )}
              <button aria-label="Close menu" className="absolute right-3 top-3 cursor-pointer p-1 text-sf-ink-soft" onClick={close} ref={closeRef} type="button">
                <CloseIcon size={20} />
              </button>
            </div>

            <nav aria-label="Shop" className="py-2">
              <Link className={row} href={base} onClick={close}>
                All products
                <ChevronRightIcon size={18} />
              </Link>
              {categories.map((c) => (
                <Link className={row} href={`${base}/search?category=${encodeURIComponent(c)}`} key={c} onClick={close}>
                  {c}
                  <ChevronRightIcon size={18} />
                </Link>
              ))}
            </nav>

            <nav aria-label="Account and help" className="border-t border-sf-line bg-sf-bg py-3 text-sf-ink">
              <Link className={accountRow} href={`${base}/account/orders`} onClick={needsAccount(`${base}/account/orders`, "Sign in to see and track your orders.")}>
                <span className="text-sf-accent-ink"><BoxIcon size={22} /></span>Track Order
              </Link>
              <Link className={accountRow} href={`${base}/account/wishlist`} onClick={needsAccount(`${base}/account/wishlist`, "Sign in to see your favourites.")}>
                <span className="text-sf-accent-ink"><HeartIcon size={22} /></span>Wishlist
              </Link>
              <Link className={accountRow} href={`${base}/account`} onClick={needsAccount(`${base}/account`, "Sign in to manage your account.")}>
                <span className="text-sf-accent-ink"><UserIcon size={22} /></span>My account
              </Link>
              <Link className={accountRow} href={`${base}/contact`} onClick={close}>
                <span className="text-sf-accent-ink"><HelpIcon size={22} /></span>Help &amp; Contact
              </Link>
              <Link className={accountRow} href={`${base}/about`} onClick={close}>
                <span className="text-sf-accent-ink"><InfoIcon size={22} /></span>About us
              </Link>
              <Link className={accountRow} href={`${base}/policies/shipping`} onClick={close}>
                <span className="text-sf-accent-ink"><TruckIcon size={22} /></span>Shipping &amp; returns
              </Link>
              <Link className={accountRow} href={`${base}/policies/privacy`} onClick={close}>
                <span className="text-sf-accent-ink"><ShieldIcon size={22} /></span>Privacy
              </Link>
              {wa ? (
                <a className={accountRow} href={`https://wa.me/${wa}`} onClick={close} rel="noopener noreferrer" target="_blank">
                  <span className="text-sf-accent-ink"><WhatsAppIcon size={22} /></span>Chat on WhatsApp
                </a>
              ) : null}
              {contactPhone ? (
                <a className={accountRow} href={`tel:${contactPhone}`} onClick={close}>
                  <span className="text-sf-accent-ink"><PhoneIcon size={22} /></span>Call us
                </a>
              ) : null}
              {signedIn ? (
                <button
                  className={`${accountRow} w-full cursor-pointer text-left`}
                  onClick={() => {
                    close();
                    void logout();
                  }}
                  type="button"
                >
                  <span className="text-sf-accent-ink"><LogoutIcon size={22} /></span>Log out
                </button>
              ) : null}
            </nav>
          </aside>
        </div>
      ) : null}
    </>
  );
}
