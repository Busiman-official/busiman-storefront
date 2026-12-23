"use client";

import { useEffect } from "react";
import { useCart } from "@/components/CartProvider";

/** The shopper returns here from the central payment page with `?paid=1`. The cart was kept until
 * now so a cancelled payment loses nothing; once paid, empty it. */
export function ClearCartOnPaid({ paid }: { paid: boolean }) {
  const { clear } = useCart();
  useEffect(() => {
    if (paid) clear();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [paid]);
  return null;
}
