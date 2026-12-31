"use client";

import { useEffect, useState } from "react";
import { WhatsAppIcon } from "@/components/header/icons";

/** "Ask about this product on WhatsApp": opens a chat with the store with the product's name and
 * link already typed in. When the product is out of stock it becomes "ask when it is back", the one
 * thing a shopper can still do there. Only shown when the store has a WhatsApp number. */
export function AskOnWhatsApp({
  whatsappNumber,
  storeName,
  productName,
  outOfStock,
}: {
  whatsappNumber: string;
  storeName: string;
  productName: string;
  outOfStock: boolean;
}) {
  const digits = whatsappNumber.replace(/\D/g, "");
  const message = (link: string) =>
    outOfStock
      ? `Hi ${storeName}, please let me know when "${productName}" is back in stock. ${link}`.trim()
      : `Hi ${storeName}, I would like to know more about "${productName}". ${link}`.trim();

  // The page link is only known in the browser, so the first render has the message without it.
  const [href, setHref] = useState(`https://wa.me/${digits}?text=${encodeURIComponent(message(""))}`);
  useEffect(() => {
    setHref(`https://wa.me/${digits}?text=${encodeURIComponent(message(window.location.href))}`);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- message() only reads these props
  }, [digits, storeName, productName, outOfStock]);

  if (!digits) return null;
  return (
    <a
      className="flex w-full cursor-pointer items-center justify-center gap-2.5 border border-sf-line px-4 py-3 text-sm font-medium text-sf-ink transition-colors hover:border-sf-ink"
      href={href}
      rel="noopener noreferrer"
      target="_blank"
    >
      <span className="text-[#128C7E]">
        <WhatsAppIcon size={20} />
      </span>
      {outOfStock ? "Ask when it is back, on WhatsApp" : "Ask about this product on WhatsApp"}
    </a>
  );
}
