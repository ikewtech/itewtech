import type { Metadata } from "next";
import { Open_Sans } from "next/font/google";
import { CartProvider } from "@/lib/cart-context";
import { SiteSettingsProvider } from "@/lib/site-settings-context";
import { getSiteSettingsMap } from "@/lib/store-data";
import "./globals.css";

const openSans = Open_Sans({
  variable: "--font-open-sans",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL("https://ikewtech.ma"),
  title: {
    default: "IKEWTECH - Électronique, Robotique & Domotique au Maroc",
    template: "%s | IKEWTECH - Électronique, Robotique & Domotique au Maroc",
  },
  description:
    "Magasin spécialisé en composants électroniques, cartes Arduino, ESP32, capteurs, moteurs et impression 3D à Kénitra. Livraison rapide partout au Maroc.",
  keywords: [
    "Arduino Maroc",
    "ESP32 Kénitra",
    "Capteurs",
    "Robotique",
    "Impression 3D",
    "IKEWTECH",
    "Composants électroniques",
  ],
  authors: [{ name: "IKEWTECH" }],
  creator: "IKEWTECH",
  publisher: "IKEWTECH",
  category: "technology",
  applicationName: "IKEWTECH",
  openGraph: {
    type: "website",
    locale: "fr_MA",
    url: "https://ikewtech.ma",
    siteName: "IKEWTECH",
    title: "IKEWTECH - Électronique, Robotique & Domotique au Maroc",
    description:
      "Magasin spécialisé en composants électroniques, cartes Arduino, ESP32, capteurs, moteurs et impression 3D à Kénitra. Livraison rapide partout au Maroc.",
    images: [
      {
        url: "/og-image.png",
        width: 1200,
        height: 630,
        alt: "IKEWTECH - Électronique, Robotique & Domotique au Maroc",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "IKEWTECH - Électronique, Robotique & Domotique au Maroc",
    description:
      "Magasin spécialisé en composants électroniques, cartes Arduino, ESP32, capteurs, moteurs et impression 3D à Kénitra.",
    images: ["/og-image.png"],
  },
  robots: {
    index: true,
    follow: true,
  },
  alternates: {
    canonical: "https://ikewtech.ma",
  },
};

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
