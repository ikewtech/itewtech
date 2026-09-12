"use client";

import {
  useEffect,
  useMemo,
  useState,
  useSyncExternalStore,
} from "react";
import {
  Flame,
  Clock,
  Package,
  ShoppingCart,
  MessageCircle,
  ChevronRight,
  CheckSquare,
} from "lucide-react";
import Link from "next/link";
import { useCartActions } from "@/lib/cart-context";
import { useSiteSettings } from "@/lib/site-settings-context";
import StoreImage from "./StoreImage";
import { formatMAD } from "@/lib/utils";
import type { OfferItem, Product, SpecialOffer } from "@/types";

const emptySubscribe = () => () => {};

// True only after hydration — the countdown must not render on the server to
// avoid SSR vs client timestamp mismatches.
function useMounted() {
  return useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );
}

// A ticking wall-clock (updated every second) kept in state instead of calling
// Date.now() during render (dodges React's component-purity rule).
function useNow() {
  const [now, setNow] = useState<number>(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);
  return now;
}

interface OfferDetailClientProps {
  offer: SpecialOffer;
  items: OfferItem[];
  products: Product[];
}

export default function OfferDetailClient({
  offer,
  items,
  products,
}: OfferDetailClientProps) {
  const { addItem } = useCartActions();
  const settings = useSiteSettings();
  const mounted = useMounted();

  const bundlePrice = Number(offer.bundle_price ?? offer.discount_price);
  const itemsOriginal = items.reduce((sum, it) => {
    const p = products.find((x) => x.id === it.product_id);
    return sum + (p ? Number(p.price) * (it.quantity || 1) : 0);
  }, 0);
  const originalPrice =
    Number(offer.original_price) > 0
      ? Number(offer.original_price)
      : itemsOriginal || bundlePrice;
  const savings = Math.max(0, originalPrice - bundlePrice);
  const pct =
    originalPrice > 0 && bundlePrice < originalPrice
      ? Math.round((1 - bundlePrice / originalPrice) * 100)
      : 0;

  const firstProduct = items[0]
    ? products.find((p) => p.id === items[0].product_id)
    : undefined;
  const heroImage =
    offer.banner_url ?? offer.image_url ?? firstProduct?.images?.[0] ?? null;

  const now = useNow();
  const startAt = offer.start_time ? new Date(offer.start_time).getTime() : null;
  const endAt = new Date(offer.end_time).getTime();
  const notStarted = startAt !== null && now < startAt;
  const ended = now >= endAt;
  const targetAt = notStarted ? startAt! : endAt;
  const countdownDiff = Math.max(0, targetAt - now);
  const d = Math.floor(countdownDiff / 86400000);
  const h = Math.floor((countdownDiff % 86400000) / 3600000);
  const m = Math.floor((countdownDiff % 3600000) / 60000);
  const s = Math.floor((countdownDiff % 60000) / 1000);

  const remaining = Math.max(0, offer.total_stock - offer.sold_count);
  const progress =
    offer.total_stock > 0 ? (offer.sold_count / offer.total_stock) * 100 : 0;
  const pad = (n: number) => String(n).padStart(2, "0");
  const countdownCells = [
    { v: d, l: "Jours" },
    { v: h, l: "Heures" },
    { v: m, l: "Min" },
    { v: s, l: "Sec" },
  ];

  const waNumber = settings.whatsapp.replace(/\D/g, "");
  const productLines = items
    .map((it) => {
      const p = products.find((x) => x.id === it.product_id);
      return `• ${p?.title ?? "Produit"}`;
    })
    .join("\n");
  const waMessage = `Bonjour IKEWTECH, je souhaite commander le pack « ${offer.title} » :\n${productLines}\nTotal pack : ${formatMAD(bundlePrice)}`;
  const whatsappHref = `https://wa.me/${waNumber}?text=${encodeURIComponent(
    waMessage
  )}`;

  const addBundleToCart = () => {
    addItem({
      id: `offer:${offer.id}`,
      title: offer.title ?? "Pack",
      price: bundlePrice,
      image: heroImage ?? undefined,
      lineType: "offer",
      offerId: offer.id,
      offerSlug: offer.slug ?? undefined,
      offerItems: items.map((it) => ({
        product_id: it.product_id,
        quantity: it.quantity || 1,
      })),
    });
  };

  const priceBlock = useMemo(
    () => (
      <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
        {pct > 0 && (
          <span className="rounded-full bg-red-100 px-2.5 py-0.5 text-xs font-bold text-red-600">
            -{pct}%
          </span>
        )}
        <span className="text-3xl font-extrabold text-primary sm:text-4xl">
          {formatMAD(bundlePrice)}
        </span>
        <span className="text-lg text-muted-foreground line-through">
          {formatMAD(originalPrice)}
        </span>
      </div>
    ),
    [bundlePrice, originalPrice, pct]
  );

  return (
    <div className="mx-auto max-w-7xl px-4 py-6">
      <nav className="mb-5 flex items-center gap-1.5 text-sm text-muted-foreground">
        <Link href="/" className="hover:text-primary">
          Accueil
        </Link>
        <ChevronRight className="h-3.5 w-3.5" />
        <Link href="/offers" className="hover:text-primary">
          Offres
        </Link>
        <ChevronRight className="h-3.5 w-3.5" />
        <span className="line-clamp-1 text-foreground">{offer.title}</span>
      </nav>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Banner / visual */}
        <div className="relative overflow-hidden rounded-2xl border border-border bg-white">
          <div className="relative aspect-[4/3] w-full bg-canvas">
            {heroImage ? (
              <StoreImage
                src={heroImage}
                alt={offer.title ?? "Offre"}
                width={900}
                height={675}
                eager
                fallbackText={offer.title ?? "Offre"}
                className="h-full w-full object-contain p-4"
              />
            ) : (
              <div className="grid h-full w-full place-items-center">
                <Package className="h-16 w-16 text-muted-foreground" />
              </div>
            )}
            {pct > 0 && (
              <span className="absolute left-3 top-3 rounded-full bg-red-500 px-3 py-1 text-xs font-bold uppercase text-white shadow">
                -{pct}%
              </span>
            )}
            <span className="absolute left-3 top-12 rounded-full bg-primary px-3 py-1 text-xs font-bold uppercase text-white shadow">
              Pack · {items.length} produit{items.length > 1 ? "s" : ""}
            </span>
          </div>
        </div>

        {/* Details */}
        <div className="flex flex-col">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-primary">
            <Flame className="h-4 w-4" />
            Offre limitée
            {offer.start_time && (
              <span className="text-muted-foreground">
                · lancement le{" "}
                {new Date(offer.start_time).toLocaleDateString("fr-FR")}
              </span>
            )}
          </div>
          <h1 className="mt-2 text-2xl font-extrabold text-foreground sm:text-3xl">
            {offer.title}
          </h1>
          {offer.description && (
            <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-muted-foreground">
              {offer.description}
            </p>
          )}

          <div className="mt-5">{priceBlock}</div>

          {savings > 0 && (
            <p className="mt-1.5 text-sm text-muted-foreground">
              Économisez{" "}
              <strong className="text-green-600">{formatMAD(savings)}</strong>{" "}
              en prenant le pack complet.
            </p>
          )}

          {/* Countdown */}
          {mounted && !ended && (
            <div className="mt-5 rounded-xl border border-border bg-canvas p-4">
              <div className="flex items-center gap-2 text-xs font-semibold text-muted-foreground">
                <Clock className="h-4 w-4 text-primary" />
                {notStarted ? "L'offre démarre dans" : "L'offre se termine dans"}
              </div>
              <div className="mt-2 flex items-center gap-1.5">
                {countdownCells.map((c) => (
                  <div
                    key={c.l}
                    className="flex flex-col items-center rounded-lg bg-navy px-3 py-1.5"
                  >
                    <span className="text-lg font-bold tabular-nums text-white">
                      {pad(c.v)}
                    </span>
                    <span className="text-[9px] uppercase text-white/60">
                      {c.l}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Stock */}
          {offer.total_stock > 0 && (
            <div className="mt-4">
              <div className="flex justify-between text-xs text-muted-foreground">
                <span>
                  Restant :{" "}
                  <strong className="text-destructive">{remaining}</strong>
                </span>
                <span>
                  Vendus : <strong className="text-foreground">{offer.sold_count}</strong>/
                  {offer.total_stock}
                </span>
              </div>
              <div className="mt-1 h-2 w-full overflow-hidden rounded-full bg-border">
                <div
                  className="h-full rounded-full bg-primary"
                  style={{ width: `${Math.min(100, progress)}%` }}
                />
              </div>
            </div>
          )}

          <div className="mt-5 flex flex-col gap-3 sm:flex-row">
            <button
              type="button"
              onClick={addBundleToCart}
              disabled={ended}
              className="inline-flex flex-1 items-center justify-center gap-2 rounded-full bg-charcoal px-6 py-3.5 text-sm font-semibold text-white transition-colors hover:bg-navy disabled:cursor-not-allowed disabled:bg-muted"
            >
              <ShoppingCart className="h-4 w-4" />
              {ended ? "Offre terminée" : "Ajouter le pack au panier"}
            </button>
            <a
              href={whatsappHref}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex flex-1 items-center justify-center gap-2 rounded-full bg-green-500 px-6 py-3.5 text-sm font-semibold text-white transition-colors hover:bg-green-600"
            >
              <MessageCircle className="h-4 w-4" />
              Commander via WhatsApp
            </a>
          </div>

          <div className="mt-4 flex items-start gap-2 rounded-lg bg-green-50 px-3 py-2.5 text-xs text-green-800">
            <CheckSquare className="mt-0.5 h-4 w-4 shrink-0 text-green-600" />
            <span>
              Un seul paiement pour tout le pack. Prix de gros garanti par
              rapport aux produits achetés séparément.
            </span>
          </div>
        </div>
      </div>

      {/* Included products breakdown */}
      <section className="mt-10">
        <h2 className="text-lg font-extrabold text-foreground">
          Contenu du pack ({items.length})
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          {formatMAD(originalPrice)} de produits inclus pour seulement{" "}
          {formatMAD(bundlePrice)}.
        </p>

        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {items.map((it, idx) => {
            const p = products.find((x) => x.id === it.product_id);
            if (!p) {
              return (
                <div
                  key={it.product_id ?? idx}
                  className="rounded-xl border border-border bg-white p-4"
                >
                  <p className="text-sm font-medium text-muted-foreground">
                    Produit indisponible
                  </p>
                </div>
              );
            }
            const specsEntries = Object.entries(p.technical_specs ?? {})
              .filter(([, v]) => v !== "" && v !== null)
              .slice(0, 3);
            return (
              <div
                key={p.id}
                className="flex flex-col overflow-hidden rounded-xl border border-border bg-white transition-shadow hover:shadow-lg"
              >
                <div className="relative aspect-square w-full bg-canvas">
                  <StoreImage
                    src={p.images?.[0]}
                    alt={p.title}
                    width={256}
                    height={256}
                    fallbackText="Produit"
                    className="h-full w-full object-contain p-3"
                  />
                </div>
                <div className="flex flex-1 flex-col p-3">
                  <Link
                    href={`/products/${p.slug}`}
                    className="line-clamp-2 text-sm font-semibold text-foreground hover:text-primary"
                  >
                    {p.title}
                  </Link>
                  <p className="mt-1 text-sm font-semibold text-primary">
                    {formatMAD(Number(p.price))}
                  </p>
                  {specsEntries.length > 0 && (
                    <div className="mt-2 space-y-1">
                      {specsEntries.map(([k, v]) => (
                        <p
                          key={k}
                          className="text-[11px] text-muted-foreground line-clamp-1"
                        >
                          {String(k).replace(/[_-]+/g, " ")} :{" "}
                          <span className="text-foreground">{String(v)}</span>
                        </p>
                      ))}
                    </div>
                  )}
                  <Link
                    href={`/products/${p.slug}`}
                    className="mt-3 text-xs font-semibold text-primary hover:text-primary/80"
                  >
                    Voir le produit →
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}