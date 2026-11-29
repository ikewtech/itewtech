import { pageMetadata } from "@/lib/seo";
import BlogIndexClient from "@/components/store/BlogIndexClient";
import { fetchBlogPosts } from "@/lib/supabase";

export const revalidate = 30;

export const metadata = pageMetadata({
  path: "/blog",
  title: "Blog & Tutoriels",
  description: "Guides et tutoriels en français sur Arduino, ESP32, l’électronique, la robotique et l’impression 3D.",
});

interface BlogPageProps {
  searchParams: Promise<{ search?: string; category?: string }>;
}

export default async function BlogPage({ searchParams }: BlogPageProps) {
  const [sp, posts] = await Promise.all([
    searchParams,
    fetchBlogPosts().catch(() => undefined),
  ]);
  return (
    <BlogIndexClient
      initialPosts={posts}
      initialSearch={sp.search ?? ""}
      initialCategory={sp.category ?? null}
    />
  );
}
