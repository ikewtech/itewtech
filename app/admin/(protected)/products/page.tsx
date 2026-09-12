import { Suspense } from "react";
import type { Metadata } from "next";
import { AdminSkeleton } from "@/components/admin/ui";
import ProductsContent from "./products-content";

export const metadata: Metadata = {
  title: "Produits & Packs | IKEWTECH Admin",
};

export default function AdminProductsPage() {
  return (
    <Suspense fallback={<AdminSkeleton rows={8} />}>
      <ProductsContent />
    </Suspense>
  );
}