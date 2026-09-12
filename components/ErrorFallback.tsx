"use client";

import { useEffect } from "react";
import { AlertTriangle, RotateCcw, Home } from "lucide-react";
import Link from "next/link";

interface ErrorFallbackProps {
  error: Error & { digest?: string };
  reset: () => void;
  tone?: "dark" | "light";
  homeHref?: string;
}

/**
 * Reusable boundary UI shared by the root, /admin and /(store) `error.tsx`
 * segments. `dark` matches the website/navy theme, `light` the storefront
 * canvas theme. `reset()` re-renders the failed segment.
 */
export default function ErrorFallback({
  error,
  reset,
  tone = "dark",
  homeHref = "/",
}: ErrorFallbackProps) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  const dark = tone === "dark";

  return (
    <div
      className={`relative flex min-h-screen flex-col items-center justify-center overflow-hidden px-4 text-center ${
        dark ? "bg-navy text-white" : "bg-canvas text-foreground"
      }`}
    >
      <div
        className="pointer-events-none absolute inset-0 opacity-20"
        style={{
          backgroundImage:
            "radial-gradient(circle at 50% 40%, rgba(0,166,255,0.3), transparent 60%)",
        }}
      />
      <div className="relative">
        <div
          className={`mx-auto flex h-16 w-16 items-center justify-center rounded-2xl ring-1 ${
            dark
              ? "bg-destructive/15 ring-destructive/40"
              : "bg-red-50 ring-red-100"
          }`}
        >
          <AlertTriangle
            className={`h-8 w-8 ${dark ? "text-destructive" : "text-red-500"}`}
          />
        </div>
        <h1 className="mt-6 text-3xl font-bold">
          Une erreur s&apos;est produite
        </h1>
        <p
          className={`mx-auto mt-3 max-w-md text-sm ${
            dark ? "text-white/60" : "text-muted-foreground"
          }`}
        >
          Quelque chose a mal tourné dans le système. Vous pouvez réessayer ou
          revenir à l&apos;accueil.
        </p>
        <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
          <button
            type="button"
            onClick={reset}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-primary px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-primary/90"
          >
            <RotateCcw className="h-4 w-4" />
            Réessayer
          </button>
          <Link
            href={homeHref}
            className={`inline-flex items-center justify-center gap-2 rounded-lg px-6 py-3 text-sm font-semibold transition-colors ${
              dark
                ? "border border-white/15 bg-white/5 text-white hover:border-primary/50 hover:bg-white/10"
                : "border border-border bg-card text-foreground hover:bg-muted"
            }`}
          >
            <Home className="h-4 w-4" />
            Accueil
          </Link>
        </div>
      </div>
    </div>
  );
}