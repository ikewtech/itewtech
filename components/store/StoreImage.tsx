"use client";

import { useEffect, useRef, useState } from "react";
import { ImageOff } from "lucide-react";
import { cn } from "@/lib/utils";

interface StoreImageProps {
  src: string | null | undefined;
  alt: string;
  width: number;
  height: number;
  className?: string;
  fallbackText?: string | null;
  /** Opt-in for Largest Contentful Paint images (hero/product) — everything
      else defaults to `loading="lazy"` to defer below-the-fold decoding. */
  eager?: boolean;
}

/**
 * Renders storefront images from Supabase Storage URLs.
 *
 * Uses a native <img> because Mobile Safari aggressively cancels lazy image
 * loads and fires `onerror` spuriously — a single transient cancel would
 * otherwise permanently lock an image into its placeholder. We mitigate that by
 *   - defaulting to `loading="lazy"` (only LCP images set `eager`),
 *   - auto-retrying once via a remount (key bump),
 *   - re-attempting a failed image each time the tab becomes visible again.
 * On a genuinely broken URL it settles on a styled placeholder.
 */
const MAX_ERRORS = 2;

export default function StoreImage({
  src,
  alt,
  width,
  height,
  className,
  fallbackText = "Image indisponible",
  eager = false,
}: StoreImageProps) {
  const [errorCount, setErrorCount] = useState(0);
  const [loaded, setLoaded] = useState(false);
  const [prevSrc, setPrevSrc] = useState(src);
  const imgRef = useRef<HTMLImageElement | null>(null);

  // reset the error state when the src actually changes (render-phase
  // adjustment — the documented React pattern for prop changes)
  if (prevSrc !== src) {
    setPrevSrc(src);
    setErrorCount(0);
    setLoaded(false);
  }

  // An image that was already decoded before React hydrated (cached, or loaded
  // by the browser's native `loading="lazy"` before the `onLoad` listener was
  // attached) will never fire `load` again. Without this check `loaded` stays
  // false and the blur-up filter is never removed. `complete` tells us the
  // browser already has the pixels; re-check on src/retry changes too.
  useEffect(() => {
    const img = imgRef.current;
    if (img && img.complete && img.naturalWidth > 0) {
      setLoaded(true);
    }
  }, [src, errorCount]);

  // re-attempt a failed image when the user returns to the tab (iOS cancels
  // in-flight requests when the tab is backgrounded)
  useEffect(() => {
    const retry = () => {
      if (src && document.visibilityState === "visible") {
        setErrorCount(0);
      }
    };
    document.addEventListener("visibilitychange", retry);
    window.addEventListener("pageshow", retry);
    return () => {
      document.removeEventListener("visibilitychange", retry);
      window.removeEventListener("pageshow", retry);
    };
  }, [src]);

  if (!src || errorCount >= MAX_ERRORS) {
    return (
      <div
        className={cn(
          "grid h-full w-full place-items-center bg-canvas",
          className
        )}
      >
        <div className="flex flex-col items-center gap-1.5 text-muted-foreground">
          <ImageOff className="h-6 w-6" />
          <span className="px-2 text-center text-xs font-medium">
            {fallbackText}
          </span>
        </div>
      </div>
    );
  }

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      key={errorCount}
      ref={imgRef}
      src={src}
      alt={alt}
      width={width}
      height={height}
      loading={eager ? "eager" : "lazy"}
      decoding="async"
      onLoad={() => setLoaded(true)}
      onError={() => setErrorCount((c) => c + 1)}
      className={cn(
        className,
        // Blur-up: the image is soft & slightly enlarged on first paint, then
        // sharpens the instant it decodes (perceived-load boost, iOS-safe —
        // stays a plain native <img>, no next/image lazy-load cancellations).
        "transition-[transform,filter,opacity] duration-200 ease-out",
        !loaded && "scale-[1.03] opacity-80 blur-[3px]"
      )}
    />
  );
}