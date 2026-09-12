"use client";

import { useEffect, useMemo, useState } from "react";
import { Search, X } from "lucide-react";
import Link from "next/link";
import { SEARCH_CATALOG_LIMIT } from "@/lib/supabase";
import type { Category, Product } from "@/types";

interface CatalogEntry {
  title: string;
  slug: string;
  sku: string;
  price: number;
  category: string;
}

export default function SearchBar() {
  const [query, setQuery] = useState("");
  const [catalog, setCatalog] = useState<CatalogEntry[]>([]);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        const mod = await import("@/lib/supabase");
        // One query failing on a flaky network must not blank search —
        // settle each independently so results still work if one succeeds.
        const [productsRes, categoriesRes] = await Promise.allSettled([
          mod.fetchProductCards(SEARCH_CATALOG_LIMIT),
          mod.fetchCategories(),
        ]);
        if (cancelled) return;
        const products = productsRes.status === "fulfilled"
          ? (productsRes.value as Product[])
          : [];
        const categories = categoriesRes.status === "fulfilled"
          ? (categoriesRes.value as Category[])
          : [];
        const lookup = new Map<string, string>(
          (categories as Category[]).map((c) => [c.id, c.name])
        );
        setCatalog(
          products.map((p) => ({
            title: p.title,
            slug: p.slug,
            sku: p.sku ?? "",
            price: Number(p.price),
            category: p.category_id ? lookup.get(p.category_id) ?? "" : "",
          }))
        );
      } catch {
        // leave catalog empty — search simply returns no results
      }
    }
    load();
    return () => {
      cancelled = true;
    };
  }, []);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    return catalog
      .filter(
        (p) =>
          p.title.toLowerCase().includes(q) ||
          p.sku.toLowerCase().includes(q) ||
          p.category.toLowerCase().includes(q)
      )
      .slice(0, 6);
  }, [query, catalog]);

  return (
    <div className="relative w-full max-w-xl">
      <div className="relative">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Rechercher un composant, capteur, carte..."
          className="h-10 w-full rounded-full border border-border bg-canvas pl-9 pr-9 text-sm text-foreground outline-none transition-shadow focus:border-primary focus:ring-2 focus:ring-primary/30"
        />
        {query && (
          <button
            type="button"
            onClick={() => setQuery("")}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
            aria-label="Effacer la recherche"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      {results.length > 0 && (
        <div className="absolute left-0 right-0 top-full z-50 mt-2 overflow-hidden rounded-xl border border-border bg-white shadow-lg">
          <ul className="max-h-80 divide-y divide-border overflow-y-auto">
            {results.map((p) => (
              <li key={p.sku || p.slug}>
                <Link
                  href={`/products/${p.slug}`}
                  onClick={() => setQuery("")}
                  className="flex items-center gap-3 px-4 py-3 hover:bg-canvas"
                >
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-foreground">
                      {p.title}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {p.category} · SKU {p.sku}
                    </p>
                  </div>
                  <span className="shrink-0 text-sm font-semibold text-primary">
                    {p.price.toLocaleString("fr-FR", {
                      minimumFractionDigits: 2,
                    })}{" "}
                    DH
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}