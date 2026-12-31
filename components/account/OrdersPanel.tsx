"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { BoxIcon } from "@/components/header/icons";
import { accountApi, type ShopperOrder } from "@/lib/account";
import { formatPrice } from "@/lib/format";
import { useAccount } from "./AccountProvider";
import { cardClass, secondaryButton } from "./ui";

function statusLabel(o: ShopperOrder): { text: string; className: string } {
  if (o.status === "cancelled") return { text: "Cancelled", className: "bg-red-50 text-red-800" };
  return { text: "Order placed", className: "bg-green-50 text-green-800" };
}

export function OrdersPanel() {
  const { companyCode } = useAccount();
  const [orders, setOrders] = useState<ShopperOrder[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let live = true;
    accountApi<ShopperOrder[]>(companyCode, "orders")
      .then((o) => live && setOrders(o))
      .catch((e) => live && setError(e instanceof Error ? e.message : "We could not load your orders."));
    return () => {
      live = false;
    };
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

  if (orders === null) {
    return (
      <div aria-busy="true" className="space-y-4">
        {[0, 1].map((i) => (
          <div className="h-32 animate-pulse bg-sf-bg" key={i} />
        ))}
      </div>
    );
  }

  if (orders.length === 0) {
    return (
      <div className={`${cardClass} py-14 text-center`}>
        <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-sf-bg text-sf-ink">
          <BoxIcon size={26} />
        </span>
        <p className="mt-4 text-base font-semibold text-sf-ink">No orders yet</p>
        <p className="mx-auto mt-1 max-w-sm text-sm text-sf-ink-soft">Orders placed with your mobile number or email show up here, so you can track them any time.</p>
        <Link className={`${secondaryButton} mt-6 inline-block`} href={`/s/${companyCode}`}>
          Start shopping
        </Link>
      </div>
    );
  }

  return (
    <ul className="space-y-4">
      {orders.map((o) => {
        const s = statusLabel(o);
        return (
          <li className={cardClass} key={o.token}>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-sm font-semibold text-sf-ink">
                  {new Date(o.placedAt).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Kolkata" })}
                </p>
                <p className="text-xs text-sf-ink-soft">{o.paymentMethod === "cod" ? "Pay on delivery" : "Paid online"}</p>
              </div>
              <span className={`px-2.5 py-1 text-xs font-semibold ${s.className}`}>{s.text}</span>
            </div>
            <ul className="mt-4 space-y-1 border-t border-sf-line pt-4 text-sm text-sf-ink">
              {o.lines.map((l, i) => (
                <li className="flex gap-2" key={`${l.name}-${i}`}>
                  <span className="text-sf-ink-soft">{l.quantity} ×</span>
                  <span className="min-w-0 truncate">{l.name}</span>
                </li>
              ))}
              {o.moreLines > 0 ? <li className="text-sf-ink-soft">and {o.moreLines} more</li> : null}
            </ul>
            <div className="mt-4 flex items-center justify-between gap-3">
              <p className="sf-price text-base font-semibold text-sf-ink">{formatPrice(o.amount, o.currency)}</p>
              <Link className={secondaryButton} href={`/s/${companyCode}/orders/${o.token}`}>
                Track order
              </Link>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
