"use server";

import type { ReactNode } from "react";
import { fetchCatalog, fetchSearch, fetchSiteConfig, type CatalogSort, type StorefrontProduct } from "@/lib/api";
import { ClassicCard, MinimalRow, ModernCard, SearchCard } from "@/components/templates/cards";
import { parseSort } from "@/lib/search-filters";

/**
 * Server actions behind the storefront's infinite scroll. Each returns the NEXT page of products
 * already rendered with the same card the first page used, plus whether another page exists. They
 * only read the public catalog (the same data the page itself shows), so no auth is involved.
 */
export interface LoadMoreResult {
  nodes: ReactNode;
  hasMore: boolean;
}

const MAX_PAGE = 500;

function cleanPage(page: number): number {
  const n = Math.floor(Number(page));
  return Number.isFinite(n) ? Math.min(Math.max(n, 1), MAX_PAGE) : 1;
}

function cleanSort(sort: string | undefined): CatalogSort | undefined {
  return parseSort(sort);
}

export interface CatalogLoadArgs {
  companyCode: string;
  template: "classic" | "modern" | "minimal";
  category?: string;
  sort?: string;
}

export async function loadMoreCatalog(args: CatalogLoadArgs, page: number): Promise<LoadMoreResult> {
  const [site, catalog] = await Promise.all([
    fetchSiteConfig(args.companyCode),
    fetchCatalog(args.companyCode, cleanPage(page), { category: args.category, sort: cleanSort(args.sort) }),
  ]);
  if (!site) return { nodes: null, hasMore: false };
  const accent = site.siteDetails.accentColor || "#2563EB";
  const currency = site.siteDetails.currency;
  const common = (item: StorefrontProduct) => ({ item, companyCode: args.companyCode, accent, currency });

  const nodes = catalog.items.map((item) => {
    if (args.template === "minimal") return <MinimalRow key={item.slug} {...common(item)} />;
    if (args.template === "modern") return <ModernCard key={item.slug} {...common(item)} />;
    return <ClassicCard key={item.slug} {...common(item)} />;
  });
  return { nodes, hasMore: catalog.hasMore };
}

export interface SearchLoadArgs {
  companyCode: string;
  q: string;
  homeHref: string;
  category?: string;
  sort?: string;
  inStockOnly?: boolean;
  minPrice?: number;
  maxPrice?: number;
  minRating?: number;
  minDiscount?: number;
}

export async function loadMoreSearch(args: SearchLoadArgs, page: number): Promise<LoadMoreResult> {
  // homeHref is only used to build product links, so keep it to a local path.
  const homeHref = args.homeHref.startsWith("/") && !args.homeHref.startsWith("//") ? args.homeHref : `/s/${args.companyCode}`;
  const [site, results] = await Promise.all([
    fetchSiteConfig(args.companyCode),
    fetchSearch(args.companyCode, args.q, cleanPage(page), {
      category: args.category,
      sort: cleanSort(args.sort),
      inStockOnly: args.inStockOnly,
      minPrice: args.minPrice,
      maxPrice: args.maxPrice,
      minRating: args.minRating,
      minDiscount: args.minDiscount,
    }),
  ]);
  if (!site) return { nodes: null, hasMore: false };
  const accent = site.siteDetails.accentColor || "#2563EB";
  const currency = site.siteDetails.currency;
  const nodes = results.items.map((item) => (
    <SearchCard accent={accent} companyCode={args.companyCode} currency={currency} homeHref={homeHref} item={item} key={item.slug} />
  ));
  return { nodes, hasMore: results.hasMore };
}
