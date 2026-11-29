import type { Metadata } from "next";
import { Open_Sans } from "next/font/google";
import { CartProvider } from "@/lib/cart-context";
import { SiteSettingsProvider } from "@/lib/site-settings-context";
import { getSiteSettingsMap } from "@/lib/store-data";
import { metadataBase, seoImage, siteDescription, siteName, siteTitle } from "@/lib/seo";
import "./globals.css";

const openSans = Open_Sans({
  variable: "--font-open-sans",
  subsets: ["latin"],
  display: "swap",
});

export async function generateMetadata(): Promise<Metadata> {
  const settings = await getSiteSettingsMap();
  const favicon = seoImage(settings.favicon_url);
  return {
    metadataBase,
    title: { default: siteTitle, template: "%s | IKEWTECH" },
    description: siteDescription,
    applicationName: siteName,
    icons: favicon ? { icon: { url: favicon } } : undefined,
  };
}

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  // Seed global site settings (and the brand marquee they carry) at the root
  // layout once per request — `getSiteSettingsMap` is wrapped in React
  // `cache()`, so every component in the request shares the same data and the
  // client providers receive it as initial state instead of re-fetching it.
  const initialSettings = await getSiteSettingsMap();

  return (
    <html lang="fr" className={`${openSans.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col">
        <SiteSettingsProvider initialSettings={initialSettings}>
          <CartProvider>{children}</CartProvider>
        </SiteSettingsProvider>
      </body>
    </html>
  );
}
