import { Suspense } from "react";
import type { Metadata } from "next";
import { AdminSkeleton } from "@/components/admin/ui";
import OrdersContent from "./orders-content";

export const metadata: Metadata = {
  title: "Commandes | IKEWTECH Admin",
};

export default function AdminOrdersPage() {
  return (
    <Suspense fallback={<AdminSkeleton rows={8} />}>
      <OrdersContent />
    </Suspense>
  );
}