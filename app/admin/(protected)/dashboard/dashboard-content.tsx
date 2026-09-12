"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  TrendingUp,
  ShoppingBag,
  Clock,
  AlertTriangle,
  ArrowRight,
} from "lucide-react";
import {
  getDashboardDataAction,
} from "./actions";
import { formatMAD } from "@/lib/utils";
import { AdminCard, StatusBadge } from "@/components/admin/ui";
import type { Order } from "@/types";

export default function DashboardContent() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [lowStockCount, setLowStockCount] = useState(0);
  const [revenue, setRevenue] = useState(0);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const data = await getDashboardDataAction();
        if (cancelled) return;
        setOrders(data.orders as Order[]);
        setLowStockCount(data.lowStockCount);
        setRevenue(data.revenue);
      } catch {
        // ignore
      }
      if (!cancelled) setLoaded(true);
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const totalRevenue = revenue;
  const pendingCount = orders.filter((o) => o.status === "pending").length;
  const recentOrders = orders.slice(0, 6);

  const stats = [
    {
      label: "Chiffre d'affaires",
      value: formatMAD(totalRevenue),
      icon: TrendingUp,
      color: "text-primary",
      bg: "bg-primary/10",
    },
    {
      label: "Total commandes",
      value: String(orders.length),
      icon: ShoppingBag,
      color: "text-blue-600",
      bg: "bg-blue-100",
    },
    {
      label: "Commandes en attente",
      value: String(pendingCount),
      icon: Clock,
      color: "text-amber-600",
      bg: "bg-amber-100",
    },
    {
      label: "Alertes stock bas",
      value: String(lowStockCount),
      icon: AlertTriangle,
      color: "text-red-600",
      bg: "bg-red-100",
    },
  ];

  if (!loaded) {
    return (
      <div className="animate-pulse space-y-6">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-24 rounded-2xl bg-slate-200" />
          ))}
        </div>
        <div className="h-72 rounded-2xl bg-slate-100" />
      </div>
    );
  }

  return (
    <div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((s) => (
          <AdminCard key={s.label} className="flex items-center gap-4 p-5">
            <span className={`grid h-12 w-12 place-items-center rounded-xl ${s.bg}`}>
              <s.icon className={`h-6 w-6 ${s.color}`} />
            </span>
            <div>
              <p className="text-xs uppercase tracking-wide text-muted-foreground">
                {s.label}
              </p>
              <p className="text-2xl font-extrabold text-foreground">
                {s.value}
              </p>
            </div>
          </AdminCard>
        ))}
      </div>

      <AdminCard className="mt-6">
        <div className="flex items-center justify-between border-b border-border px-5 py-4">
          <h2 className="text-base font-bold text-foreground">
            Commandes récentes
          </h2>
          <Link
            href="/admin/orders"
            className="flex items-center gap-1 text-sm font-semibold text-primary hover:underline"
          >
            Tout voir
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
        {recentOrders.length === 0 ? (
          <div className="p-8 text-center text-sm text-muted-foreground">
            Aucune commande pour le moment.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border text-left text-xs uppercase text-muted-foreground">
                  <th className="px-5 py-3">N°</th>
                  <th className="px-5 py-3">Client</th>
                  <th className="px-5 py-3">Ville</th>
                  <th className="px-5 py-3">Total</th>
                  <th className="px-5 py-3">Statut</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {recentOrders.map((o) => (
                  <tr key={o.id} className="hover:bg-canvas">
                    <td className="px-5 py-3 font-semibold text-primary">
                      {o.order_number}
                    </td>
                    <td className="px-5 py-3 text-foreground">
                      {o.customer_name}
                    </td>
                    <td className="px-5 py-3 text-muted-foreground">
                      {o.city}
                    </td>
                    <td className="px-5 py-3 font-semibold text-foreground">
                      {formatMAD(Number(o.total_amount))}
                    </td>
                    <td className="px-5 py-3">
                      <StatusBadge status={o.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </AdminCard>
    </div>
  );
}