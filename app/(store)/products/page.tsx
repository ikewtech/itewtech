import type { Metadata } from "next";
import { pageMetadata, pageNumber, paginatedPath } from "@/lib/seo";
import CatalogClient from "@/components/store/CatalogClient";
import { expandCategoryIds, getCatalogPage, getSidebarCategories } from "@/lib/store-data";
import { CATALOG_SORTS, type CatalogSort } from "@/lib/supabase";

interface ProductsPageProps {
  searchParams: Promise<{ page?: string; cat?: string; sort?: string }>;
}

export async function generateMetadata({ searchParams }: ProductsPageProps): Promise<Metadata> {
  const { page } = await searchParams;
  return pageMetadata({
    path: paginatedPath("/products", pageNumber(page)),
    title: "Boutique",
    description: "Composants électroniques, cartes Arduino et ESP32, capteurs, moteurs et packs STEM. Livraison partout au Maroc.",
  });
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

  const page = pageNumber(sp.page);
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
