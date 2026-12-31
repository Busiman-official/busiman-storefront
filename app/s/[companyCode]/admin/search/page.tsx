import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { fetchCategories, fetchSearch, fetchStorefrontAdminDraft, type CatalogSort } from "@/lib/api";
import { requireAdminAuth } from "@/lib/adminAuth";
import { AdminLoginGate } from "@/components/admin/AdminLoginGate";
import { AdminSearchView } from "./AdminSearchView";
import { parseMinDiscount, parseMinRating, VALID_SORTS } from "@/lib/search-filters";

export const metadata: Metadata = { title: "Admin", robots: { index: false, follow: false } };

export default async function AdminSearchPage({
  params,
  searchParams,
}: {
  params: Promise<{ companyCode: string }>;
  searchParams: Promise<{ q?: string; page?: string; category?: string; sort?: string; inStockOnly?: string; minPrice?: string; maxPrice?: string; minRating?: string; minDiscount?: string }>;
}) {
  const { companyCode } = await params;
  const auth = await requireAdminAuth(companyCode);
  if (!auth) notFound();
  if (!auth.authenticated) return <AdminLoginGate companyCode={companyCode} siteDetails={auth.site.siteDetails} />;

  const { q = "", page: pageParam, category, sort: sortParam, inStockOnly: inStockParam, minPrice: minPriceParam, maxPrice: maxPriceParam, minRating: minRatingParam, minDiscount: minDiscountParam } =
    await searchParams;
  const page = Math.max(1, Number(pageParam) || 1);
  const sort: CatalogSort | undefined = sortParam && VALID_SORTS.includes(sortParam as CatalogSort) ? (sortParam as CatalogSort) : undefined;
  const inStockOnly = inStockParam === "true";
  const minPrice = minPriceParam ? Number(minPriceParam) : undefined;
  const maxPrice = maxPriceParam ? Number(maxPriceParam) : undefined;
  const minRating = parseMinRating(minRatingParam);
  const minDiscount = parseMinDiscount(minDiscountParam);

  const { site, token } = auth;
  const [draft, results, categories] = await Promise.all([
    fetchStorefrontAdminDraft(companyCode, token),
    fetchSearch(companyCode, q, page, { category, sort, inStockOnly, minPrice, maxPrice, minRating, minDiscount }),
    fetchCategories(companyCode),
  ]);

  return (
    <AdminSearchView
      category={category}
      categories={categories}
      companyCode={companyCode}
      inStockOnly={inStockOnly}
      initialHasDraft={draft?.hasDraft ?? false}
      initialSiteDetails={draft?.siteDetails ?? site.siteDetails}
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
