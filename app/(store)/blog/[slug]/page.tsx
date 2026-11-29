import type { Metadata } from "next";
import { absoluteUrl, breadcrumbs, detailPath, pageMetadata, seoImage, seoText, siteName } from "@/lib/seo";
import JsonLd from "@/components/store/JsonLd";
import { notFound } from "next/navigation";
import BlogPostClient from "@/components/store/BlogPostClient";
import { getBlogPostBySlug, getRecentPosts } from "@/lib/store-data";

// ISR: article body + sidebar are prerendered and revalidated every 30s — no
// client-side Supabase round-trip after first paint.
export const revalidate = 30;

interface Props {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const post = await getBlogPostBySlug(slug);
  if (!post) notFound();
  return pageMetadata({
    path: detailPath("blog", post.slug),
    title: post.title,
    description: (seoText(post.excerpt) ?? seoText(post.content))?.slice(0, 160) ?? post.title,
    image: post.featured_image ?? post.cover_image ?? post.images?.[0],
    article: { author: post.author, publishedAt: post.published_at || post.created_at },
  });
}

export default async function BlogPostPage({ params }: Props) {
  const { slug } = await params;
  const post = await getBlogPostBySlug(slug);
  if (!post) notFound();
  // Sticky sidebar gets the recent posts (card columns only, server-side).
  const posts = await getRecentPosts(20);
  const path = detailPath("blog", post.slug);
  const url = absoluteUrl(path);
  return (
    <>
      <JsonLd nodes={[
        breadcrumbs([{ name: "Blog", path: "/blog" }, { name: post.title, path }]),
        {
          "@type": "BlogPosting",
          "@id": `${url}#article`,
          mainEntityOfPage: url,
          headline: post.title,
          description: seoText(post.excerpt),
          image: seoImage(post.featured_image ?? post.cover_image ?? post.images?.[0]),
          datePublished: post.published_at || post.created_at,
          inLanguage: "fr-MA",
          author: post.author
            ? post.author.trim().toLowerCase() === siteName.toLowerCase()
              ? { "@id": absoluteUrl("/#organization") }
              : { "@type": "Person", name: post.author }
            : undefined,
          publisher: { "@id": absoluteUrl("/#organization") },
        },
      ]} />
      <BlogPostClient post={post} posts={posts} />
    </>
  );
}
