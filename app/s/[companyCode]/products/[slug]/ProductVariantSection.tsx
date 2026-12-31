"use client";

/**
 * The product page's main block. Owns which option (size, colour…) is picked, so the photos, price,
 * stock note, buy buttons and details all follow the choice together. Two columns on a wide screen:
 * the photos stay in view on the left while the buying column scrolls on the right; on a phone it is
 * one column with a bar of price + Add to cart + Buy now pinned to the bottom of the screen the whole time.
 * A product with a single option shows no picker.
 */
import { useState } from "react";
import { WishlistHeart } from "@/components/account/WishlistHeart";
import { DeliveryCheck } from "@/components/DeliveryCheck";
import { MarkdownContent } from "@/components/MarkdownContent";
import { PdpAddToCart } from "@/components/PdpAddToCart";
import { AskOnWhatsApp } from "@/components/pdp/AskOnWhatsApp";
import { PdpAccordion } from "@/components/pdp/PdpAccordion";
import { PdpServices, type PdpService } from "@/components/pdp/PdpServices";
import { ShareMenu } from "@/components/pdp/ShareMenu";
import { RatingLine } from "@/components/reviews/Stars";
import { StickyBuyBar } from "@/components/pdp/StickyBuyBar";
import { formatPrice } from "@/lib/format";
import type { StorefrontProductDetail, StorefrontProductVariant } from "@/lib/api";
import { ProductGallery } from "./ProductGallery";

const BUY_ID = "pdp-buy";
/** At or below this many units the page says "Only N left". The server only sends the exact number
 * when it is small (it caps anything larger), so this never states a made-up stock level. */
const LOW_STOCK_AT = 5;

const BADGES: Record<NonNullable<StorefrontProductVariant["badge"]>, { label: string; className: string }> = {
  new: { label: "New", className: "bg-sf-accent-deep text-white" },
  bestseller: { label: "Bestseller", className: "bg-sf-accent text-sf-on-accent" },
  sale: { label: "Sale", className: "bg-red-700 text-white" },
};

export function ProductVariantSection({
  companyCode,
  product,
  accent,
  currency,
  storeName,
  whatsappNumber,
  services,
  policyBase,
}: {
  companyCode: string;
  product: StorefrontProductDetail;
  accent: string;
  currency: string;
  storeName: string;
  whatsappNumber?: string;
  services: PdpService[];
  /** Where the shipping and returns pages live (`/s/{code}` publicly, `/s/{code}/admin` in the editor). */
  policyBase: string;
}) {
  const variants = product.variants;
  const hasChoice = variants.length > 1;
  const [selectedId, setSelectedId] = useState(() => variants.find((v) => v.isDefault)?.variantId ?? variants[0]?.variantId);
  const selected = variants.find((v) => v.variantId === selectedId) ?? variants[0];

  // Falls back to the top-level product fields when there's no variant data at all (shouldn't
  // happen once this feature is live, but keeps the page from breaking on stale/odd data).
  const price = selected?.price ?? product.price;
  const mrp = selected?.mrp ?? product.mrp;
  const discountPercent = selected?.discountPercent ?? product.discountPercent;
  const badge = selected?.badge ?? product.badge;
  const inStock = selected?.inStock ?? product.inStock;
  const notAvailableOnline = selected?.notAvailableOnline ?? product.notAvailableOnline ?? false;
  const maxQuantity = selected ? selected.maxQuantity ?? null : product.maxQuantity ?? null;
  const media = selected?.media ?? product.media;
  const about = selected?.about ?? product.about;
  const specs = selected?.specs ?? product.specs;
  const image = media.find((m) => m.type === "image")?.url ?? null;

  const hasSaving = discountPercent != null && mrp != null && price != null && mrp > price;
  const lowStock = inStock && maxQuantity != null && maxQuantity > 0 && maxQuantity <= LOW_STOCK_AT;
  const badgeStyle = badge ? BADGES[badge] : null;

  return (
    <>
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,30rem)] lg:items-start lg:gap-14">
        <div className="lg:sticky lg:top-28 lg:self-start">
          <ProductGallery alt={product.name} key={selected?.variantId ?? "default"} media={media} />
        </div>

        <div className="min-w-0 space-y-7">
          <div className="space-y-4">
            <div className="flex items-start justify-between gap-4">
              <h1 className="font-heading text-2xl font-semibold leading-tight text-sf-ink sm:text-3xl">{product.name}</h1>
              <div className="flex flex-none items-center gap-2">
                <WishlistHeart className="!h-10 !w-10 !rounded-none border border-sf-line !shadow-none" name={product.name} slug={product.slug} />
                <ShareMenu name={product.name} />
              </div>
            </div>

            <RatingLine average={product.ratingAverage} count={product.ratingCount} href="#reviews" size={16} />

            <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">
              {badgeStyle ? <span className={`px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider ${badgeStyle.className}`}>{badgeStyle.label}</span> : null}
              {inStock ? (
                lowStock ? (
                  <span className="flex items-center gap-2 font-medium text-amber-800">
                    <span aria-hidden="true" className="h-2 w-2 rounded-full bg-amber-500" />
                    Only {maxQuantity} left
                  </span>
                ) : (
                  <span className="flex items-center gap-2 font-medium text-green-800">
                    <span aria-hidden="true" className="h-2 w-2 rounded-full bg-green-600" />
                    In stock
                  </span>
                )
              ) : (
                <span className="flex items-center gap-2 font-medium text-red-800">
                  <span aria-hidden="true" className="h-2 w-2 rounded-full bg-red-600" />
                  {notAvailableOnline ? "Not available online" : "Out of stock"}
                </span>
              )}
            </div>
          </div>

          {price != null ? (
            <div className="space-y-1">
              <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                <p className="sf-price text-3xl font-semibold text-sf-ink">{formatPrice(price, currency)}</p>
                {hasSaving ? (
                  <>
                    <p className="sf-price text-base text-sf-ink-soft line-through">{formatPrice(mrp, currency)}</p>
                    <span className="text-sm font-semibold text-green-700">{discountPercent}% off</span>
                  </>
                ) : null}
              </div>
              {hasSaving ? <p className="sf-price text-sm text-green-700">You save {formatPrice(mrp - price, currency)}</p> : null}
            </div>
          ) : (
            <p className="text-base text-sf-ink-soft">Ask the store for the price.</p>
          )}

          {hasChoice ? (
            <div className="space-y-3" role="group" aria-label="Choose an option">
              <p className="text-sm text-sf-ink-soft">
                Option: <span className="font-semibold text-sf-ink">{selected?.name}</span>
              </p>
              <div className="flex flex-wrap gap-2.5">
                {variants.map((v) => {
                  const isSelected = v.variantId === selected?.variantId;
                  return (
                    <button
                      aria-pressed={isSelected}
                      className={`min-w-14 cursor-pointer border px-4 py-2.5 text-sm transition-colors disabled:cursor-not-allowed disabled:text-sf-ink-soft disabled:line-through disabled:opacity-50 ${
                        isSelected ? "border-sf-ink font-semibold text-sf-ink shadow-[0_0_0_1px_var(--sf-ink)]" : "border-sf-line text-sf-ink hover:border-sf-ink-soft"
                      }`}
                      disabled={!v.inStock}
                      key={v.variantId}
                      onClick={() => setSelectedId(v.variantId)}
                      title={!v.inStock ? (v.notAvailableOnline ? "Not available online" : "Out of stock") : undefined}
                      type="button"
                    >
                      {v.name}
                    </button>
                  );
                })}
              </div>
            </div>
          ) : null}

          <div className="space-y-3" id={BUY_ID}>
            <PdpAddToCart
              accent={accent}
              companyCode={companyCode}
              image={image}
              inStock={inStock}
              maxQuantity={maxQuantity}
              name={product.name}
              notAvailableOnline={notAvailableOnline}
              price={price}
              slug={product.slug}
              variantId={selected?.variantId}
              variantName={hasChoice ? selected?.name : undefined}
            />
            {whatsappNumber ? <AskOnWhatsApp outOfStock={!inStock} productName={product.name} storeName={storeName} whatsappNumber={whatsappNumber} /> : null}
          </div>

          {price != null ? (
            <div className="border-t border-sf-line pt-6">
              <DeliveryCheck companyCode={companyCode} currency={currency} slug={product.slug} subtotal={price} variantId={selected?.variantId} />
            </div>
          ) : null}

          <div className="border-t border-sf-line pt-6">
            <PdpServices items={services} />
          </div>

          <div>
            {about || product.description ? (
              <PdpAccordion defaultOpen title="Description">
                {about ? <MarkdownContent className="text-sm text-sf-ink-soft" text={about} /> : <p className="whitespace-pre-line text-sm leading-relaxed text-sf-ink-soft">{product.description}</p>}
              </PdpAccordion>
            ) : null}
            {specs.length > 0 ? (
              <PdpAccordion defaultOpen title="Product details">
                <dl className="divide-y divide-sf-line border border-sf-line">
                  {specs.map((spec, i) => (
                    <div className="grid grid-cols-[minmax(0,40%)_1fr] gap-3 px-4 py-3 text-sm even:bg-sf-bg/60" key={`${spec.label}-${i}`}>
                      <dt className="text-sf-ink-soft">{spec.label}</dt>
                      <dd className="font-medium text-sf-ink">{spec.value}</dd>
                    </div>
                  ))}
                </dl>
              </PdpAccordion>
            ) : null}
            <PdpAccordion title="Delivery and returns">
              <div className="space-y-3 text-sm leading-relaxed text-sf-ink-soft">
                <p>The delivery charge for your pincode is shown above, and again at checkout before you pay.</p>
                <p className="flex flex-wrap gap-x-5 gap-y-1">
                  <a className="font-medium text-sf-ink underline underline-offset-4" href={`${policyBase}/policies/shipping`}>
                    Shipping information
                  </a>
                  <a className="font-medium text-sf-ink underline underline-offset-4" href={`${policyBase}/policies/returns`}>
                    Returns and refunds
                  </a>
                </p>
              </div>
            </PdpAccordion>
          </div>
        </div>
      </div>

      {price != null && inStock ? (
        <StickyBuyBar
          currency={currency}
          discountPercent={hasSaving ? discountPercent : null}
          image={image}
          mrp={hasSaving ? mrp : null}
          name={product.name}
          price={price}
          slug={product.slug}
          variantId={selected?.variantId}
          variantName={hasChoice ? selected?.name : undefined}
          companyCode={companyCode}
        />
      ) : null}
    </>
  );
}
