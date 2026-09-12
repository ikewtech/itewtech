"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import { AnimatePresence, motion } from "framer-motion";
import { CheckCircle2 } from "lucide-react";
import type { OfferItem } from "@/types";

export type CartLineType = "product" | "offer";

export interface CartLine {
  id: string;
  title: string;
  price: number;
  quantity: number;
  image?: string;
  sku?: string | null;
  /** "offer" lines are whole packs added as a single unit (`offer:<offerId>`). */
  lineType?: CartLineType;
  offerId?: string;
  offerSlug?: string;
  /** Included products of an offer bundle, for the checkout recap. */
  offerItems?: OfferItem[];
}

/** Read-only cart state (subscribed to individually). */
export interface CartState {
  lines: CartLine[];
  isOpen: boolean;
  itemCount: number;
  subtotal: number;
  isHydrated: boolean;
}

/** Stable action callbacks — never change, so consumers don't re-render. */
export interface CartActions {
  openCart: () => void;
  closeCart: () => void;
  addItem: (item: Omit<CartLine, "quantity">) => void;
  removeItem: (id: string) => void;
  increment: (id: string) => void;
  decrement: (id: string) => void;
  clear: () => void;
}

export interface CartContextValue extends CartState, CartActions {}

// Single shared storage key used by the cart provider for persistence.
const STORAGE_KEY = "ikewtech_cart";

/**
 * The cart state and actions live in SEPARATE contexts. Every product card on
 * the catalog subscribes via `useCartActions()` (a stable object), so clicking
 * "Ajouter au panier" re-renders ONLY the Header, bottom bar, drawer and toast
 * — not the hundreds of product cards — which makes the badge update feel
 * instantaneous.
 */
const CartStateContext = createContext<CartState | null>(null);
const CartActionsContext = createContext<CartActions | null>(null);

const emptySubscribe = () => () => {};

// True only after hydration (client mount). Prevents SSR from declaring the
// cart empty before localStorage has been read.
function useIsMounted() {
  return useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );
}

function loadCartFromStorage(): CartLine[] | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as CartLine[];
    if (!Array.isArray(parsed)) return null;
    // Basic validation to avoid corrupt state
    return parsed.filter(
      (l) => l && typeof l.id === "string" && typeof l.quantity === "number"
    );
  } catch {
    return null;
  }
}

interface ToastData {
  id: number;
  title: string;
}

export function CartProvider({ children }: { children: ReactNode }) {
  const isMounted = useIsMounted();
  const [lines, setLines] = useState<CartLine[]>([]);
  const [isOpen, setIsOpen] = useState(false);
  const [toast, setToast] = useState<ToastData | null>(null);

  // Load the persisted cart once, after hydration. This is the canonical way
  // to initialize client state from localStorage (server renders empty to
  // avoid an SSR mismatch, then we fill it in client-side only).
  useEffect(() => {
    if (!isMounted) return;
    const stored = loadCartFromStorage();
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (stored) setLines(stored);
  }, [isMounted]);

  // Persist the cart to localStorage whenever it changes (post-hydration).
  useEffect(() => {
    if (!isMounted) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(lines));
    } catch {
      // storage may be unavailable (private mode / quota) — ignore
    }
  }, [lines, isMounted]);

  const openCart = useCallback(() => setIsOpen(true), []);
  const closeCart = useCallback(() => setIsOpen(false), []);

  // Optimistic add: the local cart state updates synchronously in the SAME
  // render pass as the click — there is no async boundary here. Persistence
  // happens in the effect above without blocking the UI.
  const addItem = useCallback((item: Omit<CartLine, "quantity">) => {
    setLines((prev) => {
      const existing = prev.find((l) => l.id === item.id);
      if (existing) {
        return prev.map((l) =>
          l.id === item.id ? { ...l, quantity: l.quantity + 1 } : l
        );
      }
      return [...prev, { ...item, quantity: 1 }];
    });
    // Instant visual feedback (toast + animated badge) — shown in <50ms.
    setToast({ id: Date.now(), title: item.title });
  }, []);

  const removeItem = useCallback((id: string) => {
    setLines((prev) => prev.filter((l) => l.id !== id));
  }, []);

  const increment = useCallback((id: string) => {
    setLines((prev) =>
      prev.map((l) => (l.id === id ? { ...l, quantity: l.quantity + 1 } : l))
    );
  }, []);

  const decrement = useCallback((id: string) => {
    setLines((prev) =>
      prev
        .map((l) => (l.id === id ? { ...l, quantity: l.quantity - 1 } : l))
        .filter((l) => l.quantity > 0)
    );
  }, []);

  const clear = useCallback(() => setLines([]), []);

  const { itemCount, subtotal } = useMemo(() => {
    const items = lines.reduce((sum, l) => sum + l.quantity, 0);
    const total = lines.reduce((sum, l) => sum + l.quantity * l.price, 0);
    return { itemCount: items, subtotal: total };
  }, [lines]);

  // Auto-hide the toast after 2s.
  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 2000);
    return () => window.clearTimeout(t);
  }, [toast]);

  const stateValue = useMemo<CartState>(
    () => ({ lines, isOpen, itemCount, subtotal, isHydrated: isMounted }),
    [lines, isOpen, itemCount, subtotal, isMounted]
  );

  const actionsValue = useMemo<CartActions>(
    () => ({
      openCart,
      closeCart,
      addItem,
      removeItem,
      increment,
      decrement,
      clear,
    }),
    [openCart, closeCart, addItem, removeItem, increment, decrement, clear]
  );

  return (
    <CartStateContext.Provider value={stateValue}>
      <CartActionsContext.Provider value={actionsValue}>
        {children}
        <CartToast toast={toast} />
      </CartActionsContext.Provider>
    </CartStateContext.Provider>
  );
}

function CartToast({ toast }: { toast: ToastData | null }) {
  return (
    <AnimatePresence>
      {toast && (
        <motion.div
          key={toast.id}
          initial={{ opacity: 0, y: 16, scale: 0.95 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 8, scale: 0.97 }}
          transition={{ type: "spring", damping: 26, stiffness: 400 }}
          className="fixed bottom-24 left-1/2 z-[70] w-max max-w-[92vw] -translate-x-1/2 sm:bottom-8"
          role="status"
          aria-live="polite"
        >
          <div className="flex items-center gap-2 rounded-full bg-navy px-4 py-2.5 text-sm font-semibold text-white shadow-xl shadow-navy/20">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-primary" />
            <span className="line-clamp-1">{toast.title}</span>
            <span className="text-white/70">ajouté au panier</span>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export function useCartState(): CartState {
  const ctx = useContext(CartStateContext);
  if (!ctx) throw new Error("useCart must be used within a CartProvider");
  return ctx;
}

export function useCartActions(): CartActions {
  const ctx = useContext(CartActionsContext);
  if (!ctx) throw new Error("useCart must be used within a CartProvider");
  return ctx;
}

/** Full cart (state + actions). Prefer the narrower hooks when possible so
    components re-render only when the slice they actually use changes. */
export function useCart(): CartContextValue {
  return { ...useCartState(), ...useCartActions() };
}