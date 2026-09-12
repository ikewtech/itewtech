import Link from "next/link";
import { CircuitBoard, Home, ShoppingCart } from "lucide-react";

export default function NotFound() {
  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden bg-navy px-4 text-center text-white">
      <div
        className="pointer-events-none absolute inset-0 opacity-20"
        style={{
          backgroundImage:
            "url('/circuit-pattern.svg'), radial-gradient(circle at 50% 40%, rgba(0,166,255,0.25), transparent 60%)",
          backgroundSize: "cover, cover",
        }}
      />
      <div className="relative">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-primary/15 ring-1 ring-primary/40">
          <CircuitBoard className="h-8 w-8 text-primary" />
        </div>
        <p className="mt-6 bg-gradient-to-r from-primary to-white bg-clip-text text-7xl font-black tracking-tight text-transparent sm:text-8xl">
          404
        </p>
        <h1 className="mt-2 text-2xl font-bold sm:text-3xl">
          Circuit introuvable
        </h1>
        <p className="mx-auto mt-3 max-w-md text-sm text-white/60">
          La page que vous cherchez a été déplacée, retirée ou n&apos;a jamais
          existé. Nos ingénieurs ont vérifié le circuit : aucune trace.
        </p>
        <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
          <Link
            href="/"
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-primary px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-primary/90"
          >
            <Home className="h-4 w-4" />
            Retour à l&apos;accueil
          </Link>
          <Link
            href="/packs"
            className="inline-flex items-center justify-center gap-2 rounded-lg border border-white/15 bg-white/5 px-6 py-3 text-sm font-semibold text-white transition-colors hover:border-primary/50 hover:bg-white/10"
          >
            <ShoppingCart className="h-4 w-4" />
            Voir les packs
          </Link>
        </div>
      </div>
    </div>
  );
}
