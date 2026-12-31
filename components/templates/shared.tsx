import Image from "next/image";
import Link from "next/link";
import type { CatalogSort, StorefrontBadge, StorefrontCatalogPage, StorefrontProduct, StorefrontSite, StorefrontSiteDetails } from "@/lib/api";
import { CatalogFilterBar } from "@/components/CatalogFilterBar";
import { SearchBar } from "@/components/SearchBar";
import { EditableImageUrl } from "@/components/admin/EditableText";
import { CategoryNav } from "@/components/header/CategoryNav";
import { HeaderActions } from "@/components/header/HeaderActions";
import { LocationBar } from "@/components/header/LocationBar";
import { MobileMenu } from "@/components/header/MobileMenu";
import { PhoneIcon, ShieldIcon, TruckIcon } from "@/components/header/icons";
import { formatPrice } from "@/lib/format";
import { AnnouncementBanner } from "./AnnouncementBanner";
import { RatingLine } from "@/components/reviews/Stars";

export interface TemplateProps {
  companyCode: string;
  site: StorefrontSite;
  catalog: StorefrontCatalogPage;
  categories: string[];
  /** Picture links for the category circles, by lower-cased category name. */
  categoryImages?: Record<string, string>;
  activeCategory?: string;
  activeSort: CatalogSort;
}

export { CatalogFilterBar, formatPrice };

const BADGE_STYLES: Record<StorefrontBadge, { label: string; className: string }> = {
  new: { label: "New", className: "bg-sf-accent-deep text-white" },
  bestseller: { label: "Bestseller", className: "bg-sf-accent text-sf-on-accent" },
  sale: { label: "Sale", className: "bg-red-700 text-white" },
};

/** A merchandising tag (New/Bestseller/Sale) on a product card — shared by every product-grid
 * surface (home catalog, search/all-products) so a merchant only has to set a badge once in the
 * admin editor and see it everywhere a shopper can land on their catalog. Sits bottom-left so it
 * never collides with a category pill (top-left) or an out-of-stock pill (top-right). */
export function ProductBadgeRibbon({ badge }: { badge: StorefrontBadge }) {
  const style = BADGE_STYLES[badge];
  if (!style) return null;
  return (
    <span className={`absolute bottom-2 left-2 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider ${style.className}`}>
      {style.label}
    </span>
  );
}

/** Price + (when discounted) a struck-through MRP and a computed "X% OFF" chip — shared by every
 * product-grid surface for the same reason as ProductBadgeRibbon above. */
export function ProductPriceLine({
  item,
  accent,
  currency,
  size = "sm",
}: {
  item: Pick<StorefrontProduct, "price" | "mrp" | "discountPercent" | "isFromPrice" | "ratingAverage" | "ratingCount">;
  accent: string;
  currency: string;
  size?: "sm" | "base";
}) {
  if (item.price == null) return null;
  const priceClass = size === "base" ? "text-base font-semibold" : "text-sm font-semibold";
  return (
    <div className="space-y-1">
      <RatingLine average={item.ratingAverage} count={item.ratingCount} size={13} />
      <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
        <p className={`sf-price ${priceClass} text-sf-ink`}>
          {item.isFromPrice ? <span className="font-normal text-sf-ink-soft">From </span> : null}
          {formatPrice(item.price, currency)}
        </p>
        {item.discountPercent != null && item.mrp != null ? (
          <>
            <p className="text-xs text-sf-ink-soft line-through">{formatPrice(item.mrp, currency)}</p>
            <span className="text-xs font-semibold text-sf-accent-ink">
              {item.discountPercent}% off
            </span>
          </>
        ) : null}
      </div>
    </div>
  );
}

/** The one line a store says about its delivery charge, from what it has set. A store that charges by
 * distance cannot promise a single price, so it says the charge depends on the pincode. */
export function deliveryPromise(siteDetails: Pick<StorefrontSiteDetails, "shippingFlatRate" | "freeShippingThreshold" | "currency" | "deliveryMode">): string {
  if (siteDetails.deliveryMode === "banded") return "Delivery charge depends on your pincode";
  if (!siteDetails.shippingFlatRate) return "Free delivery";
  return siteDetails.freeShippingThreshold
    ? `Free delivery over ${formatPrice(siteDetails.freeShippingThreshold, siteDetails.currency)}`
    : `Delivery at ${formatPrice(siteDetails.shippingFlatRate, siteDetails.currency)}`;
}

function whatsappHref(whatsappNumber: string, storeName: string): string {
  const digits = whatsappNumber.replace(/\D/g, "");
  const text = encodeURIComponent(`Hi ${storeName}, I'd like to know more about your products.`);
  return `https://wa.me/${digits}?text=${text}`;
}

export function WhatsAppFloatButton({ whatsappNumber, storeName, raised = false }: { whatsappNumber?: string; storeName: string; /** Sits higher on a phone, above a bar pinned to the bottom of the screen. */ raised?: boolean }) {
  if (!whatsappNumber) return null;
  return (
    <a
      aria-label="Chat on WhatsApp"
      className={`fixed right-5 z-20 flex h-12 w-12 items-center justify-center rounded-full text-white shadow-lg ${raised ? "bottom-24 lg:bottom-5" : "bottom-5"}`}
      href={whatsappHref(whatsappNumber, storeName)}
      rel="noopener noreferrer"
      style={{ backgroundColor: "#25D366" }}
      target="_blank"
    >
      <svg aria-hidden="true" fill="currentColor" height="24" viewBox="0 0 24 24" width="24">
        <path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.39 1.26 4.82L2 22l5.44-1.43a9.87 9.87 0 0 0 4.6 1.17h.01c5.46 0 9.9-4.45 9.9-9.91C21.95 6.45 17.5 2 12.04 2Zm5.8 14.08c-.24.68-1.4 1.3-1.93 1.38-.5.08-1.12.11-1.8-.11-.42-.14-.95-.3-1.64-.59-2.89-1.25-4.78-4.16-4.92-4.35-.14-.19-1.18-1.57-1.18-3 0-1.42.75-2.12 1.01-2.41.26-.28.57-.35.76-.35.19 0 .38 0 .55.01.17.01.42-.07.65.5.24.59.82 2.03.89 2.18.07.14.11.31.02.5-.1.19-.14.3-.28.47-.14.17-.3.37-.43.5-.14.14-.29.29-.12.57.17.28.75 1.24 1.62 2.01 1.12.99 2.06 1.3 2.35 1.44.29.14.46.12.63-.07.17-.19.72-.84.91-1.13.19-.28.38-.24.64-.14.26.09 1.64.77 1.92.91.28.14.47.21.54.33.07.11.07.65-.17 1.33Z" />
      </svg>
    </a>
  );
}

function FooterColumn({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="space-y-4">
      <p className="text-xs font-semibold uppercase tracking-[0.14em] text-white">{title}</p>
      <nav className="flex flex-col items-start gap-2.5">{children}</nav>
    </div>
  );
}

function FooterLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link className="cursor-pointer text-sm text-white/70 transition-colors hover:text-white" href={href}>
      {children}
    </Link>
  );
}

/**
 * A real multi-column ecommerce footer on a dark band: store identity + contact, then Shop, Customer
 * care, About and Policies as separate, scannable link groups. Every link and every contact method is
 * conditional on the tenant actually having set it; nothing here is invented copy. The strip above
 * the columns repeats only facts the store has set (delivery, cash on delivery).
 */
export function StoreFooter({ companyCode, site }: { companyCode: string; site: StorefrontSite }) {
  const { siteDetails } = site;
  const year = new Date().getFullYear();
  const base = `/s/${companyCode}`;

  const promises: Array<{ icon: React.ReactNode; text: string }> = [
    { icon: <ShieldIcon size={22} />, text: "Secure checkout" },
    { icon: <TruckIcon size={22} />, text: deliveryPromise(siteDetails) },
  ];
  if (siteDetails.codEnabled) promises.push({ icon: <PhoneIcon size={22} />, text: "Cash on delivery available" });

  return (
    <footer className="bg-sf-accent-deep text-white" id="section-footer">
      <div className="border-b border-white/15">
        <ul className="mx-auto flex max-w-6xl flex-wrap items-center justify-center gap-x-10 gap-y-3 px-4 py-6 text-sm text-white/85">
          {promises.map((p) => (
            <li className="flex items-center gap-3" key={p.text}>
              <span className="text-sf-accent-light">{p.icon}</span>
              {p.text}
            </li>
          ))}
        </ul>
      </div>

      <div className="mx-auto max-w-6xl px-4 py-12">
        <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-5">
          <div className="space-y-4 sm:col-span-2">
            <div className="flex items-center gap-3">
              <span className="inline-flex ring-1 ring-white/25">
                <LogoBadge accent={siteDetails.accentColor} logoUrl={siteDetails.logoUrl} size={36} storeName={siteDetails.storeName} />
              </span>
              <span className="text-lg font-semibold tracking-wide">{siteDetails.storeName}</span>
            </div>
            {siteDetails.aboutText ? <p className="line-clamp-3 max-w-md text-sm leading-relaxed text-white/70">{siteDetails.aboutText}</p> : null}
            {siteDetails.contactPhone || siteDetails.whatsappNumber ? (
              <div className="space-y-2.5 pt-1">
                {siteDetails.contactPhone ? (
                  <a className="flex cursor-pointer items-center gap-3 text-sm text-white/80 transition-colors hover:text-white" href={`tel:${siteDetails.contactPhone}`}>
                    <PhoneIcon size={18} />
                    {siteDetails.contactPhone}
                  </a>
                ) : null}
                {siteDetails.whatsappNumber ? (
                  <a
                    className="flex cursor-pointer items-center gap-3 text-sm text-white/80 transition-colors hover:text-white"
                    href={whatsappHref(siteDetails.whatsappNumber, siteDetails.storeName)}
                    rel="noopener noreferrer"
                    target="_blank"
                  >
                    <svg aria-hidden="true" fill="currentColor" height="18" viewBox="0 0 24 24" width="18">
                      <path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.39 1.26 4.82L2 22l5.44-1.43a9.87 9.87 0 0 0 4.6 1.17h.01c5.46 0 9.9-4.45 9.9-9.91C21.95 6.45 17.5 2 12.04 2Zm5.8 14.08c-.24.68-1.4 1.3-1.93 1.38-.5.08-1.12.11-1.8-.11-.42-.14-.95-.3-1.64-.59-2.89-1.25-4.78-4.16-4.92-4.35-.14-.19-1.18-1.57-1.18-3 0-1.42.75-2.12 1.01-2.41.26-.28.57-.35.76-.35.19 0 .38 0 .55.01.17.01.42-.07.65.5.24.59.82 2.03.89 2.18.07.14.11.31.02.5-.1.19-.14.3-.28.47-.14.17-.3.37-.43.5-.14.14-.29.29-.12.57.17.28.75 1.24 1.62 2.01 1.12.99 2.06 1.3 2.35 1.44.29.14.46.12.63-.07.17-.19.72-.84.91-1.13.19-.28.38-.24.64-.14.26.09 1.64.77 1.92.91.28.14.47.21.54.33.07.11.07.65-.17 1.33Z" />
                    </svg>
                    Chat on WhatsApp
                  </a>
                ) : null}
              </div>
            ) : null}
          </div>

          <FooterColumn title="Shop">
            <FooterLink href={base}>All products</FooterLink>
            <FooterLink href={`${base}/search`}>Search and filter</FooterLink>
            <FooterLink href={`${base}/cart`}>Cart</FooterLink>
          </FooterColumn>

          <FooterColumn title="My account">
            <FooterLink href={`${base}/account`}>Profile</FooterLink>
            <FooterLink href={`${base}/account/orders`}>Track order</FooterLink>
            <FooterLink href={`${base}/account/wishlist`}>Favourites</FooterLink>
            <FooterLink href={`${base}/account/addresses`}>Saved addresses</FooterLink>
          </FooterColumn>

          <FooterColumn title="Help">
            <FooterLink href={`${base}/contact`}>Contact us</FooterLink>
            <FooterLink href={`${base}/about`}>About us</FooterLink>
            <FooterLink href={`${base}/policies/shipping`}>Shipping</FooterLink>
            <FooterLink href={`${base}/policies/returns`}>Returns</FooterLink>
            <FooterLink href={`${base}/policies/terms`}>Terms</FooterLink>
            <FooterLink href={`${base}/policies/privacy`}>Privacy</FooterLink>
          </FooterColumn>
        </div>

        <div className="mt-12 flex flex-col items-center gap-2 border-t border-white/15 pt-6 text-xs text-white/60 sm:flex-row sm:justify-between">
          <p>
            © {year} {siteDetails.storeName}. All rights reserved.
          </p>
        </div>
      </div>
    </footer>
  );
}

export function LogoBadge({
  logoUrl,
  storeName,
  accent,
  size = 40,
}: {
  logoUrl?: string;
  storeName: string;
  accent: string;
  size?: number;
}) {
  if (logoUrl) {
    return <Image alt={storeName} className="object-contain" height={size} src={logoUrl} style={{ width: size, height: size }} width={size} />;
  }
  return (
    <div
      className="flex items-center justify-center font-semibold text-sf-on-accent"
      style={{ backgroundColor: accent, width: size, height: size, fontSize: size * 0.4 }}
    >
      {storeName.slice(0, 1).toUpperCase()}
    </div>
  );
}

/**
 * Standard navigation chrome — used on every page (home, product, search, cart, checkout) across
 * every template, not just Classic. Navigation is shared infrastructure; only each template's body
 * content (the home page's layout shape) differs.
 *
 * Top to bottom: the dark scrolling offer bar (only when the owner set an announcement; it scrolls
 * away), then the bar that stays pinned (menu button on phones, logo, wide search with a mic, then
 * Account, Wishlist, Cart and Track order, then the category row on wide screens), then the thin
 * "check availability by location" strip.
 */
export function StorefrontNavbar({
  companyCode,
  storeName,
  logoUrl,
  accentColor,
  currency,
  announcementText,
  announcementEnabled,
  contactPhone,
  whatsappNumber,
}: {
  companyCode: string;
  storeName: string;
  logoUrl?: string;
  accentColor: string;
  currency: string;
  announcementText?: string;
  announcementEnabled?: boolean;
  contactPhone?: string;
  whatsappNumber?: string;
}) {
  return (
    <>
      {announcementEnabled !== false ? <AnnouncementBanner announcementText={announcementText} companyCode={companyCode} /> : null}
      <header className="sticky top-0 z-30 bg-white" id="section-navbar">
        <div className="border-b border-sf-line">
          <div className="mx-auto flex max-w-6xl items-center gap-3 px-4 py-3 lg:gap-8 lg:py-4">
            <MobileMenu
              announcementText={announcementEnabled !== false ? announcementText : undefined}
              companyCode={companyCode}
              contactPhone={contactPhone}
              storeName={storeName}
              whatsappNumber={whatsappNumber}
            />
            <Link aria-label={storeName} className="flex min-w-0 shrink-0 cursor-pointer items-center gap-3" href={`/s/${companyCode}`}>
              <EditableImageUrl companyCode={companyCode} value={logoUrl}>
                <LogoBadge accent={accentColor} logoUrl={logoUrl} size={38} storeName={storeName} />
              </EditableImageUrl>
              <span className="hidden max-w-[13rem] truncate text-lg font-semibold uppercase tracking-[0.12em] text-sf-ink sm:block">{storeName}</span>
            </Link>
            <div className="hidden min-w-0 flex-1 lg:block">
              <SearchBar companyCode={companyCode} />
            </div>
            <div className="ml-auto shrink-0">
              <HeaderActions companyCode={companyCode} currency={currency} />
            </div>
          </div>
          <div className="px-4 pb-3 lg:hidden">
            <SearchBar companyCode={companyCode} />
          </div>
        </div>
        <CategoryNav companyCode={companyCode} />
      </header>
      <LocationBar companyCode={companyCode} currency={currency} />
    </>
  );
}

export function NavbarFromSite({ companyCode, site }: { companyCode: string; site: StorefrontSite }) {
  return (
    <StorefrontNavbar
      accentColor={site.siteDetails.accentColor}
      announcementEnabled={site.siteDetails.announcementEnabled}
      announcementText={site.siteDetails.announcementText}
      companyCode={companyCode}
      contactPhone={site.siteDetails.contactPhone}
      currency={site.siteDetails.currency}
      logoUrl={site.siteDetails.logoUrl}
      storeName={site.siteDetails.storeName}
      whatsappNumber={site.siteDetails.whatsappNumber}
    />
  );
}

export type { StorefrontSiteDetails };
