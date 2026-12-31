/**
 * The product page's actual content (breadcrumb, gallery, name/price/buy buttons, details, related and
 * recently viewed products, footer, JSON-LD) — extracted out of page.tsx so the admin mirror route
 * (admin/products/[slug]/page.tsx) can render the identical markup without duplicating it. Stays a
 * Server Component (it loads the reviews and categories itself); the admin route is the one that wraps this in AdminShell/EditModeProvider,
 * same split used for the home page's templates.
 */
import Link from "next/link";
import { CategoryRail } from "@/components/CategoryRail";
import { RecentlyViewed } from "@/components/pdp/RecentlyViewed";
import type { PdpService } from "@/components/pdp/PdpServices";
import { ReviewsSection } from "@/components/reviews/ReviewsSection";
import { NavbarFromSite, StoreFooter, WhatsAppFloatButton, deliveryPromise } from "@/components/templates/shared";
import { fetchCategories, fetchCategoryImages, fetchReviews, type StorefrontProductDetail, type StorefrontSite } from "@/lib/api";
import { safeJsonLd } from "@/lib/json-ld";
import { ProductVariantSection } from "./ProductVariantSection";
import { RelatedProducts } from "./RelatedProducts";

export async function ProductPageBody({
  companyCode,
  site,
  product,
  homeHref,
}: {
  companyCode: string;
  site: StorefrontSite;
  product: StorefrontProductDetail;
  /** `/s/{companyCode}` on the public page, `/s/{companyCode}/admin` inside the editor — the one
   * link on this page AdminNavGuard can't rewrite ahead of time since it's the breadcrumb's own
   * href, not a click it's intercepting after the fact (both are fine either way, this just avoids
   * a visible redirect hop). */
  homeHref: string;
}) {
  const { siteDetails } = site;
  // The reviews, and the categories row under them. None of these may stop the product page from showing.
  const [reviews, categories, categoryImages] = await Promise.all([
    fetchReviews(companyCode, product.slug),
    fetchCategories(companyCode).catch(() => [] as string[]),
    fetchCategoryImages(companyCode).catch(() => ({}) as Record<string, string>),
  ]);
  const accent = siteDetails.accentColor || "#2563EB";
  const productImages = product.media.filter((m) => m.type === "image").map((m) => m.url);
  const buyable = product.price != null && product.inStock;

  // Each line comes from what the store has set: its delivery charge, cash on delivery, its returns page.
  const services: PdpService[] = [{ icon: "truck", text: deliveryPromise(siteDetails) }];
  if (siteDetails.codEnabled) services.push({ icon: "cash", text: "Cash on delivery available" });
  services.push({ icon: "shield", text: "Secure checkout" });
  services.push({ icon: "return", text: "Returns and refunds policy", href: `${homeHref}/policies/returns` });

  const productJsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    description: product.description || undefined,
    category: product.category || undefined,
    image: productImages,
    offers:
      product.price != null
        ? { "@type": "Offer", price: product.price, priceCurrency: siteDetails.currency, availability: product.inStock ? "https://schema.org/InStock" : "https://schema.org/OutOfStock" }
        : undefined,
    aggregateRating: product.ratingAverage != null && product.ratingCount ? { "@type": "AggregateRating", ratingValue: product.ratingAverage, reviewCount: product.ratingCount } : undefined,
  };

  const categoryHref = product.category ? `${homeHref}/search?category=${encodeURIComponent(product.category)}` : null;

  // Mirrors the visible breadcrumb nav below exactly — search engines use this to render a
  // breadcrumb trail directly in results instead of a bare URL.
  const trail: Array<{ "@type": "ListItem"; position: number; name: string; item?: string }> = [
    { "@type": "ListItem", position: 1, name: siteDetails.storeName, item: homeHref },
  ];
  if (product.category && categoryHref) trail.push({ "@type": "ListItem", position: trail.length + 1, name: product.category, item: categoryHref });
  trail.push({ "@type": "ListItem", position: trail.length + 1, name: product.name });
  const breadcrumbJsonLd = { "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: trail };

  return (
    <>
      <NavbarFromSite companyCode={companyCode} site={site} />

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:py-8" id="section-page-content">
        <nav aria-label="Breadcrumb" className="mb-6 flex min-w-0 items-center gap-2 text-xs text-sf-ink-soft">
          <Link className="flex-none hover:text-sf-ink hover:underline" href={homeHref}>
            {siteDetails.storeName}
          </Link>
          {product.category && categoryHref ? (
            <>
              <span aria-hidden="true">/</span>
              <Link className="flex-none hover:text-sf-ink hover:underline" href={categoryHref}>
                {product.category}
              </Link>
            </>
          ) : null}
          <span aria-hidden="true">/</span>
          <span aria-current="page" className="truncate text-sf-ink">
            {product.name}
          </span>
        </nav>

        <ProductVariantSection
          accent={accent}
          companyCode={companyCode}
          currency={siteDetails.currency}
          policyBase={homeHref}
          product={product}
          services={services}
          storeName={siteDetails.storeName}
          whatsappNumber={siteDetails.whatsappNumber}
        />

        <ReviewsSection companyCode={companyCode} initial={reviews} slug={product.slug} storeName={siteDetails.storeName} />

        {categories.length > 0 ? (
          <section aria-labelledby="categories-heading" className="mt-16">
            <h2 className="font-heading text-xl font-semibold text-sf-ink sm:text-2xl" id="categories-heading">
              Shop by category
            </h2>
            <div className="mt-5">
              <CategoryRail accent={accent} categories={categories} companyCode={companyCode} images={categoryImages} />
            </div>
          </section>
        ) : null}

        <RelatedProducts accent={accent} companyCode={companyCode} currency={siteDetails.currency} products={product.related} />

        <RecentlyViewed
          companyCode={companyCode}
          currency={siteDetails.currency}
          current={{
            slug: product.slug,
            name: product.name,
            image: productImages[0] ?? null,
            price: product.price,
            mrp: product.mrp,
            discountPercent: product.discountPercent,
          }}
        />
      </main>

      <StoreFooter companyCode={companyCode} site={site} />
      {/* Room for the bar pinned to the bottom of a phone screen, so it never hides the footer. */}
      {buyable ? <div aria-hidden="true" className="h-20 lg:hidden" /> : null}
      <WhatsAppFloatButton raised={buyable} storeName={siteDetails.storeName} whatsappNumber={siteDetails.whatsappNumber} />

      {/* Structured data for search engines (Google Shopping/rich results) — not visible to shoppers. */}
      <script dangerouslySetInnerHTML={{ __html: safeJsonLd(productJsonLd) }} type="application/ld+json" />
      <script dangerouslySetInnerHTML={{ __html: safeJsonLd(breadcrumbJsonLd) }} type="application/ld+json" />
    </>
  );
}
