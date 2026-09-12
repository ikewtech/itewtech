"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Menu, ChevronDown, ChevronRight } from "lucide-react";
import Link from "next/link";
import { fetchCategories } from "@/lib/supabase";
import { cn } from "@/lib/utils";
import type { Category } from "@/types";

interface SidebarSubcategory {
  id: string;
  name: string;
  href: string;
}

interface SidebarCategory {
  id: string;
  name: string;
  href: string;
  subcategories: SidebarSubcategory[];
}

interface CategorySidebarProps {
  /** Pre-rendered by the server (ISR). Falls back to client fetch when undefined. */
  initialCategories?: Category[];
}

export default function CategorySidebar({
  initialCategories,
}: CategorySidebarProps) {
  const [categories, setCategories] = useState<Category[]>(
    initialCategories ?? []
  );
  const [expandedCategory, setExpandedCategory] = useState<string | null>(null);
  const [activeCategory, setActiveCategory] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);
  // The list starts expanded on every viewport so categories are visible and
  // populated on mobile right away; the header button collapses it (below lg).
  const [isOpen, setIsOpen] = useState(true);

  const fetchData = useCallback(async () => {
    try {
      return (await fetchCategories()) as Category[];
    } catch {
      return null;
    }
  }, []);

  useEffect(() => {
    // SSR already delivered the categories — skip the client fetch entirely.
    if (initialCategories !== undefined) return;
    let cancelled = false;
    (async () => {
      const data = await fetchData();
      if (cancelled) return;
      if (data) {
        setCategories(data);
        setFailed(false);
      } else {
        setFailed(true);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [fetchData, initialCategories]);

  const retryCategories = () => {
    fetchData()
      .then((data) => {
        if (data) {
          setCategories(data);
          setFailed(false);
        } else {
          setFailed(true);
        }
      })
      .catch(() => setFailed(true));
  };

  // Build parent -> children relationships from the `parent_id` column so the
  // Admin panel and the Storefront share the exact same DB records.
  const menu = useMemo<SidebarCategory[]>(() => {
    const parents = categories.filter((c) => !c.parent_id);
    return parents.map((parent) => {
      const children = categories
        .filter((c) => c.parent_id === parent.id)
        .map((child) => ({
          id: child.id,
          name: child.name,
          href: `/categories/${parent.slug}`,
        }));
      return {
        id: parent.id,
        name: parent.name,
        href: `/categories/${parent.slug}`,
        subcategories: children,
      };
    });
  }, [categories]);

  // The accordion toggle is a mobile-only affordance: below `lg` the list
  // starts expanded (so categories are immediately visible on mobile) and the
  // header collapses it; on desktop the list is always expanded (CSS override)
  // and clicking the header is a no-op.
  const handleToggle = () => {
    if (
      typeof window !== "undefined" &&
      window.matchMedia("(min-width: 1024px)").matches
    ) {
      return;
    }
    setIsOpen((open) => !open);
  };

  const toggleSubcategories = (id: string) =>
    setExpandedCategory((current) => (current === id ? null : id));

  return (
    <aside
      className="relative z-10 w-full overflow-visible bg-white/90 backdrop-blur-md lg:w-auto"
      onMouseLeave={() => setActiveCategory(null)}
    >
      <button
        type="button"
        onClick={handleToggle}
        aria-expanded={isOpen}
        aria-controls="store-category-list"
        className="flex w-full cursor-pointer touch-manipulation items-center justify-between gap-2 bg-navy/90 px-4 py-3 text-sm font-bold uppercase tracking-wide text-white backdrop-blur-md select-none"
      >
        <span className="flex items-center gap-2">
          <Menu className="h-4 w-4 text-primary" />
          Toutes les catégories
        </span>
        <ChevronDown
          className={cn(
            "h-4 w-4 text-primary transition-transform duration-300",
            isOpen && "rotate-180",
            "lg:hidden"
          )}
        />
      </button>

      <div
        id="store-category-list"
        className={cn(
          "grid transition-[grid-template-rows] duration-300 ease-in-out lg:grid-rows-[1fr]",
          isOpen ? "grid-rows-[1fr]" : "grid-rows-[0fr]"
        )}
      >
        {/* NOTE: `lg:overflow-visible` lets each compact subcategory dropdown
            (positioned `absolute left-full`) escape this collapse wrapper so it
            floats beside the sidebar. The 0fr/1fr collapse still works because
            the wrapper stays overflow-hidden below `lg`. */}
        <div className="min-h-0 overflow-hidden lg:overflow-visible">
          {failed && menu.length === 0 ? (
            <div className="flex items-center justify-between gap-3 border border-border bg-white px-4 py-3">
              <p className="text-sm text-muted-foreground">
                Impossible de charger les catégories
              </p>
              <button
                type="button"
                onClick={retryCategories}
                className="shrink-0 rounded-full bg-charcoal px-4 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-primary"
              >
                Réessayer
              </button>
            </div>
          ) : (
          <ul className="divide-y divide-border border-x border-t border-b border-border">
            {menu.map((cat, index) => {
              // Items near the bottom of the sidebar align the dropdown upward
              // (bottom-0) so it never spills below the visible section.
              const isBottomAligned = index >= menu.length - 3;
              return (
              <li
                key={cat.id}
                className="relative"
                onMouseEnter={() =>
                  cat.subcategories.length > 0 && setActiveCategory(cat.id)
                }
              >
                {cat.subcategories.length > 0 ? (
                  <>
                    <button
                      type="button"
                      onClick={() => toggleSubcategories(cat.id)}
                      aria-expanded={expandedCategory === cat.id}
                      className="flex w-full touch-manipulation items-center justify-between gap-2 px-4 py-2.5 text-left text-sm text-foreground transition-colors select-none hover:bg-canvas hover:text-primary"
                    >
                      <span>{cat.name}</span>
                      <ChevronRight
                        className={cn(
                          "h-3.5 w-3.5 shrink-0 text-muted-foreground transition-transform duration-300",
                          expandedCategory === cat.id && "rotate-90"
                        )}
                      />
                    </button>

                    {/* Mobile accordion — click toggles subcategories inline */}
                    <div
                      className={cn(
                        "grid transition-[grid-template-rows] duration-300 ease-in-out lg:hidden",
                        expandedCategory === cat.id
                          ? "grid-rows-[1fr]"
                          : "grid-rows-[0fr]"
                      )}
                    >
                      <div className="min-h-0 overflow-hidden">
                        <ul className="divide-y divide-border/70 border-t border-border">
                          {cat.subcategories.map((sub) => (
                            <li key={sub.id}>
                              <Link
                                href={sub.href}
                                title={sub.name}
                                className="block truncate bg-slate-50/50 py-2 pl-6 pr-4 text-sm text-foreground transition-colors hover:text-blue-600"
                              >
                                {sub.name}
                              </Link>
                            </li>
                          ))}
                        </ul>
                      </div>
                    </div>

                    {/* Desktop hover dropdown — aligned to this item, opening
                        upward near the bottom of the menu so nothing clips. */}
                    {activeCategory === cat.id && (
                      <div
                        className={cn(
                          "absolute left-full z-50 hidden w-64 rounded-r-md border border-gray-200 bg-white shadow-md lg:block",
                          isBottomAligned ? "bottom-0" : "top-0"
                        )}
                        aria-hidden="false"
                      >
                        <ul className="flex max-h-[70vh] flex-col overflow-y-auto py-1.5">
                          {cat.subcategories.map((sub) => (
                            <li key={sub.id}>
                              <Link
                                href={sub.href}
                                title={sub.name}
                                className="block truncate px-4 py-2 text-sm text-gray-700 transition-colors select-none hover:bg-gray-50 hover:text-red-600"
                              >
                                {sub.name}
                              </Link>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </>
                ) : (
                  <Link
                    href={cat.href}
                    className="flex items-center justify-between px-4 py-2.5 text-sm text-foreground transition-colors hover:bg-canvas hover:text-primary"
                  >
                    {cat.name}
                  </Link>
                )}
              </li>
              );
            })}
          </ul>
          )}
        </div>
      </div>
    </aside>
  );
}