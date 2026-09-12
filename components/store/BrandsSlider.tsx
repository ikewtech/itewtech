"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSiteSettings } from "@/lib/site-settings-context";
import type { Brand } from "@/types";

interface BrandsSliderProps {
  /** Active brands seeded server-side by the store layout (no client fetch). */
  initialBrands?: Brand[];
}

export default function BrandsSlider({ initialBrands }: BrandsSliderProps) {
  const pathname = usePathname();
  const settings = useSiteSettings();

  const brands = initialBrands ?? [];

  const fallbackBrands = (settings.brands ?? []).map((brand, index) => ({
    id: `site-settings-brand-${index}`,
    name: brand.name,
    logo_url: brand.logo,
    link_url: brand.link ?? null,
    is_active: true,
    display_order: index,
    created_at: new Date().toISOString(),
  }));

  // Hide the marquee on single product pages (/products/[slug]),
  // single blog posts (/blog/[slug]) and the /about page.
  const isProductDetailPage = /^\/products\/[^/]+$/.test(pathname ?? "");
  const isBlogPostPage = /^\/blog\/[^/]+$/.test(pathname ?? "");
  const isAboutPage = pathname === "/about";

  if (
    (brands.length === 0 && fallbackBrands.length === 0) ||
    isProductDetailPage ||
    isBlogPostPage ||
    isAboutPage
  )
    return null;

  // Duplicate the list so the translateX(-50%) loop is seamless.
  const loop = [...(brands.length > 0 ? brands : fallbackBrands), ...(brands.length > 0 ? brands : fallbackBrands)];

  return (
    <section className="border-y border-border bg-white py-8">
      <div className="mx-auto max-w-7xl px-4">
        <h2 className="mb-6 text-center text-xs font-bold uppercase tracking-widest text-muted-foreground">
          Nos marques
        </h2>
        <div className="group marquee-mask overflow-hidden">
          <div className="brands-marquee flex w-max items-center gap-10 group-hover:[animation-play-state:paused]">
            {loop.map((brand, i) => {
              const item = (
                <div className="group flex flex-col items-center gap-2 px-1">
                  <div className="grid h-16 w-32 place-items-center rounded-xl border border-transparent bg-canvas px-3 transition-all duration-300 group-hover:border-border group-hover:bg-white">
                    {brand.logo_url ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={brand.logo_url}
                        alt={brand.name}
                        loading="lazy"
                        className="max-h-12 max-w-full object-contain opacity-70 grayscale transition-all duration-300 group-hover:opacity-100 group-hover:grayscale-0"
                      />
                    ) : null}
                  </div>
                  <span className="text-xs font-semibold text-muted-foreground transition-colors group-hover:text-foreground">
                    {brand.name}
                  </span>
                </div>
              );
              return brand.link_url ? (
                <Link
                  key={`${brand.id}-${i}`}
                  href={brand.link_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="shrink-0"
                >
                  {item}
                </Link>
              ) : (
                <div key={`${brand.id}-${i}`} className="shrink-0">
                  {item}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
