"use client";

import { ArrowDownAZ, ArrowUpAZ, RefreshCw } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import ProductCard from "@/components/store/ProductCard";
import Pagination from "@/components/store/Pagination";
import type { CatalogPageData } from "@/lib/store-data";
import type { Category } from "@/types";

function catQs(
  slug: string,
  sub: string | null,
  sort: "asc" | "desc" | null,
  page?: number
): string {
  const q = new URLSearchParams();
  if (sub) q.set("sub", sub);
  if (sort) q.set("sort", sort);
  if (page && page > 1) q.set("page", String(page));
  return q.toString();
}

interface CategoryPageClientProps {
  slug: string;
  data: CatalogPageData;
  categories: Category[];
  /** Resolved category (from the slug), `null` when the slug is unknown. */
  category: Category | null;
  /** Active subcategory id (`?sub=`), `null` for the whole tree. */
  subFilter: string | null;
  sort: "asc" | "desc" | null;
}

export default function CategoryPageClient({
  slug,
  data,
  categories,
  category,
  subFilter,
  sort,
}: CategoryPageClientProps) {
  const router = useRouter();
  const products = data.products ?? [];
  const loaded = data.products !== undefined;

  const subcategories = category
    ? categories.filter((c) => c.parent_id === category.id)
    : [];
  const currentName = category?.name ?? "Catégorie";

  const subHref = (sub: string | null) =>
    `/categories/${slug}?${catQs(slug, sub, sort, 1)}`;

  const sortHref = (s: "asc" | "desc") =>
    `/categories/${slug}?${catQs(
      slug,
      subFilter,
      sort === s ? null : s,
      1
    )}`;

  return (
    <div className="mx-auto max-w-7xl px-4 py-6">
      <nav className="mb-5 flex items-center gap-1.5 text-sm text-muted-foreground">
        <Link href="/" className="hover:text-primary">
          Accueil
        </Link>
        <span className="capitalize">
          <span className="text-foreground">{currentName}</span>
        </span>
      </nav>

      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-extrabold text-foreground">{currentName}</h1>
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-0.5 rounded-full border border-border bg-white p-0.5">
            <Link
              href={sortHref("asc")}
              className={`flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold transition-colors ${
                sort === "asc"
                  ? "bg-primary text-white"
                  : "text-muted-foreground hover:bg-canvas"
              }`}
            >
              <ArrowUpAZ className="h-3.5 w-3.5" />
              Prix croissant
            </Link>
            <Link
              href={sortHref("desc")}
              className={`flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold transition-colors ${
                sort === "desc"
                  ? "bg-primary text-white"
                  : "text-muted-foreground hover:bg-canvas"
              }`}
            >
              <ArrowDownAZ className="h-3.5 w-3.5" />
              Prix décroissant
            </Link>
          </div>
        </div>
      </div>

      {subcategories.length > 0 && (
        <div className="mb-2 flex items-center overflow-x-auto whitespace-nowrap space-x-2 py-2 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          <Link
            href={subHref(null)}
            className={`shrink-0 rounded-full px-4 py-1.5 text-sm font-semibold transition-colors ${
              subFilter === null
                ? "bg-navy text-white"
                : "bg-white text-muted-foreground border border-border hover:text-primary"
            }`}
          >
            Tous
          </Link>
          {subcategories.map((sub) => (
            <Link
              key={sub.id}
              href={subHref(sub.id)}
              className={`shrink-0 rounded-full px-4 py-1.5 text-sm font-semibold transition-colors ${
                subFilter === sub.id
                  ? "bg-navy text-white"
                  : "bg-white text-muted-foreground border border-border hover:text-primary"
              }`}
            >
              {sub.name}
            </Link>
          ))}
        </div>
      )}

      <div className="mb-3 flex items-center gap-2 text-sm text-muted-foreground">
        <span className="inline-flex items-center gap-1">
          {loaded
            ? data.totalCount + " produit" + (data.totalCount > 1 ? "s" : "")
            : "Chargement"}
        </span>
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
              className="mt-6 inline-flex items-center gap-2 rounded-full bg-charcoal px-6 py-3 text-sm font-semibold text-white hover:bg-navy"
            >
              <RefreshCw className="h-4 w-4" />
              Réessayer
            </button>
          ) : (
            <Link
              href="/"
              className="mt-6 inline-block rounded-full bg-charcoal px-6 py-3 text-sm font-semibold text-white hover:bg-navy"
            >
              Retour à l&apos;accueil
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
            params={{ sub: subFilter ?? "", sort: sort ?? "" }}
          />
        </>
      )}
    </div>
  );
}