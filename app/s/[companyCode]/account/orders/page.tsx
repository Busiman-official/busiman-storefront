import type { Metadata } from "next";
import { AccountShell } from "@/components/account/AccountShell";
import { OrdersPanel } from "@/components/account/OrdersPanel";

export const metadata: Metadata = {
  title: "My orders",
  robots: { index: false, follow: false },
};

export default async function Page({ params }: { params: Promise<{ companyCode: string }> }) {
  const { companyCode } = await params;
  return (
    <AccountShell companyCode={companyCode} reason="Sign in to see and track your orders." title="My orders">
      {() => <OrdersPanel />}
    </AccountShell>
  );
}