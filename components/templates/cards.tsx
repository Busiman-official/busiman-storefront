import Image from "next/image";
import Link from "next/link";
import { AddToCartButton } from "@/components/AddToCartButton";
import type { StorefrontProduct } from "@/lib/api";
import { ProductBadgeRibbon, ProductPriceLine } from "./shared";

/**
 * Product cards shared between the first server-rendered page and the pages the infinite scroll
 * appends later (see actions/load-more.tsx). They live in one place so a product looks identical
 * whether it arrived with the page or while the shopper was scrolling.
 */
interface CardProps {
  item: StorefrontProduct;
  companyCode: string;
  accent: string;
  currency: string;
}

const BADGE_LABELS: Record<string, string> = { new: "New", bestseller: "Bestseller", sale: "Sale" };

export function ClassicCard({ item, companyCode, accent, currency }: CardProps) {
  return (
    <div className="group cursor-pointer space-y-2 rounded-2xl border border-sf-line bg-sf-surface p-2 shadow-sm transition-shadow hover:shadow-md">
      <Link className="block" href={`/s/${companyCode}/products/${item.slug}`}>
        <div className="relative aspect-square overflow-hidden rounded-xl bg-sf-bg">
          {item.image ? (
            <Image
              alt={item.name}
              className="object-cover transition-transform duration-300 group-hover:scale-105"
              fill
              sizes="(max-width: 640px) 50vw, 25vw"
              src={item.image}
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center text-xs text-sf-ink-soft">No image</div>
          )}
          {item.category ? (
            <span className="absolute left-2 top-2 rounded-full bg-sf-surface/90 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-sf-ink-soft">
              {item.category}
            </span>
          ) : null}
          {item.badge ? <ProductBadgeRibbon badge={item.badge} /> : null}
          {!item.inStock ? (
            <span className="absolute right-2 top-2 rounded-full bg-sf-surface/90 px-2 py-0.5 text-[11px] font-medium text-sf-ink-soft">
              {item.notAvailableOnline ? "Not available online" : "Out of stock"}
            </span>
          ) : null}
        </div>
        <div className="mt-2 min-h-10 space-y-0.5 px-1">
          <p className="line-clamp-2 text-sm font-medium text-sf-ink">{item.name}</p>
          {item.price != null ? (
            <ProductPriceLine accent={accent} currency={currency} item={item} size="base" />
          ) : (
            <p className="text-xs text-sf-ink-soft">Price on request</p>
          )}
        </div>
      </Link>
      <div className="px-1 pb-1">
        {item.price != null ? (
          <AddToCartButton accent={accent} companyCode={companyCode} product={item} />
        ) : (
          <Link
            className="block cursor-pointer rounded-full border border-sf-line py-2 text-center text-xs font-semibold text-sf-ink transition-colors hover:border-sf-ink-soft"
            href={`/s/${companyCode}/products/${item.slug}`}
          >
            View details
          </Link>
        )}
      </div>
    </div>
  );
}

export function ModernCard({ item, companyCode, accent, currency }: CardProps) {
  return (
    <div className="space-y-2">
      <div className="relative aspect-square overflow-hidden rounded-xl border border-sf-line bg-sf-surface">
        {item.image ? (
          <Image alt={item.name} className="object-cover" fill sizes="(max-width: 640px) 50vw, 33vw" src={item.image} />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-xs text-sf-ink-soft">No image</div>
        )}
        {item.badge ? <ProductBadgeRibbon badge={item.badge} /> : null}
        {!item.inStock ? (
          <span className="absolute left-2 top-2 rounded-full bg-sf-bg/90 px-2 py-0.5 text-[11px] font-medium text-sf-ink-soft">
            {item.notAvailableOnline ? "Not available online" : "Out of stock"}
          </span>
        ) : null}
      </div>
      <p className="text-sm font-medium text-sf-ink">{item.name}</p>
      <ProductPriceLine accent={accent} currency={currency} item={item} />
      {item.price != null ? <AddToCartButton accent={accent} companyCode={companyCode} product={item} /> : null}
    </div>
  );
}

export function MinimalRow({ item, companyCode, accent, currency }: CardProps) {
  return (
    <li className="flex items-center gap-3 py-3">
      <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-md bg-sf-bg">
        {item.image ? <Image alt={item.name} className="object-cover" fill sizes="48px" src={item.image} /> : null}
      </div>
      <div className="min-w-0 flex-1">
        <p className="flex items-center gap-1.5 truncate text-sm text-sf-ink">
          {item.name}
          {item.badge ? (
            <span className="shrink-0 rounded bg-sf-bg px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wide text-sf-ink-soft">
              {BADGE_LABELS[item.badge]}
            </span>
          ) : null}
        </p>
        <ProductPriceLine accent={accent} currency={currency} item={item} />
        {!item.inStock ? <p className="text-[11px] text-sf-ink-soft">{item.notAvailableOnline ? "Not available online" : "Out of stock"}</p> : null}
      </div>
      {item.price != null ? (
        <div className="w-24 shrink-0">
          <AddToCartButton accent={accent} companyCode={companyCode} product={item} />
        </div>
      ) : null}
    </li>
  );
}

export function SearchCard({ item, companyCode, accent, currency, homeHref }: CardProps & { homeHref: string }) {
  return (
    <div className="space-y-2">
      <Link className="block" href={`${homeHref}/products/${item.slug}`}>
        <div className="relative aspect-square overflow-hidden rounded-lg border border-sf-line bg-sf-surface">
          {item.image ? (
            <Image alt={item.name} className="object-cover" fill sizes="(max-width: 640px) 50vw, 33vw" src={item.image} />
          ) : (
            <div className="flex h-full w-full items-center justify-center text-xs text-sf-ink-soft">No image</div>
          )}
          {item.badge ? <ProductBadgeRibbon badge={item.badge} /> : null}
          {!item.inStock ? (
            <span className="absolute right-2 top-2 rounded-full bg-sf-surface/90 px-2 py-0.5 text-[11px] font-medium text-sf-ink-soft">
              {item.notAvailableOnline ? "Not available online" : "Out of stock"}
            </span>
          ) : null}
        </div>
        <div className="mt-2 space-y-0.5">
          <p className="text-sm font-medium text-sf-ink">{item.name}</p>
          <ProductPriceLine accent={accent} currency={currency} item={item} />
        </div>
      </Link>
      {item.price != null ? <AddToCartButton accent={accent} companyCode={companyCode} product={item} /> : null}
    </div>
  );
}
