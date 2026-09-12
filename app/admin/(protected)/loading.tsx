import { AdminSkeleton } from "@/components/admin/ui";

export default function AdminLoading() {
  return (
    <div className="flex items-center justify-center py-20">
      <AdminSkeleton rows={6} />
    </div>
  );
}