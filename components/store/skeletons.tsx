const shimmer = "bg-canvas animate-pulse";

export function ProductCardSkeleton() {
  return (
    <div className="flex flex-col overflow-hidden rounded-xl border border-border bg-white">
      <div className={`aspect-square w-full ${shimmer}`} />
      <div className="flex flex-1 flex-col gap-2 p-3">
        <div className="h-3 w-16 rounded bg-canvas animate-pulse" />
        <div className="h-4 w-full rounded bg-canvas animate-pulse" />
        <div className="h-4 w-2/3 rounded bg-canvas animate-pulse" />
        <div className="mt-auto flex items-end justify-between pt-3">
          <div className="h-5 w-20 rounded bg-canvas animate-pulse" />
        </div>
      </div>
    </div>
  );
}

export function ProductGridSkeleton({ count = 10 }: { count?: number }) {
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5">
      {Array.from({ length: count }).map((_, i) => (
        <ProductCardSkeleton key={i} />
      ))}
    </div>
  );
}

export function BannerSkeleton() {
  return <div className={`aspect-[2/1] w-full rounded-2xl bg-charcoal/10 animate-pulse`} />;
}

export function SidebarSkeleton() {
  return (
    <div className="space-y-2">
      {Array.from({ length: 7 }).map((_, i) => (
        <div key={i} className="h-9 w-full rounded-lg bg-canvas animate-pulse" />
      ))}
    </div>
  );
}
