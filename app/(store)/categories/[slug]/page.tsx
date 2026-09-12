import type { Metadata } from "next";
import CategoryPageClient from "@/components/store/CategoryPageClient";
import { expandCategoryIds, getCatalogPage, getSidebarCategories } from "@/lib/store-data";
import type { CatalogSort } from "@/lib/supabase";

interface Props {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ page?: string; sub?: string; sort?: string }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  try {
    const categories = await getSidebarCategories();
    const cat = categories.find((c) => c.slug === slug);
    if (cat) {
      return {
        title: cat.name,
        description: `Découvrez nos ${cat.name} chez IKEWTECH à Kénitra. Livraison rapide partout au Maroc.`,
        alternates: { canonical: `/categories/${cat.slug}` },
      };
    }
  } catch {
    // fall back below
  }
  return { title: "Catégorie" };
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

  const rawPage = Number.parseInt(sp.page ?? "1", 10);
  const page = Number.isFinite(rawPage) && rawPage > 0 ? rawPage : 1;
  const sort = sp.sort === "asc" || sp.sort === "desc" ? sp.sort : null;

  const categories = await getSidebarCategories();
  const cat = categories.find((c) => c.slug === slug) ?? null;

  // Products are fetched server-side as a `.range()` slice, page-by-page —
  // pagination never silently hides products once the tree outgrows a page.
  const treeIds = cat ? expandCategoryIds(categories, cat.id) : [];
  const subFilter = cat && sp.sub && treeIds.includes(sp.sub) ? sp.sub : null;
  const categoryIds = cat ? (subFilter ? [subFilter] : treeIds) : null;

  const data = await getCatalogPage({
    page,
    sort: toCatalogSort(sort),
    categoryIds,
  });

  return (
    <CategoryPageClient
      slug={slug}
      data={data}
      categories={categories}
      category={cat}
      subFilter={subFilter}
      sort={sort}
    />
  );
}