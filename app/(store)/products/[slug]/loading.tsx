export default function ProductDetailLoading() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-6">
      <div className="h-4 w-56 rounded bg-canvas animate-pulse" />
      <div className="mt-6 grid grid-cols-1 gap-8 lg:grid-cols-2">
        <div className="aspect-square w-full rounded-2xl bg-canvas animate-pulse" />
        <div className="space-y-4">
          <div className="h-6 w-3/4 rounded bg-canvas animate-pulse" />
          <div className="h-4 w-1/3 rounded bg-canvas animate-pulse" />
          <div className="h-8 w-32 rounded bg-canvas animate-pulse" />
          <div className="h-5 w-full rounded bg-canvas animate-pulse" />
          <div className="h-5 w-2/3 rounded bg-canvas animate-pulse" />
          <div className="h-5 w-5/6 rounded bg-canvas animate-pulse" />
          <div className="flex gap-3 pt-4">
            <div className="h-12 w-32 rounded-lg bg-canvas animate-pulse" />
            <div className="h-12 w-52 rounded-lg bg-canvas animate-pulse" />
          </div>
        </div>
      </div>
    </div>
  );
}
