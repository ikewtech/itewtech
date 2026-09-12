"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Search } from "lucide-react";
import { cn } from "@/lib/utils";
import type { BlogPost } from "@/types";

interface BlogSidebarProps {
  posts: BlogPost[];
  aboutTitle: string;
  aboutText: string;
  searchValue?: string;
  onSearchChange?: (q: string) => void;
  activeCategory?: string | null;
  onCategoryChange?: (c: string | null) => void;
}

export default function BlogSidebar({
  posts,
  aboutTitle,
  aboutText,
  searchValue,
  onSearchChange,
  activeCategory,
  onCategoryChange,
}: BlogSidebarProps) {
  const router = useRouter();
  const navigateMode = !onSearchChange;
  const [localSearch, setLocalSearch] = useState("");

  const currentSearch = navigateMode ? localSearch : searchValue ?? "";

  const submitSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const q = currentSearch.trim();
    if (navigateMode) {
      router.push(q ? `/blog?search=${encodeURIComponent(q)}` : "/blog");
    } else {
      onSearchChange!(q);
    }
  };

  const selectCategory = (c: string | null) => {
    if (onCategoryChange) {
      onCategoryChange(c);
    } else {
      router.push(c ? `/blog?category=${encodeURIComponent(c)}` : "/blog");
    }
  };

  const categories = (() => {
    const counts = new Map<string, number>();
    posts.forEach((p) => {
      if (p.category) {
        counts.set(p.category, (counts.get(p.category) ?? 0) + 1);
      }
    });
    return Array.from(counts.entries())
      .sort((a, b) => b[1] - a[1])
      .map(([name, count]) => ({ name, count }));
  })();

  return (
    <aside className="space-y-6 lg:sticky lg:top-6 lg:self-start">
      {/* Search widget */}
      <div className="rounded-xl border border-border bg-white p-4">
        <h2 className="mb-3 text-sm font-bold uppercase tracking-wide text-foreground">
          Recherche
        </h2>
        <form onSubmit={submitSearch} className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <input
            type="text"
            value={currentSearch}
            onChange={(e) =>
              navigateMode
                ? setLocalSearch(e.target.value)
                : onSearchChange!(e.target.value)
            }
            placeholder="Rechercher un article..."
            className="w-full rounded-lg border border-border bg-canvas py-2.5 pl-9 pr-3 text-sm text-foreground outline-none transition-shadow focus:border-primary focus:ring-2 focus:ring-primary/30"
          />
        </form>
      </div>

      {/* About Blog widget */}
      <div className="rounded-xl border border-border bg-white p-5">
        <h2 className="text-sm font-bold uppercase tracking-wide text-primary">
          {aboutTitle}
        </h2>
        <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
          {aboutText}
        </p>
      </div>

      {/* Categories widget */}
      <div className="rounded-xl border border-border bg-white p-4">
        <h2 className="mb-3 text-sm font-bold uppercase tracking-wide text-foreground">
          Catégories
        </h2>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => selectCategory(null)}
            className={cn(
              "rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors",
              !activeCategory
                ? "border-primary bg-primary text-white"
                : "border-border text-muted-foreground hover:border-primary hover:text-primary"
            )}
          >
            Tous ({posts.length})
          </button>
          {categories.map((c) => (
            <button
              key={c.name}
              type="button"
              onClick={() => selectCategory(c.name)}
              className={cn(
                "rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors",
                activeCategory === c.name
                  ? "border-primary bg-primary text-white"
                  : "border-border text-muted-foreground hover:border-primary hover:text-primary"
              )}
            >
              {c.name} ({c.count})
            </button>
          ))}
        </div>
      </div>
    </aside>
  );
}