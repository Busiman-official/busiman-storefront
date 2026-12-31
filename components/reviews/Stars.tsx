/**
 * Star rating, drawn as shapes (never emoji). A value like 4.3 fills four and a bit of the fifth star.
 * Amber on purpose: it is the one colour people already read as "stars", like the red of a Sale tag, so it
 * stays the same on every store whatever the store's own colour is. The number always sits beside it.
 */
const STAR = "M12 2.6l2.9 5.9 6.5.9-4.7 4.6 1.1 6.5L12 17.4l-5.8 3.1 1.1-6.5L2.6 9.4l6.5-.9L12 2.6z";

function Row({ size }: { size: number }) {
  return (
    <span className="flex w-max shrink-0">
      {[0, 1, 2, 3, 4].map((i) => (
        <svg aria-hidden="true" className="shrink-0" fill="currentColor" height={size} key={i} viewBox="0 0 24 24" width={size}>
          <path d={STAR} />
        </svg>
      ))}
    </span>
  );
}

/** One star, for the picker where the shopper chooses their rating. */
export function StarIcon({ size = 24, filled = false }: { size?: number; filled?: boolean }) {
  return (
    <svg aria-hidden="true" fill={filled ? "currentColor" : "none"} height={size} stroke="currentColor" strokeLinejoin="round" strokeWidth="1.5" viewBox="0 0 24 24" width={size}>
      <path d={STAR} />
    </svg>
  );
}

export function Stars({ value, size = 14 }: { value: number; size?: number }) {
  const clamped = Math.max(0, Math.min(5, value));
  return (
    <span aria-label={`${clamped.toFixed(1)} out of 5 stars`} className="relative inline-flex" role="img">
      <span className="text-sf-line">
        <Row size={size} />
      </span>
      <span className="absolute inset-y-0 left-0 overflow-hidden text-amber-500" style={{ width: `${(clamped / 5) * 100}%` }}>
        <Row size={size} />
      </span>
    </span>
  );
}

/** "★★★★☆ 4.3 (12)" under a product name, on cards and the product page. Shows nothing until there is a review. */
export function RatingLine({ average, count, size = 14, href }: { average?: number | null; count?: number; size?: number; href?: string }) {
  if (average == null || !count) return null;
  const inner = (
    <>
      <Stars size={size} value={average} />
      <span className="sf-price text-xs font-semibold text-sf-ink">{average.toFixed(1)}</span>
      <span className="text-xs text-sf-ink-soft">({count})</span>
    </>
  );
  const cls = "inline-flex items-center gap-1.5";
  return href ? (
    <a className={`${cls} hover:underline`} href={href}>
      {inner}
    </a>
  ) : (
    <span className={cls}>{inner}</span>
  );
}
