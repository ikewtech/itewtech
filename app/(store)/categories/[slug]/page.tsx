import type { Metadata } from "next";
import { breadcrumbs, detailPath, pageMetadata, pageNumber, paginatedPath } from "@/lib/seo";
import JsonLd from "@/components/store/JsonLd";
import { notFound } from "next/navigation";
import CategoryPageClient from "@/components/store/CategoryPageClient";
import { expandCategoryIds, getCatalogPage, getStoreCategories } from "@/lib/store-data";
import type { CatalogSort } from "@/lib/supabase";

interface Props {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ page?: string; sub?: string; sort?: string }>;
}

export async function generateMetadata({ params, searchParams }: Props): Promise<Metadata> {
  const [{ slug }, filters] = await Promise.all([params, searchParams]);
  const categories = await getStoreCategories();
  const category = categories.find((item) => item.slug === slug);
  if (!category) notFound();
  const path = detailPath("categories", category.slug);
  return pageMetadata({
    path: paginatedPath(path, pageNumber(filters.page)),
    title: category.name,
    description: `Explorez la gamme ${category.name} chez IKEWTECH à Kénitra. Livraison partout au Maroc.`,
  });
}

type CategorySort = "asc" | "desc" | null;

function toCatalogSort(sort: CategorySort): CatalogSort {
  if (sort === "asc") return "price_asc";
  if (sort === "desc") return "price_desc";
  return "new";
}

export default async function CategoryPage({ params, searchParams }: Props) {
  const { slug } = await params;
  const sp = await searchParams;

  const page = pageNumber(sp.page);
  const sort = sp.sort === "asc" || sp.sort === "desc" ? sp.sort : null;

  const categories = await getStoreCategories();
  const cat = categories.find((c) => c.slug === slug);
  if (!cat) notFound();

  // Products are fetched server-side as a `.range()` slice, page-by-page —
  // pagination never silently hides products once the tree outgrows a page.
  const treeIds = expandCategoryIds(categories, cat.id);
  const subFilter = sp.sub && treeIds.includes(sp.sub) ? sp.sub : null;
  const categoryIds = subFilter ? [subFilter] : treeIds;

  const data = await getCatalogPage({
    page,
    sort: toCatalogSort(sort),
    categoryIds,
  });

  return (
    <>
      <JsonLd nodes={[breadcrumbs([
        { name: "Boutique", path: "/products" },
        { name: cat.name, path: detailPath("categories", cat.slug) },
      ])]} />
      <CategoryPageClient
        slug={slug}
        data={data}
        categories={categories}
        category={cat}
        subFilter={subFilter}
        sort={sort}
      />
    </>
  );
}
