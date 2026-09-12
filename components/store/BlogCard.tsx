"use client";

import Link from "next/link";
import StoreImage from "./StoreImage";
import { Calendar, Clock, ArrowRight } from "lucide-react";
import type { BlogPost } from "@/types";

function stripTags(html: string): string {
  return html.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();
}

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString("fr-FR", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

export default function BlogCard({ post }: { post: BlogPost }) {
  const image = post.featured_image ?? post.images?.[0] ?? null;
  const excerpt =
    post.excerpt ||
    (post.content ? stripTags(post.content).slice(0, 150) : "") ||
    "";
  const date = post.published_at || post.created_at;

  return (
    <Link
      href={`/blog/${post.slug}`}
      className="group flex flex-col overflow-hidden rounded-xl border border-border bg-white transition-shadow hover:shadow-lg"
    >
      <div className="relative h-48 w-full overflow-hidden bg-canvas">
        {image ? (
          <StoreImage
            src={image}
            alt={post.title}
            width={640}
            height={360}
            fallbackText="IKEWTECH Blog"
            className="h-48 w-full object-cover rounded-t-xl transition-transform duration-300 group-hover:scale-105"
          />
        ) : (
          <div className="grid h-48 w-full place-items-center text-sm font-semibold text-muted-foreground">
            IKEWTECH Blog
          </div>
        )}
        <div className="absolute inset-x-0 top-0 flex items-start justify-between gap-2 p-3">
          {post.category && (
            <span className="rounded-full bg-primary/90 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-white backdrop-blur">
              {post.category}
            </span>
          )}
          {post.reading_time && (
            <span className="ml-auto flex items-center gap-1 rounded-full bg-black/50 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wide text-white backdrop-blur">
              <Clock className="h-3 w-3" />
              {post.reading_time}
            </span>
          )}
        </div>
      </div>

      <div className="flex flex-1 flex-col p-4">
        <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
          <Calendar className="h-3.5 w-3.5" />
          {formatDate(date)}
        </span>
        <h3 className="mt-2 line-clamp-2 text-base font-bold text-foreground transition-colors group-hover:text-primary">
          {post.title}
        </h3>
        {excerpt && (
          <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-muted-foreground">
            {excerpt}
          </p>
        )}

        {(post.tags?.length ?? 0) > 0 && (
          <div className="mt-3 flex flex-wrap gap-1.5">
            {post.tags.slice(0, 4).map((tag) => (
              <span
                key={tag}
                className="rounded-full bg-canvas px-2.5 py-0.5 text-[11px] font-medium text-muted-foreground"
              >
                #{tag}
              </span>
            ))}
          </div>
        )}

        <span className="mt-auto inline-flex items-center gap-1.5 pt-4 text-sm font-bold text-primary">
          Lire l&apos;article
          <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1" />
        </span>
      </div>
    </Link>
  );
}