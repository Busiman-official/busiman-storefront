import { loadMoreCatalog } from "@/actions/load-more";
import { CartBadge } from "@/components/CartBadge";
import { InfiniteLoader } from "@/components/InfiniteLoader";
import { EditableText } from "@/components/admin/EditableText";
import { MinimalRow } from "./cards";
import { CatalogFilterBar, StoreFooter, type TemplateProps } from "./shared";

/** Minimal — a dense, text-forward row list with small thumbnails. No hero, no large photography;
 * built for a catalog-heavy store (hardware, wholesale, grocery) where a shopper is scanning many
 * items by name and price rather than browsing imagery. */
export function MinimalTemplate({ companyCode, site, catalog, categories, activeCategory, activeSort }: TemplateProps) {
  const { siteDetails } = site;
  const accent = siteDetails.accentColor || "#2563EB";

  const nextPageParams = new URLSearchParams({ page: String(catalog.page + 1) });
  if (activeCategory) nextPageParams.set("category", activeCategory);
  if (activeSort !== "name") nextPageParams.set("sort", activeSort);

  return (
    <>
      <header className="border-b border-sf-line" id="section-navbar">
        <div className="mx-auto flex max-w-2xl items-center gap-3 px-4 py-3">
          <EditableText as="h1" className="flex-1 text-base font-semibold text-sf-ink" companyCode={companyCode} field="storeName" value={siteDetails.storeName} />
          <CartBadge companyCode={companyCode} currency={siteDetails.currency} />
        </div>
      </header>

      <main className="mx-auto w-full max-w-2xl flex-1 px-4 py-4 space-y-4" id="section-products">
        <EditableText
          as="p"
          className="text-xs text-sf-ink-soft"
          companyCode={companyCode}
          field="aboutText"
          multiline
          placeholder="Tell shoppers what you sell"
          value={siteDetails.aboutText ?? ""}
        />

        <CatalogFilterBar
          activeCategory={activeCategory}
          activeSort={activeSort}
          basePath={`/s/${companyCode}`}
          categories={categories}
        />

        {catalog.items.length === 0 ? (
          <div className="rounded-md border border-sf-line p-6 text-center text-sm text-sf-ink-soft">
            No products are listed here yet. Check back soon.
          </div>
        ) : (
          <ul className="divide-y divide-sf-line border-y border-sf-line">
            {catalog.items.map((item) => (
              <MinimalRow accent={accent} companyCode={companyCode} currency={siteDetails.currency} item={item} key={item.slug} />
            ))}
            {catalog.hasMore ? (
              <InfiniteLoader
                action={loadMoreCatalog.bind(null, { companyCode, template: "minimal", category: activeCategory, sort: activeSort })}
                as="li"
                fallbackHref={`/s/${companyCode}?${nextPageParams.toString()}`}
                startPage={catalog.page}
              />
            ) : null}
          </ul>
        )}
      </main>

      <StoreFooter companyCode={companyCode} site={site} />
    </>
  );
}
