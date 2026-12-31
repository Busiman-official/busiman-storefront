/**
 * "You may also like" — a grid of products below the categories row. It uses the same
 * card as the store's home page (photo, name, price, heart, Add to cart), so a product looks and
 * behaves the same wherever a shopper meets it. Server Component.
 */
import { ClassicCard } from "@/components/templates/cards";
import type { StorefrontProduct } from "@/lib/api";

export function RelatedProducts({
  companyCode,
  products,
  accent,
  currency,
}: {
  companyCode: string;
  products: StorefrontProduct[];
  accent: string;
  currency: string;
}) {
  if (!products.length) return null;

  return (
    <section aria-labelledby="related-heading" className="mt-16 max-w-full">
      <h2 className="font-heading text-xl font-semibold text-sf-ink sm:text-2xl" id="related-heading">
        You may also like
      </h2>
      <div className="mt-5 grid grid-cols-2 gap-x-4 gap-y-10 sm:grid-cols-3 sm:gap-x-6 lg:grid-cols-4">
        {products.map((item) => (
          <ClassicCard accent={accent} companyCode={companyCode} currency={currency} item={item} key={item.slug} />
        ))}
      </div>
    </section>
  );
}
