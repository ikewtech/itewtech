import {
  BannerSkeleton,
  ProductGridSkeleton,
  SidebarSkeleton,
} from "@/components/store/skeletons";

export default function StoreLoading() {
  return (
    <div className="mx-auto max-w-7xl space-y-5 px-4 py-5">
      <section className="grid grid-cols-1 gap-5 lg:grid-cols-4">
        <div className="hidden lg:col-span-1 lg:block">
          <SidebarSkeleton />
        </div>
        <div className="lg:col-span-3">
          <BannerSkeleton />
        </div>
      </section>

      <section className="grid grid-cols-1 gap-5 lg:grid-cols-4">
        <div className="hidden lg:col-span-1 lg:block">
          <div className="h-56 rounded-2xl bg-canvas animate-pulse" />
        </div>
        <div className="lg:col-span-3">
          <ProductGridSkeleton />
        </div>
      </section>
    </div>
  );
}
