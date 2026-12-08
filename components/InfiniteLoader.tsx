"use client";

import { Fragment, useCallback, useEffect, useRef, useState, type ReactNode } from "react";

/**
 * Infinite scroll for the product grids. Place it as the LAST child of the grid (or list): the
 * products it loads are appended right after the ones already on the page, so they share the same
 * grid with no wrapper in between.
 *
 * The next page starts loading while the shopper is still about two screens away from the end
 * (rootMargin), so by the time they get there the products are usually already in place and the
 * scroll never stalls. After each page it checks again, which also covers a short page that does not
 * fill the screen.
 */
export function InfiniteLoader({
  action,
  startPage,
  as = "div",
  fallbackHref,
}: {
  /** Server action that returns the products of one page, already rendered. */
  action: (page: number) => Promise<{ nodes: ReactNode; hasMore: boolean }>;
  /** The page the server already rendered; loading continues from the page after it. */
  startPage: number;
  /** "li" when the products are list rows, so the markup stays valid. */
  as?: "div" | "li";
  /** Plain link to the next page, for visitors whose browser does not run scripts. */
  fallbackHref: string;
}) {
  const [chunks, setChunks] = useState<Array<{ page: number; nodes: ReactNode }>>([]);
  const [hasMore, setHasMore] = useState(true);
  const [loading, setLoading] = useState(false);
  const [failed, setFailed] = useState(false);
  const nextPage = useRef(startPage + 1);
  const busy = useRef(false);
  const sentinel = useRef<HTMLElement | null>(null);

  const loadNext = useCallback(async () => {
    if (busy.current) return;
    busy.current = true;
    setLoading(true);
    setFailed(false);
    try {
      const page = nextPage.current;
      const result = await action(page);
      nextPage.current = page + 1;
      setChunks((prev) => [...prev, { page, nodes: result.nodes }]);
      setHasMore(result.hasMore);
    } catch {
      setFailed(true);
    } finally {
      busy.current = false;
      setLoading(false);
    }
  }, [action]);

  // Re-armed after every page (chunks.length) so a sentinel that is still near the screen loads again.
  useEffect(() => {
    const el = sentinel.current;
    if (!el || !hasMore || failed) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) void loadNext();
      },
      { rootMargin: "0px 0px 1400px 0px" },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [hasMore, failed, chunks.length, loadNext]);

  const Wrapper = as;
  const spanAll = as === "li" ? "" : "col-span-full";

  return (
    <>
      {chunks.map((c) => (
        <Fragment key={c.page}>{c.nodes}</Fragment>
      ))}
      {hasMore ? (
        <Wrapper
          className={`${spanAll} flex min-h-14 items-center justify-center py-4`}
          ref={(el: HTMLElement | null) => {
            sentinel.current = el;
          }}
        >
          {failed ? (
            <button
              className="cursor-pointer rounded-full border border-sf-line px-5 py-2 text-sm font-medium text-sf-ink transition-colors hover:border-sf-ink-soft"
              onClick={() => void loadNext()}
              type="button"
            >
              Could not load more. Try again
            </button>
          ) : loading ? (
            <span aria-label="Loading more products" className="h-6 w-6 animate-spin rounded-full border-2 border-sf-line border-t-sf-ink-soft" role="status" />
          ) : null}
          <noscript>
            <a className="text-sm font-medium text-sf-ink underline" href={fallbackHref}>
              Load more
            </a>
          </noscript>
        </Wrapper>
      ) : null}
    </>
  );
}
