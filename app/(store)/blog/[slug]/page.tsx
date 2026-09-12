import type { Metadata } from "next";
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
  try {
    const post = await getBlogPostBySlug(slug);
    if (post) {
      const image = post.featured_image ?? post.cover_image;
      return {
        title: post.title,
        description:
          post.excerpt ||
          post.content?.replace(/<[^>]*>/g, "")?.slice(0, 160) ||
          "Article IKEWTECH",
        authors: post.author ? [{ name: post.author }] : undefined,
        openGraph: {
          type: "article",
          title: post.title,
          authors: post.author ? [post.author] : undefined,
          publishedTime: post.published_at || post.created_at,
          images: image
            ? [
                {
                  url: image,
                  width: 1200,
                  height: 630,
                  alt: post.title,
                },
              ]
            : undefined,
        },
      };
    }
  } catch {
    // fall back below
  }
  return { title: "Article" };
}

export default async function BlogPostPage({ params }: Props) {
  const { slug } = await params;
  const post = await getBlogPostBySlug(slug);
  if (!post) notFound();
  // Sticky sidebar gets the recent posts (card columns only, server-side).
  const posts = await getRecentPosts(20);
  return <BlogPostClient post={post} posts={posts} />;
}