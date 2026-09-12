"use client";

import { useEffect, useRef, useState } from "react";
import { Check, ShoppingCart } from "lucide-react";
import Link from "next/link";
import StoreImage from "./StoreImage";
import { useCartActions } from "@/lib/cart-context";
import type { Product } from "@/types";

interface ProductCardProps {
  product: Product;
}

export default function ProductCard({ product }: ProductCardProps) {
  // Actions only — a stable object, so this card re-renders ONLY when it has
  // local state changes, never when the cart badge/line count changes elsewhere.
  const { addItem } = useCartActions();
  const [justAdded, setJustAdded] = useState(false);
  const addTimer = useRef<number | null>(null);

  // clear a pending "Ajouté" reset if the card unmounts (tab switch, filter)
  useEffect(() => {
    return () => {
      if (addTimer.current) window.clearTimeout(addTimer.current);
    };
  }, []);

  const displayImage =
    product.featured_image ||
    product.image_url ||
    (product.images && product.images[0]) ||
    "/placeholder.png";
  const hasOffer = product.old_price && product.old_price > product.price;

  const addToCart = () => {
    // Optimistic: state updates synchronously in this same handler — the rest
    // is instant visual feedback, nothing waits on the network.
    addItem({
      id: product.id,
      title: product.title,
      price: Number(product.price),
      image: displayImage,
      sku: product.sku,
    });
    setJustAdded(true);
    if (addTimer.current) window.clearTimeout(addTimer.current);
    addTimer.current = window.setTimeout(() => setJustAdded(false), 1200);
  };

  return (
    <article className="group relative flex flex-col overflow-hidden rounded-xl border border-border bg-white transition-shadow hover:shadow-lg">
      <Link
        href={`/products/${product.slug}`}
        className="flex flex-1 flex-col overflow-hidden"
      >
        <div className="relative h-40 w-full shrink-0 overflow-hidden rounded-lg bg-slate-50">
          <StoreImage
            src={displayImage}
            alt={product.title}
            width={300}
            height={300}
            fallbackText="Image indisponible"
            className="h-40 w-full rounded-lg bg-slate-50 p-2 object-contain transition-transform duration-300 group-hover:scale-105"
          />
          {product.is_in_stock ? (
            <span className="absolute left-2 top-2 rounded-full bg-green-600 px-2 py-0.5 text-[10px] font-semibold uppercase text-white">
              En stock
            </span>
          ) : (
            <span className="absolute left-2 top-2 rounded-full bg-destructive px-2 py-0.5 text-[10px] font-semibold uppercase text-white">
              Épuisé
            </span>
          )}
          {hasOffer && (
            <span className="absolute right-2 top-2 rounded-full bg-primary px-2 py-0.5 text-[10px] font-bold uppercase text-white">
              -
              {Math.round(
                (1 - product.price / (product.old_price ?? product.price)) * 100
              )}
              %
            </span>
          )}
        </div>

        <div className="flex flex-1 flex-col p-3">
          <span className="text-[11px] uppercase tracking-wide text-muted-foreground">
            {product.sku}
          </span>
          <h3 className="mt-1 line-clamp-2 text-sm font-medium text-foreground">
            {product.title}
          </h3>
          <div className="mt-auto flex items-end justify-between gap-2 pt-3">
            <div className="flex flex-col">
              {hasOffer && (
                <span className="text-xs text-muted-foreground line-through">
                  {Number(product.old_price).toLocaleString("fr-FR")} DH
                </span>
              )}
              <span className="text-lg font-extrabold text-primary">
                {Number(product.price).toLocaleString("fr-FR", {
                  minimumFractionDigits: 2,
                })}{" "}
                DH
              </span>
            </div>
          </div>
        </div>
      </Link>

      <button
        type="button"
        onClick={addToCart}
        disabled={!product.is_in_stock}
        className={`mx-3 mb-3 flex w-[calc(100%-1.5rem)] items-center justify-center gap-1.5 rounded-full py-2.5 text-xs font-semibold text-white transition-colors disabled:cursor-not-allowed disabled:bg-muted ${
          justAdded ? "bg-primary" : "bg-charcoal hover:bg-primary"
        }`}
        aria-label="Ajouter au panier"
      >
        {justAdded ? (
          <>
            <Check className="h-4 w-4" />
            Ajouté
          </>
        ) : (
          <>
            <ShoppingCart className="h-4 w-4" />
            Ajouter au panier
          </>
        )}
      </button>
    </article>
  );
}