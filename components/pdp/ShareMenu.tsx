"use client";

import { useEffect, useState } from "react";
import { CheckIcon, LinkIcon, ShareIcon, WhatsAppIcon } from "@/components/header/icons";

const ITEM = "flex w-full cursor-pointer items-center gap-3 px-4 py-3 text-left text-sm text-sf-ink transition-colors hover:bg-sf-bg";

/** The share button on the product page. Opens a small menu: WhatsApp (how most shoppers here pass a
 * product on), copy the link, and, where the phone or browser has one, its own share sheet. */
export function ShareMenu({ name }: { name: string }) {
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [native, setNative] = useState(false);

  useEffect(() => setNative(typeof navigator.share === "function"), []);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  async function copy() {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => {
        setCopied(false);
        setOpen(false);
      }, 1200);
    } catch {
      setOpen(false);
    }
  }

  return (
    <div className="relative">
      <button
        aria-expanded={open}
        aria-haspopup="menu"
        aria-label="Share this product"
        className="flex h-10 w-10 cursor-pointer items-center justify-center border border-sf-line text-sf-ink transition-colors hover:border-sf-ink"
        onClick={() => setOpen((v) => !v)}
        type="button"
      >
        <ShareIcon size={19} />
      </button>
      {open ? (
        <>
          <button aria-label="Close share menu" className="fixed inset-0 z-30 cursor-default" onClick={() => setOpen(false)} tabIndex={-1} type="button" />
          <div className="absolute right-0 top-full z-40 mt-2 w-60 border border-sf-line bg-white py-1 shadow-xl" role="menu">
            <a
              className={ITEM}
              href={`https://wa.me/?text=${encodeURIComponent(`${name} ${typeof window === "undefined" ? "" : window.location.href}`)}`}
              onClick={() => setOpen(false)}
              rel="noopener noreferrer"
              role="menuitem"
              target="_blank"
            >
              <span className="text-[#128C7E]">
                <WhatsAppIcon size={20} />
              </span>
              Share on WhatsApp
            </a>
            <button className={ITEM} onClick={copy} role="menuitem" type="button">
              <span className={copied ? "text-green-700" : "text-sf-ink-soft"}>{copied ? <CheckIcon size={20} /> : <LinkIcon size={20} />}</span>
              {copied ? "Link copied" : "Copy link"}
            </button>
            {native ? (
              <button
                className={ITEM}
                onClick={() => {
                  setOpen(false);
                  navigator.share({ title: name, url: window.location.href }).catch(() => undefined);
                }}
                role="menuitem"
                type="button"
              >
                <span className="text-sf-ink-soft">
                  <ShareIcon size={20} />
                </span>
                More options
              </button>
            ) : null}
          </div>
        </>
      ) : null}
    </div>
  );
}
