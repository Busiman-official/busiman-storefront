import type { Metadata } from "next";
import { Poppins } from "next/font/google";
import "./globals.css";

// Poppins for the whole storefront: a clean geometric face with real weight steps, the look of
// premium retail sites (watches, fashion, electronics). One family keeps prices, headings and body
// copy reading as one voice; weights do the work of hierarchy.
const poppins = Poppins({
  variable: "--font-poppins",
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "Busiman Storefronts",
  description: "Online stores built with Busiman.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html className={`${poppins.variable} h-full antialiased`} lang="en">
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
