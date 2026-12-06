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

export default function SpecialDealCard({ deal }: { deal: SpecialDealData | null }) {
  const mounted = useMounted();
  const { hours, minutes, seconds } = useCountdown(deal?.endsAt ?? "");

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
      <div className="flex items-center gap-2 bg-charcoal px-4 py-3 lg:py-2">
        <Flame className="h-4 w-4 text-primary" />
        <h3 className="text-sm font-bold uppercase tracking-wide text-white">
          Offre Spéciale
        </h3>
        <span className="ml-auto flex items-center gap-1 text-[11px] font-semibold text-primary">
          <Zap className="h-3.5 w-3.5" />
          Actif
        </span>
      </div>

      <div className="p-4 lg:py-2.5">
        {!deal ? (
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
              <div className="relative mx-auto h-32 w-full overflow-hidden rounded-lg bg-canvas lg:h-24">
                <OptimizedStoreImage
                  src={displayImage}
                  alt={deal.title}
                  fill
                  sizes="(max-width: 768px) 100vw, 320px"
                  priority
                  className="object-contain p-2 lg:p-1"
                />
              </div>
            ) : (
              <div className="mx-auto grid h-32 w-full place-items-center rounded-lg bg-canvas lg:h-24">
                <span className="px-2 text-center text-sm font-bold text-primary">
                  {deal.title}
                </span>
              </div>
            )}

            <h4 className="mt-3 line-clamp-2 lg:mt-2 text-sm font-semibold text-foreground">
              {deal.title}
            </h4>

            <div className="mt-3 flex items-baseline gap-2 lg:mt-1">
              <span className="text-2xl font-extrabold text-primary">
                {priceFormatted} DH
              </span>
              <span className="text-sm text-muted-foreground line-through">
                {oldPriceFormatted} DH
              </span>
            </div>

            <div className="mt-4 rounded-lg bg-canvas p-3 lg:mt-2 lg:py-2">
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
                        className="flex flex-col items-center rounded-md bg-navy px-2.5 py-1 lg:px-2 lg:py-0.5"
                      >
                        <span className="text-lg font-bold tabular-nums text-white lg:text-sm">
                          {pad(t.v)}
                        </span>
                        <span className="text-[9px] uppercase text-white/60">
                          {t.l}
                        </span>
                      </div>
                    ))}
                </div>
              </div>

              <div className="mt-3 lg:mt-2">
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
              className="mt-4 flex w-full lg:mt-2 items-center justify-center rounded-full bg-charcoal py-2.5 text-sm font-semibold text-white lg:py-2 transition-colors hover:bg-navy"
            >
              Profiter de l&apos;offre
            </Link>
          </>
        )}
      </div>
    </div>
  );
}
