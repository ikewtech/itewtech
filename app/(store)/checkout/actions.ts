"use server";

import { getSupabase } from "@/lib/supabase";

const isSupabaseConfigured = (() => {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  return !!url && !!process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY && /^https?:\/\//.test(url);
})();

export type PlaceOrderItem =
  | { product_id: string; quantity: number }
  | { offer_id: string; quantity: number };

export interface PlaceOrderInput {
  customer_name: string;
  customer_phone: string;
  city: string;
  address: string;
  email?: string | null;
  ice?: string | null;
  items: PlaceOrderItem[];
}

export type PlaceOrderResult =
  | {
      ok: true;
      order_number: string;
      subtotal: number;
      shipping_fee: number;
      total_amount: number;
    }
  | { ok: false; error: string };

/**
 * Storefront checkout. Prices are recomputed server-side by the
 * `place_order` SECURITY DEFINER function from the `products` table — the
 * client only sends product ids and quantities, never prices.
 */
export async function placeOrderAction(
  input: PlaceOrderInput
): Promise<PlaceOrderResult> {
  try {
    if (!isSupabaseConfigured) {
      return { ok: false, error: "La boutique est temporairement indisponible." };
    }

    const name = input.customer_name?.trim();
    const phone = input.customer_phone?.trim();
    const city = input.city?.trim();
    const address = input.address?.trim();
    if (!name || !phone || !city || !address) {
      return { ok: false, error: "Veuillez remplir tous les champs obligatoires." };
    }

    if (!Array.isArray(input.items) || input.items.length === 0) {
      return { ok: false, error: "Votre panier est vide." };
    }

    const items = input.items.map((it) => ({
      product_id: "product_id" in it ? String(it.product_id) : null,
      offer_id: "offer_id" in it ? String(it.offer_id) : null,
      quantity: Number(it.quantity),
    }));
    for (const it of items) {
      if (
        (!it.product_id && !it.offer_id) ||
        !Number.isInteger(it.quantity) ||
        it.quantity < 1 ||
        it.quantity > 99
      ) {
        return { ok: false, error: "Certains articles du panier sont invalides." };
      }
    }

    // Public endpoint: call the place_order RPC through the anon (browser)
    // client — the function is GRANT EXECUTE'd to `anon` and is SECURITY
    // DEFINER, so the service-role key stays confined to admin paths.
    const { data, error } = await getSupabase().rpc("place_order", {
      p_customer_name: name,
      p_customer_phone: phone,
      p_city: city,
      p_address: address,
      p_email: input.email?.trim() || null,
      p_ice: input.ice?.trim() || null,
      p_items: items.map((it) =>
        it.offer_id
          ? { offer_id: it.offer_id, quantity: it.quantity }
          : { product_id: it.product_id, quantity: it.quantity }
      ),
    });

    if (error) throw error;

    const d = data as {
      order_number: string;
      subtotal: number;
      shipping_fee: number;
      total_amount: number;
    };
    return {
      ok: true,
      order_number: d.order_number,
      subtotal: Number(d.subtotal),
      shipping_fee: Number(d.shipping_fee),
      total_amount: Number(d.total_amount),
    };
  } catch (error) {
    console.error(
      "[checkout] failed:",
      JSON.stringify(serializeCheckoutError(error), null, 2)
    );
    return { ok: false, error: "Impossible d'enregistrer la commande. Réessayez." };
  }
}

function serializeCheckoutError(error: unknown): unknown {
  if (error instanceof Error) {
    const err = error as Error & {
      code?: unknown;
      details?: unknown;
      hint?: unknown;
    };
    return {
      name: err.name,
      message: err.message,
      ...(err.code !== undefined && { code: err.code }),
      ...(err.details !== undefined && { details: err.details }),
      ...(err.hint !== undefined && { hint: err.hint }),
      ...(err.stack !== undefined && { stack: err.stack }),
    };
  }
  if (typeof error === "object" && error !== null) {
    const err = error as Record<string, unknown>;
    const hasKnownFields =
      "message" in err || "code" in err || "details" in err || "hint" in err;
    if (hasKnownFields) {
      return {
        ...("message" in err && { message: err.message }),
        ...("code" in err && { code: err.code }),
        ...("details" in err && { details: err.details }),
        ...("hint" in err && { hint: err.hint }),
      };
    }
  }
  return error;
}