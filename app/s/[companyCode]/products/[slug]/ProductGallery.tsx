"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import type { StorefrontMediaItem } from "@/lib/api";
import { ImageLightbox } from "./ImageLightbox";

// How much the hover-zoom pane magnifies the photo.
const ZOOM = 2.5;

function PlayIcon() {
  return (
    <svg aria-hidden="true" fill="currentColor" height="22" viewBox="0 0 24 24" width="22">
      <path d="M8 5v14l11-7z" />
    </svg>
  );
}

/**
 * The big video. It plays by itself only when the shopper just tapped its thumbnail (a video that is
 * simply the first item on page load stays still: no surprise sound). The tap counts as the shopper's
 * go-ahead, so sound is allowed; if the browser still refuses, it plays muted and the controls stay.
 */
function MainVideo({ src, autoPlay }: { src: string; autoPlay: boolean }) {
  const ref = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    const video = ref.current;
    if (!video || !autoPlay) return;
    video.play().catch(() => {
      video.muted = true;
      void video.play().catch(() => undefined);
    });
  }, [autoPlay]);
  // eslint-disable-next-line jsx-a11y/media-has-caption -- product demo clips have no captions to provide
  return <video className="h-full w-full bg-black object-contain" controls playsInline preload="metadata" ref={ref} src={src} />;
}

type Natural = { w: number; h: number };
// Where the mouse is over the main frame, and the frame's size, all in pixels.
type Hover = { cx: number; cy: number; W: number; H: number };

const clamp = (n: number, lo: number, hi: number) => Math.min(Math.max(n, lo), hi);

/**
 * Works out the lens (the square on the photo) and the zoom pane (what it magnifies). The photo is drawn
 * `object-contain` inside the square frame, so first find where the photo really sits in the frame; the
 * lens is kept inside that area, and the pane shows exactly the part of the photo under the lens.
 */
function zoomGeometry(hover: Hover, nat: Natural) {
  const fit = Math.min(hover.W / nat.w, hover.H / nat.h);
  const rw = nat.w * fit;
  const rh = nat.h * fit;
  const ox = (hover.W - rw) / 2;
  const oy = (hover.H - rh) / 2;
  const paneMax = clamp(hover.W * 1.25, 360, 520);
  const lw = Math.min(paneMax / ZOOM, rw);
  const lh = Math.min(paneMax / ZOOM, rh);
  const lx = clamp(hover.cx - ox - lw / 2, 0, rw - lw);
  const ly = clamp(hover.cy - oy - lh / 2, 0, rh - lh);
  return { rw, rh, ox, oy, lw, lh, lx, ly };
}

export function ProductGallery({ media, alt }: { media: StorefrontMediaItem[]; alt: string }) {
  const [active, setActive] = useState(0);
  // True once the shopper has tapped a thumbnail; only then does a video start on its own.
  const [picked, setPicked] = useState(false);
  // Index (among the photos only) of the photo shown full screen, or null when closed.
  const [lightbox, setLightbox] = useState<number | null>(null);
  const [naturals, setNaturals] = useState<Record<string, Natural>>({});
  const [hover, setHover] = useState<Hover | null>(null);
  // Mouse with hover (desktop, laptop). On a phone or tablet there is no hover, so no lens and no
  // thumbnail-on-hover: a tap opens the photo full screen instead.
  const [canHover, setCanHover] = useState(false);
  const hoverTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  // Where a finger first touched the photo, to tell a sideways swipe from a tap or a scroll.
  const touchStart = useRef<{ x: number; y: number } | null>(null);

  const hasMedia = media.length > 0;
  const activeItem = media[active];
  const photos = media.filter((m) => m.type === "image").map((m) => m.url);

  useEffect(() => {
    const query = window.matchMedia("(hover: hover) and (pointer: fine)");
    const update = () => setCanHover(query.matches);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);

  useEffect(
    () => () => {
      if (hoverTimer.current) clearTimeout(hoverTimer.current);
    },
    [],
  );

  const nat = activeItem?.type === "image" ? naturals[activeItem.url] : undefined;
  const zoom = canHover && hover && nat ? zoomGeometry(hover, nat) : null;

  return (
    // Below lg: thumbnails sit as a horizontal strip under the main image (unchanged mobile
    // behavior). At lg+: a vertical thumbnail rail to the left of the main image, Amazon-style —
    // same two <button> markup either way, just re-flowed by the row-reverse + flex-col swap.
    <div className="flex flex-col gap-2 lg:flex-row-reverse lg:items-start">
      {/* The wrapper is not clipped, so the zoom pane can extend to the right, over the details. */}
      <div className="relative min-w-0 flex-1">
        <div
          className="relative aspect-square w-full overflow-hidden border border-sf-line bg-sf-surface"
          onTouchEnd={(e) => {
            const start = touchStart.current;
            touchStart.current = null;
            if (!start || media.length < 2) return;
            const dx = e.changedTouches[0].clientX - start.x;
            const dy = e.changedTouches[0].clientY - start.y;
            // Only a clear sideways swipe changes the photo; a tap still opens it full screen.
            if (Math.abs(dx) < 48 || Math.abs(dx) < Math.abs(dy) * 1.5) return;
            setActive((i) => Math.min(media.length - 1, Math.max(0, i + (dx < 0 ? 1 : -1))));
          }}
          onTouchStart={(e) => {
            touchStart.current = { x: e.touches[0].clientX, y: e.touches[0].clientY };
          }}
        >
          {!hasMedia ? (
            <div className="flex h-full w-full items-center justify-center text-sm text-sf-ink-soft">No image</div>
          ) : activeItem.type === "video" ? (
            <MainVideo autoPlay={picked} key={activeItem.url} src={activeItem.url} />
          ) : (
            <>
              {/* object-contain: the whole photo always shows, whatever shape the seller uploaded (tall,
                  wide or square); the leftover space is the frame's own background. Cropping
                  (object-cover) cut off the top and bottom of phone-shaped photos. */}
              <Image
                alt={alt}
                className="object-contain"
                fill
                onLoad={(e) => {
                  const img = e.currentTarget;
                  const url = activeItem.url;
                  if (!img.naturalWidth || !img.naturalHeight) return;
                  setNaturals((prev) => (prev[url] ? prev : { ...prev, [url]: { w: img.naturalWidth, h: img.naturalHeight } }));
                }}
                priority
                sizes="(max-width: 1024px) 100vw, 40vw"
                src={activeItem.url}
              />
              {zoom ? (
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute border border-black/30 bg-white/30"
                  style={{ left: zoom.ox + zoom.lx, top: zoom.oy + zoom.ly, width: zoom.lw, height: zoom.lh }}
                />
              ) : null}
              {/* One button over the photo: a click or tap opens it full screen; the mouse over it drives
                  the hover zoom. */}
              <button
                aria-label="Open photo full screen"
                className="absolute inset-0 z-10 cursor-zoom-in focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[#1a1c1e]"
                onClick={() => setLightbox(Math.max(photos.indexOf(activeItem.url), 0))}
                onMouseEnter={() => {
                  if (!canHover) return;
                  // Start loading the full-size photo now so the zoom pane is sharp as soon as it shows.
                  const preload = new window.Image();
                  preload.src = activeItem.url;
                }}
                onMouseLeave={() => setHover(null)}
                onMouseMove={(e) => {
                  if (!canHover) return;
                  const rect = e.currentTarget.getBoundingClientRect();
                  setHover({ cx: e.clientX - rect.left, cy: e.clientY - rect.top, W: rect.width, H: rect.height });
                }}
                type="button"
              />
            </>
          )}
          {media.length > 1 ? (
            <span aria-hidden="true" className="sf-price pointer-events-none absolute bottom-3 right-3 z-20 bg-white/90 px-2.5 py-1 text-[11px] font-medium text-sf-ink lg:hidden">
              {active + 1} / {media.length}
            </span>
          ) : null}
        </div>
        {zoom && activeItem.type === "image" ? (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute left-full top-0 z-30 ml-4 hidden overflow-hidden border border-sf-line bg-white shadow-xl lg:block"
            style={{
              width: zoom.lw * ZOOM,
              height: zoom.lh * ZOOM,
              backgroundImage: `url("${activeItem.url.replace(/"/g, "%22")}")`,
              backgroundRepeat: "no-repeat",
              backgroundSize: `${zoom.rw * ZOOM}px ${zoom.rh * ZOOM}px`,
              backgroundPosition: `${-zoom.lx * ZOOM}px ${-zoom.ly * ZOOM}px`,
            }}
          />
        ) : null}
      </div>
      {media.length > 1 ? (
        <div className="sf-no-scrollbar flex gap-2 overflow-x-auto lg:flex-col lg:overflow-visible">
          {media.map((item, i) => (
            <button
              aria-label={item.type === "video" ? `Show video ${i + 1}` : `Show photo ${i + 1}`}
              aria-pressed={active === i}
              className="relative h-16 w-16 flex-none cursor-pointer overflow-hidden border bg-sf-surface transition-colors lg:h-[4.5rem] lg:w-[4.5rem]"
              key={item.url}
              onClick={() => {
                setPicked(true);
                setActive(i);
              }}
              // Hovering a thumbnail shows that photo in the big frame, after a short pause so moving the
              // mouse across the rail does not flicker. Only photos (a video waits for the click, so it
              // never starts playing just because the mouse passed over it).
              onMouseEnter={() => {
                if (!canHover || item.type !== "image") return;
                if (hoverTimer.current) clearTimeout(hoverTimer.current);
                hoverTimer.current = setTimeout(() => setActive(i), 90);
              }}
              onMouseLeave={() => {
                if (hoverTimer.current) clearTimeout(hoverTimer.current);
              }}
              style={{ borderColor: active === i ? "var(--sf-ink)" : "var(--sf-line)", boxShadow: active === i ? "0 0 0 1px var(--sf-ink)" : undefined }}
              type="button"
            >
              {item.type === "video" ? (
                <>
                  {/* eslint-disable-next-line jsx-a11y/media-has-caption -- decorative thumbnail, not a playable instance */}
                  <video className="h-full w-full object-cover" muted playsInline src={item.url} />
                  <span className="absolute inset-0 flex items-center justify-center bg-black/25 text-white">
                    <PlayIcon />
                  </span>
                </>
              ) : (
                <Image alt="" className="object-contain" fill sizes="64px" src={item.url} />
              )}
            </button>
          ))}
        </div>
      ) : null}
      {lightbox !== null ? <ImageLightbox alt={alt} onClose={() => setLightbox(null)} photos={photos} startIndex={lightbox} /> : null}
    </div>
  );
}
