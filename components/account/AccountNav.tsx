"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { AddressIcon, BoxIcon, HeartIcon, LogoutIcon, UserIcon } from "@/components/header/icons";
import { useAccount } from "./AccountProvider";

/** Side menu on a wide screen, a scrolling strip of tabs on a phone. */
export function AccountNav({ companyCode }: { companyCode: string }) {
  const pathname = usePathname();
  const { logout, status } = useAccount();
  const base = `/s/${companyCode}/account`;
  const items = [
    { href: base, label: "Profile", icon: <UserIcon size={20} /> },
    { href: `${base}/orders`, label: "Orders", icon: <BoxIcon size={20} /> },
    { href: `${base}/wishlist`, label: "Favourites", icon: <HeartIcon size={20} /> },
    { href: `${base}/addresses`, label: "Addresses", icon: <AddressIcon size={20} /> },
  ];

  return (
    <nav aria-label="My account" className="sf-no-scrollbar -mx-4 flex gap-1 overflow-x-auto px-4 lg:mx-0 lg:flex-col lg:gap-0 lg:overflow-visible lg:border lg:border-sf-line lg:px-0">
      {items.map((i) => {
        const active = i.href === base ? pathname === base : pathname?.startsWith(i.href);
        return (
          <Link
            aria-current={active ? "page" : undefined}
            className={`flex shrink-0 items-center gap-3 whitespace-nowrap px-4 py-3 text-sm lg:border-b lg:border-sf-line ${
              active ? "bg-sf-accent font-semibold text-sf-on-accent" : "text-sf-ink hover:bg-sf-bg"
            }`}
            href={i.href}
            key={i.href}
          >
            {i.icon}
            {i.label}
          </Link>
        );
      })}
      {status === "in" ? (
        <button className="flex shrink-0 cursor-pointer items-center gap-3 whitespace-nowrap px-4 py-3 text-left text-sm text-sf-ink hover:bg-sf-bg" onClick={() => void logout()} type="button">
          <LogoutIcon size={20} />
          Log out
        </button>
      ) : null}
    </nav>
  );
}
