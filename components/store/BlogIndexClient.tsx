"use client";

import { useEffect, useMemo, useState } from "react";
import BlogCard from "@/components/store/BlogCard";
import BlogSidebar from "@/components/store/BlogSidebar";
import { fetchBlogPosts } from "@/lib/supabase";
import { useSiteSettings } from "@/lib/site-settings-context";
import type { BlogPost } from "@/types";

interface BlogIndexClientProps {
  initialPosts?: BlogPost[];
  initialSearch?: string;
  initialCategory?: string | null;
}

export default function BlogIndexClient({
  initialPosts,
  initialSearch = "",
  initialCategory = null,
}: BlogIndexClientProps) {
  const [fallbackPosts, setPosts] = useState<BlogPost[]>([]);
  const posts = initialPosts ?? fallbackPosts;
  const [search, setSearch] = useState(initialSearch);
  const [activeCategory, setActiveCategory] = useState<string | null>(
    initialCategory
  );
  const [fallbackLoaded, setLoaded] = useState(false);
  const loaded = initialPosts !== undefined || fallbackLoaded;
  const settings = useSiteSettings();

  useEffect(() => {
    if (initialPosts !== undefined) return;
    let cancelled = false;
    (async () => {
      try {
        const data = await fetchBlogPosts();
        if (!cancelled && Array.isArray(data)) setPosts(data as BlogPost[]);
      } catch {
        // keep defaults
      }
      if (!cancelled) setLoaded(true);
    })();
    return () => {
      cancelled = true;
    };
  }, [initialPosts]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return posts.filter((p) => {
      if (activeCategory && p.category !== activeCategory) return false;
      if (!q) return true;
      const haystack = [
        p.title,
        p.excerpt ?? "",
        (p.category ?? "").trim(),
        (p.tags ?? []).join(" "),
      ]
        .join(" ")
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [posts, search, activeCategory]);

  const aboutTitle = settings.about_blog_title;
  const aboutText = settings.about_blog_text;

  return (
    <div className="mx-auto max-w-7xl px-4 py-6">
      <div className="mb-8 max-w-2xl">
        <h1 className="text-2xl font-extrabold text-foreground sm:text-3xl">
          Blog IKEWTECH
        </h1>
        <p className="mt-1 text-muted-foreground">
          Guides techniques, tutoriels Arduino / ESP32, robotique et impression
          3D.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1fr)_320px]">
        {/* ── Left: article grid ─────────────────────────── */}
        <div>
          {loaded && filtered.length === 0 ? (
            <div className="rounded-xl border border-border bg-white py-16 text-center">
              <p className="font-semibold text-foreground">
                Aucun article trouvé
              </p>
              {(search || activeCategory) && (
                <p className="mt-1 text-sm text-muted-foreground">
                  Essayez un autre mot-clé ou retirez le filtre de catégorie.
                </p>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {filtered.map((post) => (
                <BlogCard key={post.id} post={post} />
              ))}
            </div>
          )}
        </div>

        {/* ── Right: sticky sidebar ──────────────────────── */}
        <BlogSidebar
          posts={posts}
          aboutTitle={aboutTitle}
          aboutText={aboutText}
          searchValue={search}
          onSearchChange={setSearch}
          activeCategory={activeCategory}
          onCategoryChange={setActiveCategory}
        />
      </div>
    </div>
  );
}
