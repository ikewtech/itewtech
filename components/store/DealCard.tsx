"use client";

import { useEffect, useState } from "react";
import { Clock } from "lucide-react";
import Link from "next/link";
import StoreImage from "./StoreImage";
import { formatMAD } from "@/lib/utils";

interface DealCardProps {
  title: string;
  slug: string;
  price: number;
  oldPrice: number;
  sold: number;
  total: number;
  endsAt: string;
  image: string | null;
}

function useCountdown(target: string) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);
  const diff = Math.max(0, new Date(target).getTime() - now);
  return {
    d: Math.floor(diff / 86400000),
    h: Math.floor((diff % 86400000) / 3600000),
    m: Math.floor((diff % 3600000) / 60000),
    s: Math.floor((diff % 60000) / 1000),
  };
}

export default function DealCard({
  title,
  slug,
  price,
  oldPrice,
  sold,
  total,
  endsAt,
  image,
}: DealCardProps) {
  const { d, h, m, s } = useCountdown(endsAt);
  const remaining = Math.max(0, total - sold);
  const progress = (sold / total) * 100;
  const pad = (n: number) => String(n).padStart(2, "0");
  const cells = [
    { v: d, l: "Jours" },
    { v: h, l: "Heures" },
    { v: m, l: "Min" },
    { v: s, l: "Sec" },
  ];

  return (
    <div className="flex flex-col overflow-hidden rounded-xl border border-border bg-white transition-shadow hover:shadow-lg">
      <div className="relative aspect-square w-full overflow-hidden bg-canvas">
        {image ? (
          <StoreImage
            src={image}
            alt={title}
            width={256}
            height={256}
            fallbackText="Offre"
            className="h-full w-full object-contain p-4"
          />
        ) : (
          <div className="grid h-full w-full place-items-center text-sm font-bold text-primary">
            Offre
          </div>
        )}
        <span className="absolute left-2 top-2 rounded-full bg-primary px-2 py-0.5 text-[10px] font-bold uppercase text-white">
          Promo
        </span>
      </div>

      <div className="flex flex-1 flex-col p-3">
        <h3 className="line-clamp-2 text-sm font-medium text-foreground">
          {title}
        </h3>
        <div className="mt-2 flex items-baseline gap-2">
          <span className="text-lg font-extrabold text-primary">
            {formatMAD(price)}
          </span>
          <span className="text-sm text-muted-foreground line-through">
            {formatMAD(oldPrice)}
          </span>
        </div>

        <div className="mt-3 rounded-lg bg-canvas p-2.5">
          <div className="flex items-center justify-center gap-1.5">
            {cells.map((c) => (
              <div
                key={c.l}
                className="flex flex-col items-center rounded-md bg-navy px-2 py-1"
              >
                <span className="text-sm font-bold tabular-nums text-white">
                  {pad(c.v)}
                </span>
                <span className="text-[8px] uppercase text-white/60">
                  {c.l}
                </span>
              </div>
            ))}
          </div>
          <div className="mt-2 flex items-center justify-between px-1">
            <span className="flex items-center gap-1 text-[10px] text-muted-foreground">
              <Clock className="h-3 w-3 text-primary" />
              Se termine bientôt
            </span>
          </div>
          <div className="mt-1.5 flex justify-between text-[10px] text-muted-foreground">
            <span>
              Restant : <strong className="text-destructive">{remaining}</strong>
            </span>
            <span>
              Vendus : <strong className="text-foreground">{sold}</strong>/{total}
            </span>
          </div>
          <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-border">
            <div
              className="h-full rounded-full bg-primary"
              style={{ width: `${Math.min(100, progress)}%` }}
            />
          </div>
        </div>

        <Link
          href={`/offers/${slug}`}
          className="mt-3 flex w-full items-center justify-center rounded-full bg-charcoal py-2.5 text-sm font-semibold text-white transition-colors hover:bg-navy"
        >
          Profiter de l&apos;offre
        </Link>
      </div>
    </div>
  );
}
