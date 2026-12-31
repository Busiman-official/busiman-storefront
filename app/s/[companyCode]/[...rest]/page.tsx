import { notFound } from "next/navigation";

/**
 * Any address under a store that has no page of its own. Without this, Next hands an unknown address to
 * the app's root "Store not found" page, which tells a shopper at a perfectly good store that the store
 * is missing. Real pages always win over this catch-all; only unmatched addresses land here.
 */
export default function StoreUnknownPage() {
  notFound();
}
