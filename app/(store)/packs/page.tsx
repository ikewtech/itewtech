import ProductCard from "@/components/store/ProductCard";
import { fetchPacks } from "@/lib/supabase";
import type { Product } from "@/types";

// ISR: pack cards are prerendered and revalidated every 30s (product edits
// revalidate "/" immediately).
export const revalidate = 30;

export default async function PacksPage() {
  let packs: Product[] = [];
  try {
    packs = (await fetchPacks()) as Product[];
  } catch {
    packs = [];
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-6">
      <h1 className="text-2xl font-extrabold text-foreground">
        Packs &amp; Kits
      </h1>
      <p className="mt-1 text-muted-foreground">
        Kits STEM et packs complets pour apprendre et construire.
      </p>

      {packs.length === 0 ? (
        <div className="mt-8 rounded-xl border border-border bg-white py-16 text-center">
          <p className="font-semibold text-foreground">Aucun pack disponible</p>
        </div>
      ) : (
        <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5">
          {packs.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      )}
    </div>
  );
}