import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { fetchSiteConfig } from "@/lib/api";
import { NavbarFromSite } from "@/components/templates/shared";
import { CheckoutBody } from "./CheckoutBody";

export const metadata: Metadata = {
  title: "Checkout",
  robots: { index: false, follow: false },
};

export default async function CheckoutPage({
  params,
  searchParams,
}: {
  params: Promise<{ companyCode: string }>;
  searchParams: Promise<{ payment?: string }>;
}) {
  const { companyCode } = await params;
  const { payment } = await searchParams;
  const site = await fetchSiteConfig(companyCode);
  if (!site) notFound();

  return (
    <>
      <NavbarFromSite companyCode={companyCode} site={site} />
      <CheckoutBody
        accent={site.siteDetails.accentColor || "#2563EB"}
        codEnabled={Boolean(site.siteDetails.codEnabled)}
        onlineAvailable={site.onlinePaymentsAvailable !== false}
        codExtraFee={site.siteDetails.codExtraFee ?? 0}
        codMaxOrderValue={site.siteDetails.codMaxOrderValue}
        companyCode={companyCode}
        currency={site.siteDetails.currency}
        requiresPincode={site.siteDetails.deliveryMode === "banded"}
        storeName={site.siteDetails.storeName}
        paymentCancelled={payment === "cancelled"}
      />
    </>
  );
}
