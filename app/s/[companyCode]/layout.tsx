import { AccountProvider } from "@/components/account/AccountProvider";
import { LoginSheet } from "@/components/account/LoginSheet";
import { CartProvider } from "@/components/CartProvider";
import { CartToast } from "@/components/CartToast";
import { StoreChromeProvider } from "@/components/StoreChrome";
import { fetchCategories, fetchSiteConfig } from "@/lib/api";
import { themeVars } from "@/lib/theme";

export default async function StorefrontSectionLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ companyCode: string }>;
}) {
  const { companyCode } = await params;
  // The header's category row and the store's brand colour. A failure here must never take the page
  // down: no row is better than no page, and no colour just means the default one.
  const [categories, site] = await Promise.all([
    fetchCategories(companyCode).catch(() => [] as string[]),
    fetchSiteConfig(companyCode).catch(() => null),
  ]);
  return (
    // `contents` keeps this wrapper out of the layout; it only carries the store's colour to every page.
    <div className="sf-theme contents" style={themeVars(site?.siteDetails?.accentColor)}>
      <CartProvider companyCode={companyCode}>
        <AccountProvider companyCode={companyCode}>
          <StoreChromeProvider categories={categories}>
            {children}
            <LoginSheet />
            <CartToast companyCode={companyCode} />
          </StoreChromeProvider>
        </AccountProvider>
      </CartProvider>
    </div>
  );
}
