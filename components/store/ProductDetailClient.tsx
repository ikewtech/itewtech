"use client";

import { useRef, useState } from "react";
import {
  ChevronRight,
  ChevronLeft,
  Minus,
  Plus,
  ShoppingCart,
  MessageCircle,
  CheckCircle2,
  AlertTriangle,
  PackageSearch,
  ClipboardList,
  LayoutGrid,
} from "lucide-react";
import Link from "next/link";
import OptimizedStoreImage from "./OptimizedStoreImage";
import StoreImage from "./StoreImage";
import { useCartActions } from "@/lib/cart-context";
import { useSiteSettings } from "@/lib/site-settings-context";
import { formatMAD, cn } from "@/lib/utils";
import ProductCard from "@/components/store/ProductCard";
import type { Product, ProductSpecs } from "@/types";

const FALLBACK_WHATSAPP = "212600000000";

type TabId = "specs" | "related";

const TABS: { id: TabId; label: string; icon: typeof ClipboardList }[] = [
  { id: "specs", label: "Spécifications techniques", icon: ClipboardList },
  { id: "related", label: "Produits similaires", icon: LayoutGrid },
];

// Internal/SEO-only keys sometimes stored in technical_specs that must never
// surface on the storefront.
const HIDDEN_SPEC_KEYS = [
  "seo",
  "seo keywords",
  "mots cles",
  "mots cles seo",
  "meta title",
  "meta description",
];

function isRichText(text: string): boolean {
  return /<[a-z][\s\S]*>/i.test(text);
}

export default function ProductDetailClient({
  product,
  related,
}: {
  product: Product;
  related: Product[];
}) {
  const { addItem } = useCartActions();
  const settings = useSiteSettings();
  const [activeImage, setActiveImage] = useState(0);
  const [activeTab, setActiveTab] = useState<TabId>("specs");
  const [quantity, setQuantity] = useState(1);
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const imageSrc = product.images?.[activeImage];
  const relatedRef = useRef<HTMLDivElement>(null);

  // Product + related are pre-rendered by the server (ISR) — no client fetch.
  // On soft navigations between products, reset the in-page gallery/tab state
  // (render-phase adjustment — the documented React pattern for prop changes).
  const [prevProductId, setPrevProductId] = useState(product.id);
  if (prevProductId !== product.id) {
    setPrevProductId(product.id);
    setActiveImage(0);
    setActiveTab("specs");
    setFailedSrc(null);
  }

  // Reset the failed state when the displayed image actually changes
  // (render-phase adjustment — the documented React pattern for prop changes).
  if (failedSrc !== null && failedSrc !== imageSrc) {
    setFailedSrc(null);
  }

  const images = product.images?.length ? product.images : [];
  const hasOffer = product.old_price && product.old_price > product.price;
  const discount =
    hasOffer
      ? Math.round(
          (1 - Number(product.price) / Number(product.old_price)) * 100
        )
      : 0;

  const reference =
    product.reference ||
    (product.sku ? `REF: ${product.sku}` : null);

  const rawStatus =
    product.stock_status ||
    (product.is_in_stock ? "EN STOCK" : "RUPTURE");
  const stockLabel = rawStatus.toUpperCase();
  const stockBadgeCls =
    stockLabel.includes("RUPTURE")
      ? "bg-red-100 text-red-600"
      : stockLabel.includes("COMMANDE")
        ? "bg-amber-100 text-amber-700"
        : "bg-green-100 text-green-700";

  const whatsappNumber = (
    settings.whatsapp || FALLBACK_WHATSAPP
  ).replace(/\D/g, "");

  const addToCart = () => {
    addItem({
      id: product.id,
      title: product.title,
      price: Number(product.price),
      image: images[0],
      sku: product.sku,
    });
  };

  const whatsappHref = `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(
    `Bonjour IKEWTECH, je souhaite commander : ${product.title} (${reference}) x${quantity} à ${formatMAD(Number(product.price))}.`
  )}`;

  const specsMap: ProductSpecs = product.technical_specs ?? product.specs ?? {};
  const specsEntries = Object.entries(specsMap)
    .filter(([, v]) => v !== "")
    .filter(([key]) => {
      const normalized = key.replace(/[_-]+/g, " ").trim().toLowerCase();
      return (
        !HIDDEN_SPEC_KEYS.includes(normalized) &&
        !normalized.includes("seo") &&
        !normalized.includes("mots cles") &&
        !normalized.includes("meta ")
      );
    });
  const features = product.features_list ?? [];
  const description = product.description || "";

  const scrollRelated = (dir: -1 | 1) => {
    relatedRef.current?.scrollBy({ left: dir * 300, behavior: "smooth" });
  };

  return (
    <>
      <div className="mx-auto max-w-7xl px-4 py-6 pb-24 sm:px-6 lg:px-8 lg:pb-6">
      <nav className="mb-5 flex items-center gap-1.5 overflow-x-auto whitespace-nowrap text-sm text-muted-foreground">
        <Link href="/" className="hover:text-primary">
          Accueil
        </Link>
        <ChevronRight className="h-3.5 w-3.5" />
        <span>{product.type === "pack" ? "Kits" : "Produits"}</span>
        <ChevronRight className="h-3.5 w-3.5" />
        <span className="line-clamp-1 text-foreground">{product.title}</span>
      </nav>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-2">
        {/* ── Gallery ─────────────────────────────────────── */}
        <div>
          <div className="relative mx-auto w-full max-w-md overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
            {imageSrc ? (
              failedSrc === imageSrc ? (
                <div className="grid h-72 w-full place-items-center text-lg font-bold text-muted-foreground">
                  {reference}
                </div>
              ) : (
                <OptimizedStoreImage
                  src={imageSrc}
                  alt={product.title}
                  width={900}
                  height={900}
                  priority
                  onError={() => setFailedSrc(imageSrc)}
                  className="h-auto w-full rounded-xl object-cover"
                />
              )
            ) : (
              <div className="grid h-72 w-full place-items-center text-lg font-bold text-muted-foreground">
                {reference}
              </div>
            )}
            {hasOffer && (
              <span className="absolute left-3 top-3 rounded-full bg-primary px-2.5 py-1 text-xs font-bold text-white">
                -{discount}%
              </span>
            )}
          </div>

          {images.length > 1 && (
            <div className="mt-3 flex gap-2 overflow-x-auto pb-1">
              {images.map((img, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => setActiveImage(i)}
                  className={cn(
                    "aspect-square w-20 shrink-0 overflow-hidden rounded-lg border bg-canvas p-1 transition-colors",
                    i === activeImage
                      ? "border-primary ring-2 ring-primary/30"
                      : "border-border hover:border-primary/50"
                  )}
                  aria-label={`Voir l'image ${i + 1}`}
                >
                  <StoreImage
                    src={img}
                    alt={`${product.title} ${i + 1}`}
                    width={80}
                    height={80}
                    fallbackText=""
                    className="h-full w-full object-contain"
                  />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* ── Info ────────────────────────────────────────── */}
        <div>
          <div className="flex flex-wrap items-center gap-2">
            {reference && (
              <span className="inline-flex rounded-full bg-canvas px-3 py-1 text-xs font-semibold text-foreground">
                {reference}
              </span>
            )}
            <span
              className={cn(
                "inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-bold uppercase",
                stockBadgeCls
              )}
            >
              {stockLabel.includes("RUPTURE") ? (
                <AlertTriangle className="h-3.5 w-3.5" />
              ) : stockLabel.includes("COMMANDE") ? (
                <PackageSearch className="h-3.5 w-3.5" />
              ) : (
                <CheckCircle2 className="h-3.5 w-3.5" />
              )}
              {stockLabel}
            </span>
            <span className="rounded-full bg-canvas px-3 py-1 text-xs font-medium uppercase text-muted-foreground">
              {product.type}
            </span>
          </div>

          <h1 className="mt-3 text-2xl font-extrabold text-foreground sm:text-3xl">
            {product.title}
          </h1>

          <div className="mt-4 flex items-baseline gap-3">
            <span className="text-3xl font-extrabold text-primary">
              {formatMAD(Number(product.price))}
            </span>
            {hasOffer && (
              <span className="text-lg text-muted-foreground line-through">
                {formatMAD(Number(product.old_price))}
              </span>
            )}
          </div>

          <div className="mt-6 grid grid-cols-1 gap-3 sm:flex sm:flex-wrap sm:items-center sm:gap-4">
            <div className="flex items-center gap-3 rounded-full border border-border px-2 py-1.5">
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                className="grid h-8 w-8 place-items-center rounded-full text-muted-foreground hover:bg-canvas hover:text-primary"
                aria-label="Diminuer la quantité"
              >
                <Minus className="h-4 w-4" />
              </button>
              <span className="w-6 text-center text-base font-bold text-foreground">
                {quantity}
              </span>
              <button
                type="button"
                onClick={() => setQuantity((q) => q + 1)}
                className="grid h-8 w-8 place-items-center rounded-full text-muted-foreground hover:bg-canvas hover:text-primary"
                aria-label="Augmenter la quantité"
              >
                <Plus className="h-4 w-4" />
              </button>
            </div>

            <button
              type="button"
              onClick={addToCart}
              disabled={!product.is_in_stock}
              className="flex w-full items-center justify-center gap-2 rounded-full bg-charcoal px-6 py-3.5 text-sm font-semibold text-white transition-colors hover:bg-navy disabled:cursor-not-allowed disabled:bg-muted sm:w-auto"
            >
              <ShoppingCart className="h-4 w-4" />
              Ajouter au panier
            </button>

            <a
              href={whatsappHref}
              target="_blank"
              rel="noopener noreferrer"
              className="flex w-full items-center justify-center gap-2 rounded-full bg-green-500 px-6 py-3.5 text-sm font-semibold text-white transition-colors hover:bg-green-600 sm:w-auto"
            >
              <MessageCircle className="h-4 w-4" />
              Commander via WhatsApp
            </a>
          </div>

          {features.length > 0 && (
            <div className="mt-6 rounded-xl border border-border bg-white p-4">
              <h2 className="text-sm font-bold uppercase tracking-wide text-foreground">
                Détails du composant
              </h2>
              <ul className="mt-3 space-y-2">
                {features.map((feature, i) => (
                  <li key={i} className="flex items-start gap-2 text-sm text-muted-foreground">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                    <span>{feature}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>

      {/* ── Tabs ──────────────────────────────────────────── */}
      <div className="mt-12">
        <div className="flex gap-6 overflow-x-auto border-b border-border">
          {TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={cn(
                "flex shrink-0 items-center gap-2 border-b-2 pb-3 text-sm font-bold uppercase tracking-wide transition-colors",
                activeTab === tab.id
                  ? "border-primary text-primary"
                  : "border-transparent text-muted-foreground hover:text-foreground"
              )}
            >
              <tab.icon className="h-4 w-4" />
              {tab.label}
            </button>
          ))}
        </div>

        <div className="space-y-6 px-4 py-6 sm:px-0">
          {activeTab === "specs" && (
            <div className="space-y-6">
              <div>
                <h3 className="text-sm font-bold uppercase tracking-wide text-muted-foreground">
                  Description
                </h3>
                <div className="mt-3 rounded-xl bg-gray-50 p-4 text-sm leading-relaxed text-gray-700">
                  {description ? (
                    isRichText(description) ? (
                      <div
                        className="prose prose-slate max-w-none text-foreground"
                        dangerouslySetInnerHTML={{ __html: description }}
                      />
                    ) : (
                      <div className="whitespace-pre-line leading-relaxed text-gray-700">
                        {description}
                      </div>
                    )
                  ) : (
                    <p className="text-gray-500">
                      Aucune description disponible pour ce produit.
                    </p>
                  )}
                </div>
              </div>

              {specsEntries.length > 0 && (
                <div>
                  <div className="overflow-hidden rounded-xl border border-border bg-white">
                    {specsEntries.map(([key, value], i) => (
                      <div
                        key={key}
                        className={cn(
                          "flex flex-col px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:gap-4",
                          i !== specsEntries.length - 1 && "border-b border-border"
                        )}
                      >
                        <span className="break-words text-wrap text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                          {key.replace(/_/g, " ")}
                        </span>
                        <span className="break-words text-wrap text-sm font-semibold text-foreground">
                          {Array.isArray(value) ? value.join(", ") : String(value)}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {activeTab === "related" && (
            <div>
              {related.length > 0 ? (
                <>
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-bold uppercase tracking-wide text-muted-foreground">
                      Dans la même catégorie
                    </h3>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => scrollRelated(-1)}
                        className="grid h-9 w-9 place-items-center rounded-full border border-border text-muted-foreground hover:border-primary hover:text-primary"
                        aria-label="Précédent"
                      >
                        <ChevronLeft className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => scrollRelated(1)}
                        className="grid h-9 w-9 place-items-center rounded-full border border-border text-muted-foreground hover:border-primary hover:text-primary"
                        aria-label="Suivant"
                      >
                        <ChevronRight className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                  <div
                    ref={relatedRef}
                    className="mt-4 grid w-full grid-flow-col auto-cols-[220px] gap-4 overflow-x-auto pb-2 sm:auto-cols-[240px]"
                  >
                    {related.map((p) => (
                      <ProductCard key={p.id} product={p} />
                    ))}
                  </div>
                </>
              ) : (
                <div className="rounded-xl border border-dashed border-border p-10 text-center">
                  <LayoutGrid className="mx-auto h-10 w-10 text-muted-foreground" />
                  <p className="mt-3 font-semibold text-foreground">
                    Aucun produit similaire
                  </p>
                  <p className="mt-1 text-sm text-muted-foreground">
                    Aucun autre produit n&apos;est disponible dans cette
                    catégorie.
                  </p>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>

    {/* ── Mobile sticky CTA ─────────────────────────────── */}
    <div className="fixed inset-x-0 bottom-16 z-40 border-t border-border bg-white/95 px-4 py-3 backdrop-blur lg:hidden">
      <div className="mx-auto flex max-w-7xl items-center gap-3">
        <span className="shrink-0 text-lg font-extrabold text-primary">
          {formatMAD(Number(product.price))}
        </span>
        <button
          type="button"
          onClick={addToCart}
          disabled={!product.is_in_stock}
          className="flex flex-1 items-center justify-center gap-2 rounded-full bg-charcoal py-3 text-sm font-semibold text-white transition-colors hover:bg-navy disabled:cursor-not-allowed disabled:bg-muted"
        >
          <ShoppingCart className="h-4 w-4" />
          Ajouter au panier
        </button>
      </div>
    </div>
    </>
  );
}
