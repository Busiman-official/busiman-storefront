"use client";

/**
 * Store-wide facts the header needs on every page (the category list). The layout fetches them once
 * per request on the server and hands them down here, so the header renders complete in the first
 * HTML on public pages and the admin editor's client views alike, without every page passing them in.
 */
import { createContext, useContext, type ReactNode } from "react";

const CategoriesContext = createContext<string[]>([]);

export function StoreChromeProvider({ categories, children }: { categories: string[]; children: ReactNode }) {
  return <CategoriesContext.Provider value={categories}>{children}</CategoriesContext.Provider>;
}

export function useStoreCategories(): string[] {
  return useContext(CategoriesContext);
}
