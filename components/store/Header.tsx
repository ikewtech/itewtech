"use client";

import { useState } from "react";
import {
  ShoppingCart,
  Menu,
  X,
  Cpu,
  Home,
  ShoppingBag,
  BookOpen,
  Info,
  Phone,
  MessageCircle,
  LayoutGrid,
  Tag,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import SearchBar from "./SearchBar";
import { useCart } from "@/lib/cart-context";
import { useSiteSettings } from "@/lib/site-settings-context";
import { cn } from "@/lib/utils";

const NAV_LINKS = [
  { label: "Accueil", href: "/", icon: Home },
  { label: "Boutique", href: "/products", icon: ShoppingBag },
  { label: "Offres", href: "/offers", icon: Tag },
  { label: "Blog", href: "/blog", icon: BookOpen },
  { label: "À propos", href: "/about", icon: Info },
  { label: "Contact", href: "/contact", icon: Phone },
];

export default function Header() {
  const pathname = usePathname();
  const { openCart, itemCount, subtotal } = useCart();
  const settings = useSiteSettings();
  const logoUrl = settings.site_logo_url;
  const tagline = settings.brand_tagline;
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  const closeMobileMenu = () => setIsMobileMenuOpen(false);
  const phoneDigits = (settings.announcement_phone || "212600000000").replace(
    /\D/g,
    ""
  );
  const waLink = `https://wa.me/${phoneDigits}?text=${encodeURIComponent(
    `Bonjour ${settings.store_name}, j'ai besoin d'aide`
  )}`;

  return (
    <>
      <header className="sticky top-0 z-50 border-b border-border bg-white shadow-sm">
        <div className="mx-auto max-w-7xl px-4">
          <div className="flex h-16 items-center gap-2 sm:gap-4">
            <button
              type="button"
              onClick={() => setIsMobileMenuOpen((open) => !open)}
              className="grid h-11 w-11 shrink-0 touch-manipulation place-items-center rounded-full border border-border bg-white text-navy transition-colors select-none hover:border-primary hover:text-primary lg:hidden"
              aria-label={isMobileMenuOpen ? "Fermer le menu" : "Ouvrir le menu"}
              aria-expanded={isMobileMenuOpen}
            >
              {isMobileMenuOpen ? (
                <X className="h-5 w-5" />
              ) : (
                <Menu className="h-5 w-5" />
              )}
            </button>

            <Link href="/" className="flex shrink-0 items-center gap-3">
              {logoUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={logoUrl}
                  alt={settings.store_name}
                  className="h-9 w-auto object-contain"
                />
              ) : (
                <span className="grid h-9 w-9 place-items-center rounded-lg bg-navy text-primary">
                  <Cpu className="h-5 w-5" />
                </span>
              )}
              <span className="flex flex-col justify-center leading-none">
                <span className="font-extrabold text-xl tracking-tight text-black sm:text-2xl">
                  {settings.store_name}
                </span>
                {tagline && (
                  <span className="hidden text-[10px] font-semibold text-sky-600 uppercase tracking-widest sm:block">
                    {tagline}
                  </span>
                )}
              </span>
            </Link>

            <div className="hidden flex-1 justify-center md:flex">
              <SearchBar />
            </div>

            <div className="ml-auto flex shrink-0 items-center gap-2">
              <div className="hidden md:block text-right">
                <p className="text-[11px] uppercase tracking-wide text-muted-foreground">
                  Panier
                </p>
                <p className="text-sm font-bold text-foreground">
                  {subtotal.toLocaleString("fr-FR", {
                    minimumFractionDigits: 2,
                  })}{" "}
                  DH
                </p>
              </div>
              <button
                type="button"
                onClick={openCart}
                className="relative grid h-11 w-11 touch-manipulation place-items-center rounded-full border border-border bg-white text-navy transition-colors select-none hover:border-primary hover:text-primary"
                aria-label="Ouvrir le panier"
              >
                <ShoppingCart className="h-5 w-5" />
                {itemCount > 0 && (
                  <span
                    key={itemCount}
                    className="absolute -right-1 -top-1 grid h-5 w-5 place-items-center rounded-full bg-primary text-[11px] font-bold text-white animate-cart-pop"
                  >
                    {itemCount}
                  </span>
                )}
              </button>
            </div>
          </div>

          <div className="pb-3 md:hidden">
            <SearchBar />
          </div>

          <nav className="hidden items-center gap-1 overflow-x-auto border-t border-border py-0 md:flex">
            {pathname === "/" && (
              <>
                <Link
                  href="/products"
                  className="flex shrink-0 items-center gap-1.5 px-3 py-2.5 text-sm font-medium text-foreground transition-colors hover:text-primary"
                >
                  <LayoutGrid className="h-4 w-4" />
                  Toutes les catégories
                </Link>
                <span className="mx-1 h-4 w-px shrink-0 bg-border" />
              </>
            )}
            {NAV_LINKS.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className="flex shrink-0 items-center gap-1 px-3 py-2.5 text-sm text-muted-foreground transition-colors hover:text-primary"
              >
                {link.label}
              </Link>
            ))}
          </nav>
        </div>
      </header>

      {/* ── Mobile menu drawer (rendered OUTSIDE the sticky header so the
            fixed panel always covers the viewport on Mobile Safari) ── */}
      {isMobileMenuOpen && (
        <div className="fixed inset-0 z-[60] lg:hidden">
          <div
            className="absolute inset-0 bg-black/50 backdrop-blur-sm"
            onClick={closeMobileMenu}
            aria-hidden="true"
          />
          <div className="absolute left-0 top-0 flex h-full w-72 max-w-[85vw] flex-col bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-border px-4 py-4">
              <Link
                href="/"
                onClick={closeMobileMenu}
                className="flex items-center gap-2"
              >
                {logoUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={logoUrl}
                    alt={settings.store_name}
                    className="h-9 w-auto object-contain"
                  />
                ) : (
                  <span className="grid h-9 w-9 place-items-center rounded-lg bg-navy text-primary">
                    <Cpu className="h-5 w-5" />
                  </span>
                )}
                <span className="text-lg font-extrabold tracking-tight text-black">
                  {settings.store_name}
                </span>
              </Link>
              <button
                type="button"
                onClick={closeMobileMenu}
                className="grid h-9 w-9 touch-manipulation place-items-center rounded-full text-muted-foreground select-none hover:bg-canvas hover:text-foreground"
                aria-label="Fermer le menu"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <nav className="flex-1 overflow-y-auto p-3">
              <p className="px-3 pb-2 pt-1 text-[11px] font-bold uppercase tracking-widest text-muted-foreground">
                Navigation
              </p>
              <div className="space-y-1">
                {NAV_LINKS.map((link) => {
                  const active =
                    link.href === "/"
                      ? pathname === "/"
                      : pathname?.startsWith(link.href);
                  return (
                    <Link
                      key={link.href}
                      href={link.href}
                      onClick={closeMobileMenu}
                      className={cn(
                        "flex touch-manipulation items-center gap-3 rounded-xl px-3 py-3 text-sm font-semibold transition-colors select-none",
                        active
                          ? "bg-primary/10 text-primary"
                          : "text-foreground hover:bg-canvas"
                      )}
                    >
                      <link.icon className="h-5 w-5" />
                      {link.label}
                    </Link>
                  );
                })}
              </div>
            </nav>

            <div className="border-t border-border p-4">
              <a
                href={waLink}
                target="_blank"
                rel="noopener noreferrer"
                className="flex w-full items-center justify-center gap-2 rounded-full bg-green-500 py-3 text-sm font-semibold text-white transition-colors hover:bg-green-600"
              >
                <MessageCircle className="h-4 w-4" />
                Discuter sur WhatsApp
              </a>
            </div>
          </div>
        </div>
      )}
    </>
  );
}