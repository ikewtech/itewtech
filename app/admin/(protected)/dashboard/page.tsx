import { Suspense } from "react";
import type { Metadata } from "next";
import { PageHeader, AdminSkeleton } from "@/components/admin/ui";
import DashboardContent from "./dashboard-content";

export const metadata: Metadata = {
  title: "Tableau de bord | IKEWTECH Admin",
};

export default function AdminDashboardPage() {
  return (
    <div>
      <PageHeader
        title="Tableau de bord"
        subtitle="Vue d'ensemble de votre boutique"
      />
      <Suspense fallback={<AdminSkeleton rows={3} />}>
        <DashboardContent />
      </Suspense>
    </div>
  );
}