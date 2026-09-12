"use server";

import { getServiceClient, requireAdminUser } from "@/lib/supabase-admin";
import type { Order } from "@/types";

export interface DashboardData {
  orders: Order[];
  lowStockCount: number;
  revenue: number;
}

/**
 * Aggregated dashboard data. Admin read — orders have no anon/authenticated
 * table grants, so this goes through the service role.
 */
export async function getDashboardDataAction(): Promise<DashboardData> {
  await requireAdminUser();
  const supabase = getServiceClient();

  const [ordersRes, lowStockRes, revenueRes] = await Promise.all([
    supabase
      .from("orders")
      .select(
        "id, order_number, customer_name, city, total_amount, status, created_at"
      )
      .order("created_at", { ascending: false }),
    supabase
      .from("products")
      .select("*", { count: "exact", head: true })
      .lte("stock_quantity", 10),
    supabase.from("orders").select("total_amount").neq("status", "cancelled"),
  ]);

  if (ordersRes.error) throw ordersRes.error;
  if (lowStockRes.error) throw lowStockRes.error;
  if (revenueRes.error) throw revenueRes.error;

  const revenue = (revenueRes.data as { total_amount: number }[]).reduce(
    (sum, o) => sum + Number(o.total_amount),
    0
  );

  return {
    orders: ordersRes.data as Order[],
    lowStockCount: lowStockRes.count ?? 0,
    revenue,
  };
}