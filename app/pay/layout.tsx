import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: { default: "Busiman Pay", template: "%s | Busiman Pay" },
  description: "Secure online payments for stores built on Busiman.",
};

const LINKS = [
  { href: "/about", label: "About" },
  { href: "/pricing", label: "Pricing" },
  { href: "/contact", label: "Contact" },
  { href: "/terms", label: "Terms" },
  { href: "/privacy", label: "Privacy" },
  { href: "/refund", label: "Refunds" },
];

/** Shell for everything served on the central payment host. Plain Tailwind on purpose: these pages
 * belong to Busiman, not to any one store's theme. */
export default function PayLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col bg-slate-50 text-slate-900">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex w-full max-w-3xl items-center justify-between px-4 py-3">
          <Link className="text-base font-semibold" href="/">
            Busiman Pay
          </Link>
          <span className="text-xs text-slate-500">Secure payment</span>
        </div>
      </header>
      <div className="flex-1">{children}</div>
      <footer className="border-t border-slate-200 bg-white">
        <nav className="mx-auto flex w-full max-w-3xl flex-wrap gap-x-4 gap-y-1 px-4 py-4 text-xs text-slate-500">
          {LINKS.map((l) => (
            <Link key={l.href} className="hover:text-slate-900" href={l.href}>
              {l.label}
            </Link>
          ))}
        </nav>
      </footer>
    </div>
  );
}
