"use client";

import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { Flame, Clock, Zap } from "lucide-react";
import Link from "next/link";
import OptimizedStoreImage from "./OptimizedStoreImage";
import type { SpecialDealData } from "@/lib/store-data";

const emptySubscribe = () => () => {};

// Returns true only after hydration (client-side mount), avoiding SSR vs client
// timestamp mismatches on the countdown timer.
function useMounted() {
  return useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );
}

function useCountdown(target: string) {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  const diff = Math.max(0, new Date(target).getTime() - now);
  return {
    hours: Math.floor(diff / 3600000),
    minutes: Math.floor((diff % 3600000) / 60000),
    seconds: Math.floor((diff % 60000) / 1000),
  };
}

interface SpecialDealCardProps {
  /** Pre-rendered by the server (ISR). Falls back to client fetch when undefined. */
  initialDeal?: SpecialDealData | null;
}

export default function SpecialDealCard({
  initialDeal,
}: SpecialDealCardProps) {
  const [deal, setDeal] = useState<SpecialDealData | null>(initialDeal ?? null);
  const [loaded, setLoaded] = useState(initialDeal !== undefined);
  const mounted = useMounted();
  const { hours, minutes, seconds } = useCountdown(deal?.endsAt ?? "");

  useEffect(() => {
    // SSR already delivered the deal — skip the client fetch entirely.
    if (initialDeal !== undefined) return;
    let cancelled = false;
    async function load() {
      try {
        const mod = await import("@/lib/supabase");
        const offers = await mod.fetchActiveOffers();
        const first = Array.isArray(offers) ? offers[0] : undefined;
        if (!cancelled && first) {
          const offer = first as unknown as {
            id: string;
            title: string | null;
            slug: string | null;
            bundle_price: number | null;
            discount_price: number;
            original_price: number | null;
            items: { product_id: string; quantity: number }[] | null;
            product_id: string | null;
            sold_count: number;
            total_stock: number;
            end_time: string;
            banner_url: string | null;
            image_url: string | null;
          };
          const rawItems: { product_id: string; quantity: number }[] =
            offer.items && offer.items.length
              ? offer.items
              : offer.product_id
                ? [{ product_id: offer.product_id, quantity: 1 }]
                : [];
          // Fetch only the bundle's first product by id (the card renders a
          // single image/title) instead of dragging the whole catalog over the
          // wire just to `find` one row.
          let product: {
            title: string;
            slug: string;
            price: number;
            old_price: number | null;
            images: string[];
          } | null = null;
          const firstProductId = rawItems[0]?.product_id;
          if (firstProductId) {
            try {
              const row = await mod.fetchProductById(firstProductId);
              product = row as unknown as {
                title: string;
                slug: string;
                price: number;
                old_price: number | null;
                images: string[];
              } | null;
            } catch {
              product = null;
            }
          }
          const bundlePrice = Number(offer.bundle_price ?? offer.discount_price);
          setDeal({
            title: offer.title ?? product?.title ?? "Offre spéciale",
            price: bundlePrice,
            oldPrice:
              Number(offer.original_price) > 0
                ? Number(offer.original_price)
                : Number(product?.old_price ?? product?.price ?? bundlePrice),
            sold: offer.sold_count,
            total: offer.total_stock,
            endsAt: offer.end_time,
            slug: offer.slug ?? product?.slug ?? "",
            image: product?.images?.[0] ?? null,
            offerImage: offer.banner_url ?? offer.image_url ?? null,
          });
        }
      } catch {
        // leave deal null — never render a placeholder product
      } finally {
        if (!cancelled) setLoaded(true);
      }
    }
    load();
    return () => {
      cancelled = true;
    };
  }, [initialDeal]);

  const remaining = deal ? Math.max(0, deal.total - deal.sold) : 0;
  const progress = deal ? (deal.sold / deal.total) * 100 : 0;

  // Dedicated offer image (offers bucket) wins, else the linked product image.
  const displayImage = deal?.offerImage ?? deal?.image ?? null;

  const priceFormatted = useMemo(
    () =>
      deal
        ? deal.price.toLocaleString("fr-FR", { minimumFractionDigits: 2 })
        : "",
    [deal]
  );
  const oldPriceFormatted = useMemo(
    () =>
      deal
        ? deal.oldPrice.toLocaleString("fr-FR", { minimumFractionDigits: 2 })
        : "",
    [deal]
  );

  const pad = (n: number) => String(n).padStart(2, "0");

  return (
    <div className="overflow-hidden rounded-xl border border-border bg-white">
      <div className="flex items-center gap-2 bg-charcoal px-4 py-3">
        <Flame className="h-4 w-4 text-primary" />
        <h3 className="text-sm font-bold uppercase tracking-wide text-white">
          Offre Spéciale
        </h3>
        <span className="ml-auto flex items-center gap-1 text-[11px] font-semibold text-primary">
          <Zap className="h-3.5 w-3.5" />
          {loaded ? "Actif" : "Bientôt"}
        </span>
      </div>

      <div className="p-4">
        {!loaded ? (
          <div className="animate-pulse">
            <div className="mx-auto h-32 w-full rounded-lg bg-canvas" />
            <div className="mt-3 h-4 w-2/3 rounded bg-canvas" />
            <div className="mt-4 h-6 w-1/2 rounded bg-canvas" />
            <div className="mt-4 h-20 w-full rounded-lg bg-canvas" />
            <div className="mt-4 h-9 w-full rounded-full bg-canvas" />
          </div>
        ) : !deal ? (
          <div className="py-8 text-center">
            <p className="font-semibold text-foreground">
              Aucune offre spéciale actuellement
            </p>
            <p className="mt-1 text-sm text-muted-foreground">
              Revenez bientôt pour profiter de nos promotions.
            </p>
          </div>
        ) : (
          <>
            {displayImage ? (
              <div className="relative mx-auto h-32 w-full overflow-hidden rounded-lg bg-canvas">
                <OptimizedStoreImage
                  src={displayImage}
                  alt={deal.title}
                  fill
                  sizes="(max-width: 768px) 100vw, 320px"
                  priority
                  className="object-contain p-2"
                />
              </div>
            ) : (
              <div className="mx-auto grid h-32 w-full place-items-center rounded-lg bg-canvas">
                <span className="px-2 text-center text-sm font-bold text-primary">
                  {deal.title}
                </span>
              </div>
            )}

            <h4 className="mt-3 line-clamp-2 text-sm font-semibold text-foreground">
              {deal.title}
            </h4>

            <div className="mt-3 flex items-baseline gap-2">
              <span className="text-2xl font-extrabold text-primary">
                {priceFormatted} DH
              </span>
              <span className="text-sm text-muted-foreground line-through">
                {oldPriceFormatted} DH
              </span>
            </div>

            <div className="mt-4 rounded-lg bg-canvas p-3">
              <div className="flex items-center justify-center gap-2">
                <Clock className="h-4 w-4 hidden text-primary sm:block" />
                <div className="flex items-center gap-1.5">
                  {mounted &&
                    [
                      { v: hours, l: "Heures" },
                      { v: minutes, l: "Min" },
                      { v: seconds, l: "Sec" },
                    ].map((t) => (
                      <div
                        key={t.l}
                        className="flex flex-col items-center rounded-md bg-navy px-2.5 py-1"
                      >
                        <span className="text-lg font-bold tabular-nums text-white">
                          {pad(t.v)}
                        </span>
                        <span className="text-[9px] uppercase text-white/60">
                          {t.l}
                        </span>
                      </div>
                    ))}
                </div>
              </div>

              <div className="mt-3">
                <div className="flex justify-between text-[11px] text-muted-foreground">
                  <span>
                    Vendus : <strong className="text-foreground">{deal.sold}</strong>
                  </span>
                  <span>
                    Restant :{" "}
                    <strong className="text-destructive">{remaining}</strong>
                  </span>
                </div>
                <div className="mt-1 h-2 w-full overflow-hidden rounded-full bg-border">
                  <div
                    className="h-full rounded-full bg-primary transition-all"
                    style={{ width: `${Math.min(100, progress)}%` }}
                  />
                </div>
              </div>
            </div>

            <Link
              href={`/offers/${deal.slug}`}
              className="mt-4 flex w-full items-center justify-center rounded-full bg-charcoal py-2.5 text-sm font-semibold text-white transition-colors hover:bg-navy"
            >
              Profiter de l&apos;offre
            </Link>
          </>
        )}
      </div>
    </div>
  );
}
