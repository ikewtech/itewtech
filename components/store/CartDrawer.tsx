"use client";

import { AnimatePresence, motion } from "framer-motion";
import {
  ShoppingCart,
  X,
  Minus,
  Plus,
  Trash2,
  Truck,
  ArrowRight,
} from "lucide-react";
import Link from "next/link";
import { useCart } from "@/lib/cart-context";
import { useSiteSettings } from "@/lib/site-settings-context";
import StoreImage from "./StoreImage";

export default function CartDrawer() {
  const {
    lines,
    isOpen,
    closeCart,
    increment,
    decrement,
    removeItem,
    subtotal,
  } = useCart();
  const settings = useSiteSettings();

  const freeShippingEnabled =
    settings.free_shipping_enabled &&
    settings.free_shipping_threshold > 0;
  const freeShippingProgress = freeShippingEnabled
    ? Math.min(100, (subtotal / settings.free_shipping_threshold) * 100)
    : 0;
  const remaining = freeShippingEnabled
    ? Math.max(0, settings.free_shipping_threshold - subtotal)
    : 0;

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          <motion.div
            key="backdrop"
            className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={closeCart}
          />
          <motion.aside
            key="drawer"
            className="fixed right-0 top-0 z-50 flex h-full w-full max-w-md flex-col bg-white shadow-2xl"
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ type: "spring", damping: 30, stiffness: 300 }}
          >
            <div className="flex items-center justify-between border-b border-border px-5 py-4">
              <div className="flex items-center gap-2">
                <ShoppingCart className="h-5 w-5 text-primary" />
                <h2 className="text-lg font-bold text-foreground">
                  Votre panier
                </h2>
              </div>
              <button
                type="button"
                onClick={closeCart}
                className="grid h-8 w-8 place-items-center rounded-full text-muted-foreground hover:bg-canvas hover:text-foreground"
                aria-label="Fermer le panier"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {lines.length === 0 ? (
              <div className="flex flex-1 flex-col items-center justify-center gap-3 p-8 text-center">
                <ShoppingCart className="h-12 w-12 text-border" />
                <p className="font-medium text-foreground">
                  Votre panier est vide
                </p>
                <p className="text-sm text-muted-foreground">
                  Découvrez nos composants électroniques et packs STEM.
                </p>
                <button
                  type="button"
                  onClick={closeCart}
                  className="mt-2 rounded-full bg-charcoal px-6 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-navy"
                >
                  Continuer mes achats
                </button>
              </div>
            ) : (
              <>
                {freeShippingEnabled && (
                  <div className="border-b border-border px-5 py-3">
                    <div className="flex items-center gap-2 text-sm text-muted-foreground">
                      <Truck className="h-4 w-4 text-primary" />
                      {remaining > 0 ? (
                        <span>
                          Plus que{" "}
                          <strong className="text-primary">
                            {remaining.toLocaleString("fr-FR", {
                              minimumFractionDigits: 2,
                            })}{" "}
                            DH
                          </strong>{" "}
                          pour bénéficier de la livraison gratuite !
                        </span>
                      ) : (
                        <span className="font-medium text-green-600">
                          Livraison gratuite !
                        </span>
                      )}
                    </div>
                    <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-canvas">
                      <motion.div
                        className="h-full rounded-full bg-primary"
                        initial={{ width: 0 }}
                        animate={{ width: `${freeShippingProgress}%` }}
                        transition={{ duration: 0.5 }}
                      />
                    </div>
                  </div>
                )}

                <ul className="flex-1 divide-y divide-border overflow-y-auto px-5">
                  {lines.map((line) => (
                    <li key={line.id} className="flex gap-4 py-4">
                      <div className="grid h-16 w-16 shrink-0 place-items-center overflow-hidden rounded-lg bg-canvas">
                        {line.image ? (
                          <StoreImage
                            src={line.image}
                            alt={line.title}
                            width={64}
                            height={64}
                            fallbackText={null}
                            className="h-full w-full object-contain"
                          />
                        ) : (
                          <ShoppingCart className="h-6 w-6 text-border" />
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-start justify-between gap-2">
                          <p className="line-clamp-2 text-sm font-medium text-foreground">
                            {line.title}
                          </p>
                          <button
                            type="button"
                            onClick={() => removeItem(line.id)}
                            className="shrink-0 text-muted-foreground hover:text-destructive"
                            aria-label="Retirer l'article"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                        <p className="mt-0.5 text-sm font-semibold text-primary">
                          {(line.price * line.quantity).toLocaleString(
                            "fr-FR",
                            { minimumFractionDigits: 2 }
                          )}{" "}
                          DH
                        </p>
                        <div className="mt-2 flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => decrement(line.id)}
                            className="grid h-7 w-7 place-items-center rounded-full border border-border text-muted-foreground hover:border-primary hover:text-primary"
                            aria-label="Diminuer"
                          >
                            <Minus className="h-3.5 w-3.5" />
                          </button>
                          <span className="w-6 text-center text-sm font-semibold text-foreground">
                            {line.quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() => increment(line.id)}
                            className="grid h-7 w-7 place-items-center rounded-full border border-border text-muted-foreground hover:border-primary hover:text-primary"
                            aria-label="Augmenter"
                          >
                            <Plus className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    </li>
                  ))}
                </ul>

                <div className="border-t border-border bg-canvas px-5 py-4">
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-muted-foreground">
                      Sous-total
                    </span>
                    <span className="text-xl font-bold text-foreground">
                      {subtotal.toLocaleString("fr-FR", {
                        minimumFractionDigits: 2,
                      })}{" "}
                      DH
                    </span>
                  </div>
                  <Link
                    href="/checkout"
                    onClick={closeCart}
                    className="mt-4 flex w-full items-center justify-center gap-2 rounded-full bg-charcoal py-3 text-sm font-semibold text-white transition-colors hover:bg-navy"
                  >
                    Passer la commande
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </div>
              </>
            )}
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}
