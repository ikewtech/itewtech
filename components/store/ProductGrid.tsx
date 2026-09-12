"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowRight } from "lucide-react";
import Link from "next/link";
import ProductCard from "./ProductCard";
import { ProductGridSkeleton } from "./skeletons";
import type { Product } from "@/types";

const MAX_PRODUCTS = 20;

interface ProductCollection {
  new: Product[];
  top: Product[];
  promo: Product[];
}

const EMPTY_DATA: ProductCollection = {
  new: [],
  top: [],
  promo: [],
};

interface ProductGridProps {
  /** Pre-rendered by the server (ISR). Falls back to client fetch when undefined. */
  initialData?: ProductCollection;
}

/** Combine all sections into a single de-duplicated grid list. */
function mergeUnique(collections: ProductCollection): Product[] {
  const seen = new Set<string>();
  return ([] as Product[])
    .concat(collections.new, collections.top, collections.promo)
    .filter((p) => {
      if (seen.has(p.id)) return false;
      seen.add(p.id);
      return true;
    });
}

export default function ProductGrid({ initialData }: ProductGridProps) {
  const [data, setData] = useState<ProductCollection>(
    initialData ?? EMPTY_DATA
  );
  const [loading, setLoading] = useState(initialData === undefined);
  const [hasError, setHasError] = useState(false);
  const mountedRef = useRef(true);

  const load = async () => {
    let failed = false;
    const next = { ...EMPTY_DATA };
    try {
      const mod = await import("@/lib/supabase");
      // Fetch each section independently so a single failed query on a flaky
      // mobile network never blanks the whole grid.
      const section = async (
        fetchFn: () => Promise<Product[]>,
        transform?: (items: Product[]) => Product[]
      ) => {
        try {
          const items = (await fetchFn()) ?? [];
          return transform ? transform(items) : items;
        } catch {
          failed = true;
          return [];
        }
      };
      const [newProducts, topProducts, promoProducts] = await Promise.all([
        section(() => mod.fetchNewProducts(MAX_PRODUCTS)),
        section(() => mod.fetchTopProducts(MAX_PRODUCTS)),
        section(() => mod.fetchPromoProducts(MAX_PRODUCTS), (items) =>
          items.filter((p) => p.old_price && p.old_price > p.price)
        ),
      ]);
      next.new = newProducts;
      next.top = topProducts;
      next.promo = promoProducts;
    } catch {
      failed = true;
    } finally {
      if (mountedRef.current) {
        setData(next);
        setHasError(failed);
        setLoading(false);
      }
    }
  };

  useEffect(() => {
    // SSR already delivered the data — skip the client fetch entirely.
    if (initialData !== undefined) return;
    mountedRef.current = true;
    load().catch(() => {});
    return () => {
      mountedRef.current = false;
    };
  }, [initialData]);

  const products = mergeUnique(data);

  return (
    <div className="bg-white p-4 rounded-xl border border-border">
      <div>
        {loading ? (
          <ProductGridSkeleton count={10} />
        ) : products.length === 0 ? (
          <div className="py-16 text-center">
            <p className="font-semibold text-foreground">
              {hasError
                ? "Impossible de charger les produits"
                : "Aucun produit disponible"}
            </p>
            <p className="mt-1 text-sm text-muted-foreground">
              {hasError
                ? "Vérifiez votre connexion puis réessayez."
                : "De nouveaux produits arrivent bientôt."}
            </p>
            {hasError && (
              <button
                type="button"
                onClick={() => {
                  setLoading(true);
                  load().catch(() => {});
                }}
                className="mt-5 inline-flex items-center gap-2 rounded-full bg-charcoal px-6 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-primary"
              >
                Réessayer
              </button>
            )}
          </div>
        ) : (
          <>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5">
              {products.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
            <div className="mt-6 text-center">
              <Link
                href="/products"
                className="inline-flex items-center gap-2 rounded-full border border-border bg-white px-6 py-3 text-sm font-semibold text-foreground transition-colors hover:border-primary hover:text-primary"
              >
                Voir tout
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </>
        )}
      </div>
    </div>
  );
}