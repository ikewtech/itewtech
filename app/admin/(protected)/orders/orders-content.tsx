"use client";

import { useEffect, useState } from "react";
import { MessageCircle, Phone, RefreshCw } from "lucide-react";
import { formatMAD } from "@/lib/utils";
import {
  AdminCard,
  PageHeader,
} from "@/components/admin/ui";
import type { Order, OrderItem, OrderStatus } from "@/types";
import {
  getAdminOrdersAction,
  updateOrderStatusAction,
} from "./actions";

interface OrderWithItems extends Order {
  items?: OrderItem[];
}

const WHATSAPP_NUMBER = "212600000000";

const FILTERS: { id: OrderStatus | "all"; label: string }[] = [
  { id: "all", label: "Tous" },
  { id: "pending", label: "En attente" },
  { id: "confirmed", label: "Confirmée" },
  { id: "shipped", label: "Expédiée" },
  { id: "delivered", label: "Livrée" },
  { id: "cancelled", label: "Annulée" },
];

export default function OrdersContent() {
  const [orders, setOrders] = useState<OrderWithItems[]>([]);
  const [filter, setFilter] = useState<OrderStatus | "all">("all");
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      const data = await getAdminOrdersAction();
      setOrders(data as OrderWithItems[]);
    } catch {
      // ignore
    }
    setLoading(false);
  };

  useEffect(() => {
    let ignore = false;
    (async () => {
      setLoading(true);
      try {
        const data = await getAdminOrdersAction();
        if (!ignore) setOrders(data as OrderWithItems[]);
      } catch {
        // ignore
      }
      if (!ignore) setLoading(false);
    })();
    return () => {
      ignore = true;
    };
  }, []);

  const changeStatus = async (id: string, status: OrderStatus) => {
    try {
      await updateOrderStatusAction(id, status);
      setOrders((prev) =>
        prev.map((o) => (o.id === id ? { ...o, status } : o))
      );
    } catch {
      // ignore
    }
  };

  const visible =
    filter === "all" ? orders : orders.filter((o) => o.status === filter);

  const whatsappHref = (order: OrderWithItems) => {
    const items =
      order.items
        ?.map((i) => `• ${i.product_title} x${i.quantity}`)
        .join("\n") ?? "";
    const text = `Bonjour IKEWTECH, concernant la commande ${order.order_number}\nClient: ${order.customer_name}\nTéléphone: ${order.customer_phone}\nVille: ${order.city}\nProduits:\n${items}\nTotal: ${formatMAD(Number(order.total_amount))}`;
    return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(text)}`;
  };

  return (
    <div>
      <PageHeader
        title="Gestion des commandes"
        subtitle={`${orders.length} commande(s)`}
        action={
          <button
            type="button"
            onClick={load}
            className="inline-flex items-center gap-2 rounded-lg border border-border bg-white px-4 py-2 text-sm font-semibold text-foreground hover:border-primary hover:text-primary"
          >
            <RefreshCw className="h-4 w-4" />
            Actualiser
          </button>
        }
      />

      <div className="mb-4 flex flex-wrap items-center gap-2">
        {FILTERS.map((f) => (
          <button
            key={f.id}
            type="button"
            onClick={() => setFilter(f.id)}
            className={`rounded-full px-4 py-1.5 text-sm font-semibold transition-colors ${
              filter === f.id
                ? "bg-navy text-white"
                : "bg-white text-muted-foreground border border-border hover:text-primary"
            }`}
          >
            {f.label}
            <span className="ml-1.5 text-xs opacity-70">
              {f.id === "all"
                ? orders.length
                : orders.filter((o) => o.status === f.id).length}
            </span>
          </button>
        ))}
      </div>

      <AdminCard>
        {loading ? (
          <div className="space-y-3 p-4">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="h-12 animate-pulse rounded-xl bg-slate-100" />
            ))}
          </div>
        ) : visible.length === 0 ? (
          <div className="p-10 text-center text-sm text-muted-foreground">
            Aucune commande trouvée.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border text-left text-xs uppercase text-muted-foreground">
                  <th className="px-4 py-3">N°</th>
                  <th className="px-4 py-3">Client</th>
                  <th className="px-4 py-3">Contact</th>
                  <th className="px-4 py-3">Ville</th>
                  <th className="px-4 py-3">Total</th>
                  <th className="px-4 py-3">Statut</th>
                  <th className="px-4 py-3">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {visible.map((order) => (
                  <tr key={order.id} className="hover:bg-canvas">
                    <td className="px-4 py-3 font-semibold text-primary">
                      {order.order_number}
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-medium text-foreground">
                        {order.customer_name}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {order.created_at
                          ? new Date(order.created_at).toLocaleDateString(
                              "fr-FR"
                            )
                          : ""}
                      </p>
                    </td>
                    <td className="px-4 py-3 text-muted-foreground">
                      {order.customer_phone}
                    </td>
                    <td className="px-4 py-3 text-muted-foreground">
                      {order.city}
                    </td>
                    <td className="px-4 py-3 font-semibold text-foreground">
                      {formatMAD(Number(order.total_amount))}
                    </td>
                    <td className="px-4 py-3">
                      <select
                        value={order.status}
                        onChange={(e) =>
                          changeStatus(order.id, e.target.value as OrderStatus)
                        }
                        className="rounded-lg border border-border bg-white px-2 py-1.5 text-xs font-semibold text-foreground outline-none focus:border-primary"
                      >
                        <option value="pending">En attente</option>
                        <option value="confirmed">Confirmée</option>
                        <option value="shipped">Expédiée</option>
                        <option value="delivered">Livrée</option>
                        <option value="cancelled">Annulée</option>
                      </select>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <a
                          href={whatsappHref(order)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 rounded-lg bg-green-500 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-green-600"
                        >
                          <MessageCircle className="h-3.5 w-3.5" />
                          WhatsApp
                        </a>
                        <a
                          href={`tel:${order.customer_phone}`}
                          className="inline-flex items-center gap-1 rounded-lg bg-charcoal px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-navy"
                        >
                          <Phone className="h-3.5 w-3.5" />
                          Appeler
                        </a>
                      </div>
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