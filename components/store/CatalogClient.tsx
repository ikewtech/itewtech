"use client";

import { useMemo } from "react";
import {
  ArrowDownAZ,
  ArrowUpAZ,
  RefreshCw,
  SlidersHorizontal,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import ProductCard from "@/components/store/ProductCard";
import Pagination from "@/components/store/Pagination";
import type { CatalogSort } from "@/lib/supabase";
import type { CatalogPageData } from "@/lib/store-data";
import type { Category } from "@/types";

const SORTS: { id: CatalogSort; label: string; icon: typeof ArrowUpAZ }[] = [
  { id: "new", label: "Nouveautés", icon: ArrowUpAZ },
  { id: "price_asc", label: "Prix croissant", icon: ArrowUpAZ },
  { id: "price_desc", label: "Prix décroissant", icon: ArrowDownAZ },
];

/** Build the catalog URL query string, normalizing default values away so
    `?cat=&sort=new&page=1` never pollutes shareable links. */
function catalogQs(
  cat: string | null,
  sort: CatalogSort,
  page?: number
): string {
  const q = new URLSearchParams();
  if (cat) q.set("cat", cat);
  if (sort !== "new") q.set("sort", sort);
  if (page && page > 1) q.set("page", String(page));
  return q.toString();
}

interface CatalogClientProps {
  data: CatalogPageData;
  categories: Category[];
  /** Active parent-category id (from `?cat=`), `null` = all. */
  categoryFilter: string | null;
  sort: CatalogSort;
}

export default function CatalogClient({
  data,
  categories,
  categoryFilter,
  sort,
}: CatalogClientProps) {
  const router = useRouter();
  const products = data.products ?? [];
  const loaded = data.products !== undefined;

  // Parent categories drive the pills; filtering by one expands to the whole
  // subtree server-side. Only the display label is needed here.
  const categoryOptions = useMemo(() => {
    return categories
      .filter((c) => !c.parent_id)
      .sort((a, b) => a.display_order - b.display_order)
      .map((c) => ({ id: c.id, name: c.name }));
  }, [categories]);

  const activeLabel =
    categoryFilter === null
      ? "Toutes les catégories"
      : categoryOptions.find((o) => o.id === categoryFilter)?.name ??
        "Toutes les catégories";

  const pillHref = (id: string | null) =>
    `/products?${catalogQs(id, sort, 1)}`;

  const sortHref = (s: CatalogSort) =>
    `/products?${catalogQs(categoryFilter, s, 1)}`;

  return (
    <div className="mx-auto max-w-7xl px-4 py-6">
      <nav className="mb-5 flex items-center gap-1.5 text-sm text-muted-foreground">
        <Link href="/" className="hover:text-primary">
          Accueil
        </Link>
        <span>/</span>
        <span className="text-foreground">Boutique</span>
      </nav>

      <h1 className="mb-5 text-2xl font-extrabold text-foreground">Boutique</h1>

      {/* Category filter pills — single-line horizontal scroll on mobile */}
      <div className="mb-2 flex items-center overflow-x-auto whitespace-nowrap space-x-2 py-2 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        <Link
          href={pillHref(null)}
          className={`shrink-0 rounded-full px-4 py-1.5 text-sm font-semibold transition-colors ${
            categoryFilter === null
              ? "bg-navy text-white"
              : "bg-white text-muted-foreground border border-border hover:text-primary"
          }`}
        >
          Toutes
        </Link>
        {categoryOptions.map((opt) => (
          <Link
            key={opt.id}
            href={pillHref(opt.id)}
            className={`shrink-0 rounded-full px-4 py-1.5 text-sm font-semibold transition-colors ${
              categoryFilter === opt.id
                ? "bg-navy text-white"
                : "bg-white text-muted-foreground border border-border hover:text-primary"
            }`}
          >
            {opt.name}
          </Link>
        ))}
      </div>

      {/* Sort bar */}
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <p className="flex items-center gap-2 text-sm text-muted-foreground">
          <SlidersHorizontal className="h-4 w-4" />
          <span>
            {loaded
              ? data.totalCount + " produit" + (data.totalCount > 1 ? "s" : "")
              : "Chargement"}{" "}
            · {activeLabel}
          </span>
        </p>
        <div className="flex items-center gap-0.5 rounded-full border border-border bg-white p-0.5">
          {SORTS.map((s) => (
            <Link
              key={s.id}
              href={sortHref(s.id)}
              className={`flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold transition-colors ${
                sort === s.id
                  ? "bg-primary text-white"
                  : "text-muted-foreground hover:bg-canvas"
              }`}
            >
              <s.icon className="h-3.5 w-3.5" />
              {s.label}
            </Link>
          ))}
        </div>
      </div>

      {!loaded || products.length === 0 ? (
        <div className="rounded-xl border border-border bg-white py-16 text-center">
          <p className="text-lg font-semibold text-foreground">
            {data.error || !loaded
              ? "Impossible de charger les produits"
              : "Aucun produit trouvé"}
          </p>
          <p className="mt-2 text-sm text-muted-foreground">
            {data.error || !loaded
              ? "Vérifiez votre connexion puis réessayez."
              : "Essayez une autre catégorie ou consultez nos nouveautés."}
          </p>
          {data.error || !loaded ? (
            <button
              type="button"
              onClick={() => router.refresh()}
              className="mt-6 inline-flex items-center gap-2 rounded-full bg-navy px-6 py-3 text-sm font-semibold text-white hover:bg-primary"
            >
              <RefreshCw className="h-4 w-4" />
              Réessayer
            </button>
          ) : (
            <Link
              href="/products"
              className="mt-6 inline-block rounded-full bg-charcoal px-6 py-3 text-sm font-semibold text-white hover:bg-navy"
            >
              Réinitialiser les filtres
            </Link>
          )}
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5">
            {products.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
          <Pagination
            page={data.page}
            pageCount={data.pageCount}
            params={{
              cat: categoryFilter ?? "",
              sort: sort !== "new" ? sort : "",
            }}
          />
        </>
      )}
    </div>
  );
}