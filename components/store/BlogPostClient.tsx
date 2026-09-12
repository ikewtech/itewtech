"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ChevronRight,
  Calendar,
  User,
  Clock,
  Images,
} from "lucide-react";
import Link from "next/link";
import StoreImage from "./StoreImage";
import BlogSidebar from "./BlogSidebar";
import ImageLightbox from "./ImageLightbox";
import { useSiteSettings } from "@/lib/site-settings-context";
import type { BlogPost } from "@/types";

interface LightboxState {
  images: string[];
  index: number;
}

export default function BlogPostClient({
  post,
  posts,
}: {
  post: BlogPost;
  posts: BlogPost[];
}) {
  const [lightbox, setLightbox] = useState<LightboxState | null>(null);
  const bodyRef = useRef<HTMLDivElement>(null);
  const settings = useSiteSettings();
  const router = useRouter();

  const featured = post.featured_image ?? post.cover_image;
  const date = post.published_at || post.created_at;
  const author = post.author ?? "IKEWTECH";
  const gallery = post.images ?? [];

  const collectImages = () => {
    const contentImgs = Array.from(
      bodyRef.current?.querySelectorAll<HTMLImageElement>("img") ?? []
    ).map((i) => i.src);
    const hero = featured ? [featured] : [];
    return { all: [...hero, ...contentImgs, ...gallery], contentCount: contentImgs.length, heroOffset: hero.length };
  };

  const openLightbox = (opts: { src?: string; galleryIndex?: number }) => {
    const { all, contentCount, heroOffset } = collectImages();
    let index: number;
    if (opts.galleryIndex !== undefined) {
      index = heroOffset + contentCount + opts.galleryIndex;
    } else if (opts.src) {
      index = Math.max(0, all.indexOf(opts.src));
    } else {
      index = 0;
    }
    if (all.length > 0) setLightbox({ images: all, index });
  };

  const handleBodyClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).tagName === "IMG") {
      openLightbox({ src: (e.target as HTMLImageElement).src });
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
      <article className="w-full min-w-0 overflow-hidden lg:col-span-8">
        <nav className="mb-5 flex items-center gap-1.5 text-sm text-muted-foreground">
          <Link href="/" className="hover:text-primary">
            Accueil
          </Link>
          <ChevronRight className="h-3.5 w-3.5" />
          <Link href="/blog" className="hover:text-primary">
            Blog
          </Link>
          <ChevronRight className="h-3.5 w-3.5" />
          <span className="line-clamp-1 text-foreground">{post.title}</span>
        </nav>

        {/* Article header */}
        <header>
          <div className="flex flex-wrap items-center gap-3">
            {post.category && (
              <button
                type="button"
                onClick={() => router.push(`/blog?category=${encodeURIComponent(post.category!)}`)}
                className="rounded-full bg-primary/10 px-3 py-1 text-xs font-bold uppercase tracking-wide text-primary transition-colors hover:bg-primary hover:text-white"
              >
                {post.category}
              </button>
            )}
            <span className="flex items-center gap-1.5 text-sm font-semibold text-muted-foreground">
              <span className="rounded-full bg-charcoal/5 p-1.5">
                <User className="h-3.5 w-3.5 text-primary" />
              </span>
              {author}
            </span>
          </div>

          <h1 className="mt-4 text-2xl sm:text-3xl md:text-4xl font-bold tracking-tight text-slate-900 mb-4 break-words">
            {post.title}
          </h1>

          <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 border-b border-border pb-5 text-sm text-muted-foreground">
            <span className="flex items-center gap-1.5">
              <Calendar className="h-4 w-4 text-primary" />
              {new Date(date).toLocaleDateString("fr-FR", {
                day: "numeric",
                month: "long",
                year: "numeric",
              })}
            </span>
            {post.reading_time && (
              <span className="flex items-center gap-1.5">
                <Clock className="h-4 w-4 text-primary" />
                {post.reading_time}
              </span>
            )}
            {post.tags && post.tags.length > 0 && (
              <span className="flex flex-wrap items-center gap-1.5">
                <Images className="h-4 w-4 text-primary" />
                {post.tags.join(", ")}
              </span>
            )}
          </div>
        </header>

        {post.excerpt && (
          <p className="mt-6 text-lg font-medium leading-relaxed text-muted-foreground">
            {post.excerpt}
          </p>
        )}

        {featured && (
          <button
            type="button"
            onClick={() => openLightbox({ src: featured })}
            className="mt-6 block w-full overflow-hidden rounded-xl"
            aria-label="Agrandir l'image à la une"
          >
            <StoreImage
              src={featured}
              alt={post.title}
              width={768}
              height={432}
              eager
              fallbackText="Image indisponible"
              className="w-full h-64 sm:h-80 md:h-96 object-cover rounded-xl shadow-sm transition-transform duration-500 hover:scale-[1.02]"
            />
          </button>
        )}

        {/* Article body — prose typography + floating images + lightbox */}
        <div
          ref={bodyRef}
          onClick={handleBodyClick}
          className="prose prose-slate max-w-none break-all whitespace-pre-wrap overflow-hidden mt-8 text-foreground prose-headings:break-words prose-pre:overflow-x-auto prose-pre:break-words prose-code:break-words prose-code:overflow-x-auto prose-img:rounded-lg prose-img:shadow-sm prose-img:max-w-full prose-img:h-auto"
          dangerouslySetInnerHTML={{ __html: post.content }}
        />

        {/* Secondary image gallery */}
        {gallery.length > 0 && (
          <section className="mt-10">
            <h2 className="mb-4 flex items-center gap-2 text-lg font-bold text-foreground">
              <Images className="h-5 w-5 text-primary" />
              Galerie
            </h2>
            <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
              {gallery.map((img, i) => (
                <button
                  key={`${img}-${i}`}
                  type="button"
                  onClick={() => openLightbox({ galleryIndex: i })}
                  className="group relative aspect-square overflow-hidden rounded-xl border border-border"
                  aria-label={`Agrandir l'image ${i + 1}`}
                >
                  <StoreImage
                    src={img}
                    alt={`${post.title} — image ${i + 1}`}
                    width={640}
                    height={480}
                    fallbackText=""
                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                  <span className="pointer-events-none absolute inset-0 grid place-items-center bg-black/0 transition-colors group-hover:bg-black/20" />
                </button>
              ))}
            </div>
          </section>
        )}
      </article>

      {/* Sticky sidebar */}
      <div className="w-full mt-10 lg:mt-0 lg:col-span-4 sticky top-24">
        <BlogSidebar
          posts={posts}
          aboutTitle={settings.about_blog_title}
          aboutText={settings.about_blog_text}
        />
      </div>

      {lightbox && (
        <ImageLightbox
          images={lightbox.images}
          index={lightbox.index}
          onClose={() => setLightbox(null)}
          onNavigate={(i) => setLightbox((prev) => prev && { ...prev, index: i })}
        />
      )}
    </div>
  );
}