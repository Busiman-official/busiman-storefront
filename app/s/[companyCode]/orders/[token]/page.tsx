import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { fetchOrderStatus, fetchSiteConfig } from "@/lib/api";
import { ClearCartOnPaid } from "./ClearCartOnPaid";
import { OrderStatusBody } from "./OrderStatusBody";

export const metadata: Metadata = {
  title: "Order status",
  robots: { index: false, follow: false },
};

export default async function OrderStatusPage({
  params,
  searchParams,
}: {
  params: Promise<{ companyCode: string; token: string }>;
  searchParams: Promise<{ paid?: string }>;
}) {
  const { companyCode, token } = await params;
  const { paid } = await searchParams;
  const [site, order] = await Promise.all([fetchSiteConfig(companyCode), fetchOrderStatus(companyCode, token)]);
  if (!site || !order) notFound();

  return (
    <>
      <ClearCartOnPaid paid={paid === "1"} />
      <OrderStatusBody companyCode={companyCode} order={order} site={site} />
    </>
  );
}
