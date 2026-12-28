"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

const ZOOM = 2.5;

function Icon({ d }: { d: string }) {
  return (
    <svg aria-hidden="true" fill="none" height="22" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" viewBox="0 0 24 24" width="22">
      <path d={d} />
    </svg>
  );
}

const ROUND_BUTTON =
  "flex h-11 w-11 items-center justify-center rounded-full bg-white/15 text-white backdrop-blur transition-colors hover:bg-white/25 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white";

/**
 * A photo, full screen. Tap or click the photo to zoom in (move the mouse or drag with a finger to look
 * around), tap again to zoom out. Arrow buttons, the arrow keys and a swipe go to the next photo; Esc,
 * the close button or a tap outside the photo closes it. Shown in a portal so no parent can clip it.
 */
export function ImageLightbox({ photos, startIndex, alt, onClose }: { photos: string[]; startIndex: number; alt: string; onClose: () => void }) {
  const [index, setIndex] = useState(startIndex);
  const [zoomed, setZoomed] = useState(false);
  const dialogRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const scrollerRef = useRef<HTMLDivElement>(null);
  const imageRef = useRef<HTMLImageElement>(null);
  // Where on the photo the shopper tapped (0 to 1), so zooming in lands on that spot.
  const focusRef = useRef({ x: 0.5, y: 0.5 });
  const fitWidthRef = useRef(0);
  const swipeStartX = useRef<number | null>(null);
  const [fitWidth, setFitWidth] = useState(0);
  const many = photos.length > 1;

  const go = useCallback(
    (delta: number) => {
      setZoomed(false);
      setIndex((i) => (i + delta + photos.length) % photos.length);
    },
    [photos.length],
  );

  // Lock the page behind, move focus in, and give it back on close.
  useEffect(() => {
    const before = document.activeElement as HTMLElement | null;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeRef.current?.focus();
    return () => {
      document.body.style.overflow = overflow;
      before?.focus?.();
    };
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
      } else if (e.key === "ArrowRight" && many) {
        go(1);
      } else if (e.key === "ArrowLeft" && many) {
        go(-1);
      } else if (e.key === "Tab" && dialogRef.current) {
        // Keep Tab inside the dialog.
        const items = Array.from(dialogRef.current.querySelectorAll<HTMLElement>("button"));
        if (items.length === 0) return;
        const first = items[0];
        const last = items[items.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [go, many, onClose]);

  // After zooming in, put the tapped spot in the middle of the screen.
  useLayoutEffect(() => {
    const el = scrollerRef.current;
    if (!zoomed || !el) return;
    el.scrollLeft = focusRef.current.x * el.scrollWidth - el.clientWidth / 2;
    el.scrollTop = focusRef.current.y * el.scrollHeight - el.clientHeight / 2;
  }, [zoomed]);

  const toggleZoom = (e: React.MouseEvent<HTMLImageElement>) => {
    if (!zoomed) {
      const rect = e.currentTarget.getBoundingClientRect();
      fitWidthRef.current = rect.width;
      setFitWidth(rect.width);
      focusRef.current = { x: (e.clientX - rect.left) / rect.width, y: (e.clientY - rect.top) / rect.height };
    }
    setZoomed((z) => !z);
  };

  // With a mouse, moving over the zoomed photo pans it (a finger just drags it).
  const pan = (e: React.MouseEvent<HTMLDivElement>) => {
    const el = scrollerRef.current;
    if (!zoomed || !el) return;
    const rect = el.getBoundingClientRect();
    el.scrollLeft = ((e.clientX - rect.left) / rect.width) * (el.scrollWidth - el.clientWidth);
    el.scrollTop = ((e.clientY - rect.top) / rect.height) * (el.scrollHeight - el.clientHeight);
  };

  if (typeof document === "undefined") return null;

  return createPortal(
    <div aria-label={`${alt}: photo ${index + 1} of ${photos.length}`} aria-modal="true" className="fixed inset-0 z-[100] flex flex-col bg-black/90" ref={dialogRef} role="dialog">
      <div className="flex items-center justify-between px-3 py-2 text-white">
        <span aria-live="polite" className="text-sm tabular-nums">
          {many ? `${index + 1} / ${photos.length}` : ""}
        </span>
        <button aria-label="Close" className={`${ROUND_BUTTON} cursor-pointer`} onClick={onClose} ref={closeRef} type="button">
          <Icon d="M6 6l12 12M18 6L6 18" />
        </button>
      </div>

      <div className="relative min-h-0 flex-1">
        <div
          className={`h-full w-full ${zoomed ? "overflow-auto" : "flex items-center justify-center overflow-hidden"}`}
          onClick={(e) => {
            if (e.target === e.currentTarget && !zoomed) onClose();
          }}
          onMouseMove={pan}
          onTouchEnd={(e) => {
            const start = swipeStartX.current;
            swipeStartX.current = null;
            if (start == null || zoomed || !many) return;
            const dx = e.changedTouches[0].clientX - start;
            if (Math.abs(dx) > 50) go(dx < 0 ? 1 : -1);
          }}
          onTouchStart={(e) => {
            swipeStartX.current = e.touches[0].clientX;
          }}
          ref={scrollerRef}
        >
          {/* eslint-disable-next-line @next/next/no-img-element -- the full-size original, shown unresized so zoom stays sharp */}
          <img
            alt={alt}
            className={`select-none ${zoomed ? "cursor-zoom-out" : "max-h-full max-w-full cursor-zoom-in object-contain"}`}
            draggable={false}
            key={photos[index]}
            onClick={toggleZoom}
            ref={imageRef}
            src={photos[index]}
            style={zoomed ? { width: Math.max(fitWidth || fitWidthRef.current, 1) * ZOOM, maxWidth: "none", height: "auto", flex: "none" } : undefined}
          />
        </div>

        {many ? (
          <>
            <button aria-label="Previous photo" className={`${ROUND_BUTTON} absolute left-2 top-1/2 -translate-y-1/2 cursor-pointer`} onClick={() => go(-1)} type="button">
              <Icon d="M15 18l-6-6 6-6" />
            </button>
            <button aria-label="Next photo" className={`${ROUND_BUTTON} absolute right-2 top-1/2 -translate-y-1/2 cursor-pointer`} onClick={() => go(1)} type="button">
              <Icon d="M9 18l6-6-6-6" />
            </button>
          </>
        ) : null}
      </div>
    </div>,
    document.body,
  );
}
