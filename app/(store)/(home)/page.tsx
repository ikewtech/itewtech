import { pageMetadata, siteTitle, siteDescription } from "@/lib/seo";
import CategorySidebar from "@/components/store/CategorySidebar";
import HeroCarousel from "@/components/store/HeroCarousel";
import HomeOffersAndProducts from "./HomeOffersAndProducts";
import ProductGrid from "@/components/store/ProductGrid";
import {
  getBannerSlides,
  getFeaturedProducts,
  getSidebarCategories,
  getSpecialDeals,
} from "@/lib/store-data";

// ISR: static for 30s then revalidated in the background (stale-while-revalidate).
// Every storefront dataset below ships in the initial HTML instead of waiting
// for client-side Supabase round-trips.
export const revalidate = 30;

export const metadata = pageMetadata({
  path: "/",
  title: siteTitle,
  description: siteDescription,
});

export default async function StoreHomePage() {
  // Load each dataset independently so one failed query cannot blank the home page.
  const [categoriesR, slidesR, featuredR, dealsR] = await Promise.allSettled([
    getSidebarCategories(),
    getBannerSlides(),
    getFeaturedProducts(20),
    getSpecialDeals(),
  ]);
  const initialCategories =
    categoriesR.status === "fulfilled" ? categoriesR.value : undefined;
  const initialSlides =
    slidesR.status === "fulfilled" ? slidesR.value : undefined;
  const initialData =
    featuredR.status === "fulfilled" ? featuredR.value : undefined;
  const deals = dealsR.status === "fulfilled" ? dealsR.value : [];

  return (
    <>
      {/* Full-bleed hero section with a continuous soft tech background
          spanning edge-to-edge behind both the category sidebar and slider */}
      <section className="relative w-full overflow-hidden">
        {/* full-bleed background */}
        <div
          className="absolute inset-0 bg-gradient-to-br from-slate-100 via-slate-50 to-slate-200"
          aria-hidden="true"
        />
        <div
          className="absolute inset-0 opacity-[0.05]"
          style={{
            backgroundImage: "url(/circuit-pattern.svg)",
            backgroundSize: "120px 120px",
          }}
          aria-hidden="true"
        />

        <div className="relative mx-auto max-w-7xl px-4 py-5">
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-4">
            <div className="relative z-40 lg:col-span-1">
              <CategorySidebar initialCategories={initialCategories} />
            </div>
            <div className="relative z-0 lg:col-span-3 lg:pl-12">
              <HeroCarousel initialSlides={initialSlides} />
            </div>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-7xl space-y-5 px-4 py-5">
        <HomeOffersAndProducts deals={deals}>
          <ProductGrid initialData={initialData} />
        </HomeOffersAndProducts>
      </div>
    </>
  );
}
