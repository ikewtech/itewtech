import TopBar from "@/components/store/TopBar";
import Header from "@/components/store/Header";
import BrandsSlider from "@/components/store/BrandsSlider";
import Footer from "@/components/store/Footer";
import CartDrawer from "@/components/store/CartDrawer";
import WhatsAppButton from "@/components/store/WhatsAppButton";
import MobileBottomBar from "@/components/store/MobileBottomBar";
import { getActiveBrands, getSiteSettingsMap } from "@/lib/store-data";
import { absoluteUrl, seoImage, siteName } from "@/lib/seo";
import JsonLd from "@/components/store/JsonLd";

// Site settings are provided at the ROOT layout (app/layout.tsx) so every
// route tree shares the cached seed. This layout only adds the storefront shell
// and seeds the brands-table marquee (deduped per request by cache()).
export default async function StoreLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [initialBrands, settings] = await Promise.all([
    getActiveBrands(),
    getSiteSettingsMap(),
  ]);
  const homeUrl = absoluteUrl("/");
  const organizationId = absoluteUrl("/#organization");

  return (
    <div className="flex min-h-screen flex-col bg-canvas pb-16 lg:pb-0">
      <JsonLd nodes={[
        {
          "@type": "Organization",
          "@id": organizationId,
          name: siteName,
          url: homeUrl,
          logo: seoImage(settings.site_logo_url) ?? absoluteUrl("/icon.png"),
        },
        {
          "@type": "WebSite",
          "@id": absoluteUrl("/#website"),
          name: siteName,
          url: homeUrl,
          inLanguage: "fr-MA",
          publisher: { "@id": organizationId },
        },
      ]} />
      <TopBar />
      <Header />
      <main className="flex-1">{children}</main>
      <BrandsSlider initialBrands={initialBrands} />
      <Footer />
      <CartDrawer />
      <WhatsAppButton />
      <MobileBottomBar />
    </div>
  );
}
