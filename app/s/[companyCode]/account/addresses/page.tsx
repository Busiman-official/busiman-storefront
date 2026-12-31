import type { Metadata } from "next";
import { AccountShell } from "@/components/account/AccountShell";
import { AddressesPanel } from "@/components/account/AddressesPanel";

export const metadata: Metadata = {
  title: "Saved addresses",
  robots: { index: false, follow: false },
};

export default async function Page({ params }: { params: Promise<{ companyCode: string }> }) {
  const { companyCode } = await params;
  return (
    <AccountShell companyCode={companyCode} reason="Sign in to manage your saved addresses." title="Saved addresses">
      {() => <AddressesPanel />}
    </AccountShell>
  );
}