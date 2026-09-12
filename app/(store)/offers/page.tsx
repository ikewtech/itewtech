import type { Metadata } from "next";
import Link from "next/link";
import DealCard from "@/components/store/DealCard";
import { fetchActiveOffers, fetchOfferProductsByIds } from "@/lib/supabase";
import type { OfferItem, Product, SpecialOffer } from "@/types";

// ISR: offer cards are prerendered and revalidated every 30s (admin edits
// also revalidate /offers immediately). The countdown ticking is pure
// client-side (DealCard), so staleness never blocks the display.
export const revalidate = 30;

interface OfferView {
  id: string;
  title: string;
  slug: string;
  price: number;
  oldPrice: number;
  sold: number;
  total: number;
  endsAt: string;
  image: string | null;
}

function resolveItems(offer: SpecialOffer): OfferItem[] {
  return offer.items?.length
    ? offer.items
    : offer.product_id
      ? [{ product_id: offer.product_id, quantity: 1 }]
      : [];
}

function numberOrNull(v: number | null | undefined): number {
  return typeof v === "number" && v > 0 ? v : 0;
}

export const metadata: Metadata = {
  title: "Offres & Packs — IKEWTECH",
  description:
    "Packs et offres spéciales à durée limitée chez IKEWTECH. Des kits complets à prix de gros, livrés partout au Maroc.",
};

async function loadDealViews(): Promise<OfferView[]> {
  try {
    const offers = await fetchActiveOffers();
    const wantedIds = Array.from(
      new Set(offers.flatMap((o) => resolveItems(o).map((i) => i.product_id)))
    );
    let products: Product[] = [];
    if (wantedIds.length) {
      try {
        products = await fetchOfferProductsByIds(wantedIds);
      } catch {
        products = [];
      }
    }
    return offers.map((offer) => {
      const items = resolveItems(offer);
      const firstProduct =
        items[0] && products.find((p) => p.id === items[0].product_id);
      const itemsOriginal = items.reduce((sum, it) => {
        const p = products.find((x) => x.id === it.product_id);
        return sum + (p ? Number(p.price) * (it.quantity || 1) : 0);
      }, 0);
      return {
        id: offer.id,
        title: offer.title ?? firstProduct?.title ?? "Offre spéciale",
        slug: offer.slug ?? firstProduct?.slug ?? "",
        price: Number(offer.bundle_price ?? offer.discount_price),
        oldPrice:
          Number(offer.original_price) > 0
            ? Number(offer.original_price)
            : itemsOriginal ||
              numberOrNull(firstProduct?.old_price) ||
              numberOrNull(firstProduct?.price),
        sold: offer.sold_count,
        total: offer.total_stock,
        endsAt: offer.end_time,
        image:
          offer.banner_url ??
          offer.image_url ??
          (firstProduct?.images?.[0] ?? null),
      };
    });
  } catch {
    return [];
  }
}

export default async function OffersPage() {
  const dealViews = await loadDealViews();

  return (
    <div className="mx-auto max-w-7xl px-4 py-6">
      <nav className="mb-3 flex items-center gap-1.5 text-sm text-muted-foreground">
        <Link href="/" className="hover:text-primary">
          Accueil
        </Link>
        <span>→</span>
        <span className="text-foreground">Offres</span>
      </nav>
      <h1 className="text-2xl font-extrabold text-foreground">
        Offres &amp; Packs
      </h1>
      <p className="mt-1 text-muted-foreground">
        Packs complets et promotions à durée limitée — dépêchez-vous !
      </p>

      {dealViews.length === 0 ? (
        <div className="mt-8 rounded-xl border border-border bg-white py-16 text-center">
          <p className="font-semibold text-foreground">
            Aucune offre spéciale en cours
          </p>
          <p className="mt-1 text-sm text-muted-foreground">
            Revenez bientôt pour profiter de nos promotions.
          </p>
        </div>
      ) : (
        <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5">
          {dealViews.map((deal) => (
            <DealCard key={deal.id} {...deal} />
          ))}
        </div>
      )}
    </div>
  );
}