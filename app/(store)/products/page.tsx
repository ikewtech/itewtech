import type { Metadata } from "next";
import CatalogClient from "@/components/store/CatalogClient";
import { expandCategoryIds, getCatalogPage, getSidebarCategories } from "@/lib/store-data";
import { CATALOG_SORTS, type CatalogSort } from "@/lib/supabase";

export const metadata: Metadata = {
  title: "Boutique",
  description:
    "Parcourez toute notre gamme de composants électroniques, cartes Arduino, ESP32, capteurs, moteurs et packs STEM. Livraison rapide partout au Maroc.",
  openGraph: {
    title: "Boutique - IKEWTECH",
    description:
      "Composants électroniques, cartes Arduino, ESP32, capteurs, moteurs et packs STEM à Kénitra, Maroc.",
  },
};

interface ProductsPageProps {
  searchParams: Promise<{ page?: string; cat?: string; sort?: string }>;
}

function toSort(raw: string | undefined): CatalogSort {
  return raw && (CATALOG_SORTS as readonly string[]).includes(raw)
    ? (raw as CatalogSort)
    : "new";
}

export default async function ProductsPage({
  searchParams,
}: ProductsPageProps) {
  const sp = await searchParams;

  const rawPage = Number.parseInt(sp.page ?? "1", 10);
  const page = Number.isFinite(rawPage) && rawPage > 0 ? rawPage : 1;
  const sort = toSort(sp.sort);
  // `cat` is a parent-category id; "all" / empty means "no filter".
  const cat = sp.cat && sp.cat !== "all" ? sp.cat : null;

  const categories = await getSidebarCategories();
  const categoryIds = cat ? expandCategoryIds(categories, cat) : null;

  const data = await getCatalogPage({ page, sort, categoryIds });

  return (
    <CatalogClient
      data={data}
      categories={categories}
      categoryFilter={cat}
      sort={sort}
    />
  );
}