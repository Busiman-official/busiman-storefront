import { notFound } from "next/navigation";
import { fetchSiteConfig } from "@/lib/api";
import { NavbarFromSite, StoreFooter } from "@/components/templates/shared";
import { AccountGate } from "./AccountGate";
import { AccountNav } from "./AccountNav";

/** The frame every account page shares: the store's header and footer, the account menu, and the sign-in gate. */
export async function AccountShell({
  companyCode,
  title,
  reason,
  children,
}: {
  companyCode: string;
  title: string;
  reason: string;
  children: (site: { accent: string; currency: string }) => React.ReactNode;
}) {
  const site = await fetchSiteConfig(companyCode);
  if (!site) notFound();
  const accent = site.siteDetails.accentColor || "#2563EB";

  return (
    <>
      <NavbarFromSite companyCode={companyCode} site={site} />
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-10" id="section-page-content">
        <h1 className="mb-8 text-2xl font-semibold text-sf-ink sm:text-3xl">{title}</h1>
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-[14rem_minmax(0,1fr)]">
          <AccountNav companyCode={companyCode} />
          <section>
            <AccountGate reason={reason}>{children({ accent, currency: site.siteDetails.currency })}</AccountGate>
          </section>
        </div>
      </main>
      <StoreFooter companyCode={companyCode} site={site} />
    </>
  );
}
