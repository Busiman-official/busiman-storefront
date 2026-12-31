import type { CSSProperties } from "react";

const HEX = /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i;

function channels(hex: string): [number, number, number] {
  const full = hex.length === 4 ? `#${hex[1]}${hex[1]}${hex[2]}${hex[2]}${hex[3]}${hex[3]}` : hex;
  return [1, 3, 5].map((i) => parseInt(full.slice(i, i + 2), 16)) as [number, number, number];
}

/** WCAG relative luminance, 0 (black) to 1 (white). */
function luminance(hex: string): number {
  const [r, g, b] = channels(hex).map((v) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  }) as [number, number, number];
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/**
 * The one colour a store runs on. Every brand surface (logo tile, buttons, offer bar, footer, icons)
 * reads `--sf-accent`; the lighter and deeper shades are derived from it in globals.css (`.sf-theme`).
 * Text that sits on the accent is white, or near-black when the merchant picked a light colour, so a
 * yellow store never ends up with white-on-yellow buttons. An invalid value falls back to the default.
 */
export function themeVars(accent: string | undefined | null): CSSProperties {
  if (!accent || !HEX.test(accent)) return {};
  return {
    "--sf-accent": accent,
    "--sf-on-accent": luminance(accent) > 0.45 ? "#111111" : "#ffffff",
    "--sf-accent-ink": readableOnWhite(accent),
  } as CSSProperties;
}

/** The accent, darkened only as far as needed to read as text and icons on a white page (4.5:1). A deep
 * brand colour comes back unchanged; a light one (yellow, lime) comes back as its darker cousin. */
function readableOnWhite(hex: string): string {
  let [r, g, b] = channels(hex);
  const hexOf = () => `#${[r, g, b].map((v) => Math.round(v).toString(16).padStart(2, "0")).join("")}`;
  for (let i = 0; i < 30 && 1.05 / (luminance(hexOf()) + 0.05) < 4.5; i += 1) {
    r *= 0.9;
    g *= 0.9;
    b *= 0.9;
  }
  return hexOf();
}
