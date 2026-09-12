"use server";

import { getServiceClient, requireAdminUser } from "@/lib/supabase-admin";
import type { Order, OrderItem, OrderStatus } from "@/types";

export interface AdminOrderWithItems extends Order {
  items?: OrderItem[];
}

/**
 * Full order list with items (customer PII). Admin read — orders have no
 * anon/authenticated table grants at all, so this must go through the
 * service role.
 */
export async function getAdminOrdersAction(): Promise<AdminOrderWithItems[]> {
  await requireAdminUser();
  const { data, error } = await getServiceClient()
    .from("orders")
    .select(
      "id, order_number, customer_name, customer_phone, city, total_amount, status, created_at, items:order_items(id, product_title, quantity, unit_price)"
    )
    .order("created_at", { ascending: false });
  if (error) throw error;
  return data as AdminOrderWithItems[];
}

export async function updateOrderStatusAction(
  orderId: string,
  status: OrderStatus
): Promise<void> {
  await requireAdminUser();
  const { error } = await getServiceClient()
    .from("orders")
    .update({ status })
    .eq("id", orderId);
  if (error) throw error;
}