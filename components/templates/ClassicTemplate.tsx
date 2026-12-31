import Image from "next/image";
import { loadMoreCatalog } from "@/actions/load-more";
import { CategoryRail } from "@/components/CategoryRail";
import { InfiniteLoader } from "@/components/InfiniteLoader";
import { EditableText } from "@/components/admin/EditableText";
import { isToggleOn } from "@/components/admin/sectionManifest";
import { HeroCarousel } from "./HeroCarousel";
import { ClassicCard } from "./cards";
import { NavbarFromSite, StoreFooter, WhatsAppFloatButton, type TemplateProps } from "./shared";

/** Classic — a hero-led storefront above a straightforward square-tile product grid. The safe,
 * familiar default for most general retail: clothing, electronics, gifts — anything where the
 * product photo itself sells the item. */
export function ClassicTemplate({ companyCode, site, catalog, categories, categoryImages, activeCategory, activeSort }: TemplateProps) {
  const { siteDetails } = site;
  const accent = siteDetails.accentColor || "#2563EB";

  const nextPageParams = new URLSearchParams({ page: String(catalog.page + 1) });
  if (activeCategory) nextPageParams.set("category", activeCategory);
  if (activeSort !== "name") nextPageParams.set("sort", activeSort);

  // Off until a merchant turns it on in the admin editor (see EcommerceSite.model.ts's comment).
  const showCategoryRail = isToggleOn("categoryRailEnabled", siteDetails);
  const heroBg = siteDetails.heroBackgroundImage;
  // >= 1, not >= 2: a merchant building a carousel starts with exactly one slide, and that slide's
  // own text toggles (SlideDetailPanel) need to take effect immediately, not only once a second
  // slide exists. Arrows/dots still correctly stay hidden for a single slide — that's HeroCarousel's
  // own `count > 1` guard, a separate concern from whether Carousel owns the text rendering at all.
  // Requiring >= 2 here was a real bug: with exactly one slide, this used to fall through to
  // Classic's OWN hardcoded text block below, which has no show/hide toggles — so turning a slide's
  // heading/description/button off in the sidebar visibly did nothing.
  const heroSlides = siteDetails.heroSlides ?? [];
  const isCarouselHero = siteDetails.heroStyle === "carousel" && heroSlides.length >= 1;

  return (
    <>
      <NavbarFromSite companyCode={companyCode} site={site} />

      <section
        // `z-0` (not just `relative`) is load-bearing: it gives this section its own stacking
        // context, so the `z-10` text/controls inside it (and inside HeroCarousel) stay contained
        // here instead of competing directly with the navbar's own `z-10` sticky header — without
        // it, both are siblings in the SAME stacking context, and DOM order (hero after navbar)
        // made the hero's text paint over the sticky navbar instead of staying behind it.
        className={`relative z-0 overflow-hidden px-4 py-20 text-center sm:py-32 ${isCarouselHero ? "min-h-80 sm:min-h-105" : ""}`}
        id="section-hero"
        style={heroBg || isCarouselHero ? undefined : { background: `color-mix(in srgb, ${accent} 6%, var(--sf-bg))` }}
      >
        {isCarouselHero ? (
          <HeroCarousel
            accent={accent}
            autoplayMs={siteDetails.heroAutoplayMs ?? 5000}
            defaultCtaText={siteDetails.heroCtaText}
            defaultCtaUrl={siteDetails.heroCtaUrl}
            defaultDescription={siteDetails.aboutText}
            defaultHeading={siteDetails.storeName}
            slides={heroSlides}
          />
        ) : heroBg ? (
          <>
            {/* `fill` only needs a positioned ancestor (the section above is `relative`), not a
                fixed height on it — same absolute-inset-0 box the plain <img> this replaced already
                relied on; the section's actual height still comes from its text content/padding. */}
            <Image
              alt=""
              className="object-cover"
              fill
              priority
              sizes="100vw"
              src={heroBg}
              style={{ objectPosition: `${siteDetails.heroImagePositionX ?? 50}% ${siteDetails.heroImagePositionY ?? 50}%` }}
            />
            {/* A fixed, deliberately strong scrim — not tuned per-photo — so the heading/description
                stay readable regardless of what the merchant uploads (a bright beach photo and a
                dark product shot both still pass contrast under the same 45% black). */}
            <div className="absolute inset-0 bg-black/45" />
          </>
        ) : null}
        {/* Carousel renders its own per-slide heading/description/button inside HeroCarousel above
            (it changes as slides rotate, so it can't be this one static block) — rendering this one
            too would duplicate it. */}
        {!isCarouselHero ? (
          <div className={`relative z-10 mx-auto max-w-3xl space-y-6 ${heroBg ? "text-white" : ""}`}>
            <EditableText
              as="h1"
              className={`font-heading text-4xl font-semibold tracking-tight sm:text-6xl ${heroBg ? "text-white" : "text-sf-ink"}`}
              companyCode={companyCode}
              field="storeName"
              value={siteDetails.storeName}
            />
            <EditableText
              as="p"
              className={`text-base sm:text-lg ${heroBg ? "text-white/90" : "text-sf-ink-soft"}`}
              companyCode={companyCode}
              field="aboutText"
              multiline
              placeholder="Tell shoppers what makes your store worth buying from"
              value={siteDetails.aboutText ?? ""}
            />
            <a
              className="inline-block cursor-pointer px-10 py-4 text-xs font-semibold uppercase tracking-[0.14em] text-sf-on-accent transition-[filter] duration-200 hover:brightness-110"
              href={siteDetails.heroCtaUrl || "#catalog"}
              style={{ backgroundColor: accent }}
            >
              {siteDetails.heroCtaText || "Shop now"}
            </a>
          </div>
        ) : null}
      </section>

      <main className="mx-auto flex-1 w-full max-w-6xl px-4 py-12 space-y-10" id="catalog">
        {showCategoryRail && categories.length > 0 ? (
          <div className="space-y-3" id="section-category-rail">
            <h2 className="font-heading text-xl font-semibold text-sf-ink sm:text-2xl">Shop by category</h2>
            <CategoryRail accent={accent} categories={categories} companyCode={companyCode} images={categoryImages} />
          </div>
        ) : null}

        {catalog.items.length === 0 ? (
          <div className="rounded-lg border border-sf-line bg-sf-surface p-8 text-center text-sm text-sf-ink-soft" id="section-products">
            No products are listed here yet. Check back soon.
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-x-4 gap-y-10 sm:grid-cols-3 sm:gap-x-6 lg:grid-cols-4" id="section-products">
            {catalog.items.map((item) => (
              <ClassicCard accent={accent} companyCode={companyCode} currency={siteDetails.currency} item={item} key={item.slug} />
            ))}
            {catalog.hasMore ? (
              <InfiniteLoader
                action={loadMoreCatalog.bind(null, { companyCode, template: "classic", category: activeCategory, sort: activeSort })}
                fallbackHref={`/s/${companyCode}?${nextPageParams.toString()}`}
                startPage={catalog.page}
              />
            ) : null}
          </div>
        )}
      </main>

      <StoreFooter companyCode={companyCode} site={site} />
      <WhatsAppFloatButton storeName={siteDetails.storeName} whatsappNumber={siteDetails.whatsappNumber} />
    </>
  );
}
