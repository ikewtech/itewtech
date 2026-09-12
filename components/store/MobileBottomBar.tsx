"use client";

import { Home, LayoutGrid, ShoppingCart, MessageCircle } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCart } from "@/lib/cart-context";
import { useSiteSettings } from "@/lib/site-settings-context";
import { cn } from "@/lib/utils";

export default function MobileBottomBar() {
  const { openCart, itemCount } = useCart();
  const settings = useSiteSettings();
  const pathname = usePathname();
  const phoneDigits = (settings.whatsapp || "212600000000").replace(/\D/g, "");
  const storeName = settings.store_name || "IKEWTECH";
  const waHref = `https://wa.me/${phoneDigits}?text=${encodeURIComponent(
    `Bonjour ${storeName}, j'aimerais des informations.`
  )}`;

  const isActive = (path: string) =>
    path === "/" ? pathname === "/" : pathname?.startsWith(path);

  return (
    <nav
      className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-white pb-[env(safe-area-inset-bottom)] shadow-[0_-4px_20px_rgba(15,23,42,0.10)] lg:hidden"
      aria-label="Barre de navigation mobile"
    >
      <div className="grid h-16 grid-cols-4">
        <Link
          href="/"
          className={cn(
            "flex flex-col items-center justify-center gap-0.5 text-[11px] font-semibold transition-colors",
            isActive("/")
              ? "text-primary"
              : "text-muted-foreground active:text-primary"
          )}
        >
          <Home className="h-5 w-5" />
          Accueil
        </Link>

        <Link
          href="/products"
          className={cn(
            "flex flex-col items-center justify-center gap-0.5 text-[11px] font-semibold transition-colors",
            isActive("/products")
              ? "text-primary"
              : "text-muted-foreground active:text-primary"
          )}
        >
          <LayoutGrid className="h-5 w-5" />
          Catégories
        </Link>

        <button
          type="button"
          onClick={openCart}
          className="relative flex flex-col items-center justify-center gap-0.5 text-[11px] font-semibold text-muted-foreground transition-colors active:text-primary"
          aria-label="Ouvrir le panier"
        >
          <ShoppingCart className="h-5 w-5" />
          Panier
          {itemCount > 0 && (
            <span
              key={itemCount}
              className="absolute right-4 top-1.5 grid h-4 min-w-4 place-items-center rounded-full bg-primary px-1 text-[10px] font-bold text-white animate-cart-pop"
            >
              {itemCount}
            </span>
          )}
        </button>

        <a
          href={waHref}
          target="_blank"
          rel="noopener noreferrer"
          className="flex flex-col items-center justify-center gap-0.5 text-[11px] font-semibold text-muted-foreground transition-colors active:text-green-600"
        >
          <MessageCircle className="h-5 w-5 text-green-600" />
          WhatsApp
        </a>
      </div>
    </nav>
  );
}