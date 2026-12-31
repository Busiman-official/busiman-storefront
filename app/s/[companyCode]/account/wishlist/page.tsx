import type { Metadata } from "next";
import { AccountShell } from "@/components/account/AccountShell";
import { WishlistPanel } from "@/components/account/WishlistPanel";

export const metadata: Metadata = {
  title: "My favourites",
  robots: { index: false, follow: false },
};

export default async function Page({ params }: { params: Promise<{ companyCode: string }> }) {
  const { companyCode } = await params;
  return (
    <AccountShell companyCode={companyCode} reason="Sign in to see the products you saved." title="My favourites">
      {({ accent, currency }) => <WishlistPanel accent={accent} currency={currency} />}
    </AccountShell>
  );
}