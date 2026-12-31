import type { Metadata } from "next";
import { AccountShell } from "@/components/account/AccountShell";
import { ProfilePanel } from "@/components/account/ProfilePanel";

export const metadata: Metadata = {
  title: "My account",
  robots: { index: false, follow: false },
};

export default async function Page({ params }: { params: Promise<{ companyCode: string }> }) {
  const { companyCode } = await params;
  return (
    <AccountShell companyCode={companyCode} reason="Sign in to see and manage your account." title="My account">
      {() => <ProfilePanel />}
    </AccountShell>
  );
}