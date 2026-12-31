import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { fetchCategories, fetchSearch, fetchSiteConfig, type CatalogSort } from "@/lib/api";
import { SearchPageBody } from "./SearchPageBody";
import { parseMinDiscount, parseMinRating, VALID_SORTS } from "@/lib/search-filters";

export const metadata: Metadata = {
  title: "Search",
  robots: { index: false, follow: false },
};

export default async function SearchPage({
  params,
  searchParams,
}: {
  params: Promise<{ companyCode: string }>;
  searchParams: Promise<{ q?: string; page?: string; category?: string; sort?: string; inStockOnly?: string; minPrice?: string; maxPrice?: string; minRating?: string; minDiscount?: string }>;
}) {
  const { companyCode } = await params;
  const { q = "", page: pageParam, category, sort: sortParam, inStockOnly: inStockParam, minPrice: minPriceParam, maxPrice: maxPriceParam, minRating: minRatingParam, minDiscount: minDiscountParam } =
    await searchParams;
  const site = await fetchSiteConfig(companyCode);
  if (!site) notFound();

  const page = Math.max(1, Number(pageParam) || 1);
  const sort: CatalogSort | undefined = sortParam && VALID_SORTS.includes(sortParam as CatalogSort) ? (sortParam as CatalogSort) : undefined;
  const inStockOnly = inStockParam === "true";
  const minPrice = minPriceParam ? Number(minPriceParam) : undefined;
  const maxPrice = maxPriceParam ? Number(maxPriceParam) : undefined;
  const minRating = parseMinRating(minRatingParam);
  const minDiscount = parseMinDiscount(minDiscountParam);

  // This page always shows products — a query filters them, filters alone (e.g. a category tile,
  // or clearing a filter back to "All") browse everything, same as the home page's default view.
  const [results, categories] = await Promise.all([
    fetchSearch(companyCode, q, page, { category, sort, inStockOnly, minPrice, maxPrice, minRating, minDiscount }),
    fetchCategories(companyCode),
  ]);

  return (
    <SearchPageBody
      basePath={`/s/${companyCode}/search`}
      category={category}
      categories={categories}
      companyCode={companyCode}
      homeHref={`/s/${companyCode}`}
      inStockOnly={inStockOnly}
      maxPrice={maxPrice}
      minDiscount={minDiscount}
      minPrice={minPrice}
      minRating={minRating}
      page={page}
      q={q}
      results={results}
      site={site}
      sort={sort}
    />
  );
}
