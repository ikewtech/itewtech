"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

interface PaginationProps {
  page: number;
  pageCount: number;
  /** Extra query params to keep across page changes (e.g. category filter,
      sort). `page` itself is injected by this component. */
  params?: Record<string, string>;
}

const ELLIPSIS = "\u2026";

function pageHref(pathname: string, params: Record<string, string>, p: number) {
  const q = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (v) q.set(k, v);
  }
  if (p > 1) q.set("page", String(p));
  const qs = q.toString();
  return qs ? `${pathname}?${qs}` : pathname;
}

/** Numbered-page window with first/last anchors and ellipses for large sets. */
function windowPages(page: number, pageCount: number): (number | string)[] {
  if (pageCount <= 7) {
    return Array.from({ length: pageCount }, (_, i) => i + 1);
  }
  const start = Math.max(2, page - 2);
  const end = Math.min(pageCount - 1, page + 2);
  const pages: (number | string)[] = [1];
  if (start > 2) pages.push(ELLIPSIS);
  for (let p = start; p <= end; p++) pages.push(p);
  if (end < pageCount - 1) pages.push(ELLIPSIS);
  pages.push(pageCount);
  return pages;
}

export default function Pagination({
  page,
  pageCount,
  params = {},
}: PaginationProps) {
  const pathname = usePathname();
  if (pageCount <= 1) return null;

  const prevDisabled = page <= 1;
  const nextDisabled = page >= pageCount;

  const navBtn = (label: React.ReactNode, target?: number) => {
    const cls =
      "inline-flex h-9 min-w-9 items-center justify-center gap-1 rounded-full border px-2.5 text-sm font-semibold transition-colors";
    if (target === undefined) {
      return (
        <span
          className={cn(
            cls,
            "pointer-events-none border-transparent text-muted-foreground/40"
          )}
        >
          {label}
        </span>
      );
    }
    return (
      <Link
        href={pageHref(pathname, params, target)}
        className={cn(
          cls,
          "border-border text-foreground hover:border-primary hover:text-primary"
        )}
      >
        {label}
      </Link>
    );
  };

  return (
    <nav
      aria-label="Pagination"
      className="mt-8 flex flex-wrap items-center justify-center gap-1.5"
    >
      {navBtn(
        <>
          <ChevronLeft className="h-4 w-4" />
          <span className="hidden sm:inline">Précédent</span>
        </>,
        prevDisabled ? undefined : page - 1
      )}

      {windowPages(page, pageCount).map((p, i) =>
        typeof p === "string" ? (
          <span
            key={`e-${i}`}
            className="inline-flex h-9 min-w-9 items-center justify-center text-sm text-muted-foreground"
          >
            {p}
          </span>
        ) : (
          <Link
            key={p}
            href={pageHref(pathname, params, p)}
            aria-current={p === page ? "page" : undefined}
            className={cn(
              "inline-flex h-9 min-w-9 items-center justify-center rounded-full border px-2.5 text-sm font-semibold transition-colors",
              p === page
                ? "border-primary bg-primary text-white"
                : "border-border text-foreground hover:border-primary hover:text-primary"
            )}
          >
            {p}
          </Link>
        )
      )}

      {navBtn(
        <>
          <span className="hidden sm:inline">Suivant</span>
          <ChevronRight className="h-4 w-4" />
        </>,
        nextDisabled ? undefined : page + 1
      )}
    </nav>
  );
}