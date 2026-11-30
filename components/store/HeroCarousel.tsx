"use client";

import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ArrowRight, Zap } from "lucide-react";
import Link from "next/link";
import OptimizedStoreImage from "./OptimizedStoreImage";
import type { HeroSlideData } from "@/lib/store-data";

interface HeroCarouselProps {
  /** Pre-rendered by the server (ISR). Falls back to client fetch when undefined. */
  initialSlides?: HeroSlideData[];
}

const EASE = [0.22, 1, 0.36, 1] as const;

const contentVariants = {
  initial: { opacity: 0, x: 24 },
  animate: { opacity: 1, x: 0 },
  exit: { opacity: 0, x: -24 },
};

const staggerChildren = [0.06, 0.12, 0.18, 0.24];

export default function HeroCarousel({ initialSlides }: HeroCarouselProps) {
  const [slides, setSlides] = useState<HeroSlideData[]>(initialSlides ?? []);
  const [loaded, setLoaded] = useState(initialSlides !== undefined);
  const [current, setCurrent] = useState(0);
  const [direction, setDirection] = useState(1);
  const [failedSlide, setFailedSlide] = useState<string | null>(null);

  useEffect(() => {
    // SSR already delivered the slides — skip the client fetch entirely.
    if (initialSlides !== undefined) return;
    let cancelled = false;
    async function load() {
      try {
        const mod = await import("@/lib/supabase");
        const data = await mod.fetchActiveBanners();
        if (!cancelled && Array.isArray(data)) {
          setSlides(
            data.map((b) => ({
              id: b.id,
              title: b.title,
              subtitle: b.subtitle,
              tag: b.tag,
              product_image: b.product_image,
              cta_link: b.cta_link,
            }))
          );
        }
      } catch {
        // leave slides empty — never render placeholder banner content
      } finally {
        if (!cancelled) setLoaded(true);
      }
    }
    load();
    return () => {
      cancelled = true;
    };
  }, [initialSlides]);

  useEffect(() => {
    if (slides.length < 2) return;
    const timer = setInterval(() => {
      setDirection(1);
      setCurrent((c) => (c + 1) % slides.length);
    }, 4500);
    return () => clearInterval(timer);
  }, [slides.length]);

  const slide = slides[current];
  const exitX = direction > 0 ? -24 : 24;
  const heroImage = slide?.product_image?.trim() || null;
  const imageFailed = !!slide && failedSlide === slide.id;

  return (
    <div className="relative overflow-hidden">
      {!loaded ? (
        <div className="grid grid-cols-1 items-center gap-8 py-6 md:grid-cols-2">
          <div>
            <div className="mb-4 h-6 w-36 rounded-full bg-canvas animate-pulse" />
            <div className="h-9 w-3/4 rounded bg-canvas animate-pulse" />
            <div className="mt-3 h-4 w-2/3 rounded bg-canvas animate-pulse" />
            <div className="mt-3 h-4 w-1/2 rounded bg-canvas animate-pulse" />
            <div className="mt-6 h-11 w-28 rounded-full bg-canvas animate-pulse" />
          </div>
          <div className="flex items-center justify-center">
            <div className="h-64 w-full max-w-md rounded-xl bg-canvas animate-pulse md:h-72" />
          </div>
        </div>
      ) : !slide ? (
        // No active banners in the DB — clean, image-free placeholder on a
        // subtle gradient. No logo/hero_image from settings is ever shown here.
        <div className="relative grid grid-cols-1 items-center gap-8 overflow-hidden rounded-2xl bg-gradient-to-br from-slate-100 via-white to-slate-200 py-10 md:grid-cols-2 md:py-12">
          <div
            className="absolute inset-0 opacity-[0.04]"
            style={{
              backgroundImage: "url(/circuit-pattern.svg)",
              backgroundSize: "120px 120px",
            }}
            aria-hidden="true"
          />
          <div className="relative">
            <span className="mb-4 inline-flex items-center gap-1.5 rounded-full bg-primary/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-primary">
              <Zap className="h-3.5 w-3.5" />
              Bienvenue
            </span>
            <h2 className="text-2xl font-extrabold leading-tight text-navy sm:text-3xl">
              Bienvenue chez IKEWTECH
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-slate-600">
              Composants électroniques, cartes Arduino, ESP32, capteurs, moteurs
              et kits STEM en stock à Kénitra, Maroc.
            </p>
            <div className="mt-6">
              <Link
                href="/products"
                className="inline-flex items-center gap-2 rounded-full bg-[#0EA5E9] px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#0EA5E9]/90"
              >
                Découvrir
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
          <div className="relative hidden md:block" aria-hidden="true">
            <div className="mx-auto h-64 w-full max-w-md rounded-2xl bg-gradient-to-br from-primary/10 via-charcoal/5 to-transparent" />
          </div>
        </div>
      ) : (
        // Splash: text on the left, banner image on the right. The image always
        // comes from the banners table (product_image) — never from settings.
        <AnimatePresence mode="wait" initial={false} custom={{ exitX }}>
          <motion.div
            key={slide.id}
            custom={{ exitX }}
            variants={contentVariants}
            initial="initial"
            animate="animate"
            exit="exit"
            transition={{ duration: 0.35, ease: EASE }}
            className="grid grid-cols-1 items-center gap-8 py-6 md:grid-cols-2"
          >
            {/* ── Column 1: text ─────────────────────────── */}
            <div>
              {slide.tag && (
                <motion.span
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.3, delay: staggerChildren[0], ease: EASE }}
                  className="mb-4 inline-flex items-center gap-1.5 rounded-full bg-primary/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-primary"
                >
                  <Zap className="h-3.5 w-3.5" />
                  {slide.tag}
                </motion.span>
              )}
              <motion.h2
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3, delay: staggerChildren[1], ease: EASE }}
                className="text-2xl font-extrabold leading-tight text-navy sm:text-3xl"
              >
                {slide.title}
              </motion.h2>
              {slide.subtitle && (
                <motion.p
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.3, delay: staggerChildren[2], ease: EASE }}
                  className="mt-3 text-sm leading-relaxed text-slate-600"
                >
                  {slide.subtitle}
                </motion.p>
              )}
              <motion.div
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3, delay: staggerChildren[3], ease: EASE }}
                className="mt-6"
              >
                <Link
                  href={slide.cta_link ?? "/products"}
                  className="inline-flex items-center gap-2 rounded-full bg-[#0EA5E9] px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#0EA5E9]/90"
                >
                  Découvrir
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </motion.div>
            </div>

            {/* ── Column 2: product image (next/image) ──── */}
            <motion.div
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.35, delay: staggerChildren[1], ease: EASE }}
              className="flex items-center justify-center"
            >
              {heroImage && !imageFailed ? (
                <div className="relative h-64 w-full max-w-md md:h-72">
                  <OptimizedStoreImage
                    src={heroImage}
                    alt={slide.title}
                    fill
                    sizes="(max-width: 768px) 100vw, 50vw"
                    priority={current === 0}
                    onError={() => setFailedSlide(slide.id)}
                    className="object-contain"
                  />
                </div>
              ) : (
                <div className="grid h-64 w-full max-w-md place-items-center rounded-xl bg-canvas md:h-72">
                  <span className="px-4 text-center text-sm font-bold text-primary">
                    {slide.title}
                  </span>
                </div>
              )}
            </motion.div>
          </motion.div>
        </AnimatePresence>
      )}
    </div>
  );
}
