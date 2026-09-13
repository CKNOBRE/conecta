export function RowSkeleton() {
  return (
    <div className="flex items-center gap-3 rounded-2xl bg-[#131813] p-3 shadow-soft">
      <div className="h-12 w-12 shrink-0 rounded-full shimmer-bg animate-shimmer" />
      <div className="min-w-0 flex-1 space-y-2">
        <div className="h-3.5 w-1/3 rounded-full shimmer-bg animate-shimmer" />
        <div className="h-3 w-2/3 rounded-full shimmer-bg animate-shimmer" />
      </div>
    </div>
  );
}

export function MediaCardSkeleton() {
  return (
    <div className="overflow-hidden rounded-2xl border border-[#202220] bg-[#131813] shadow-card">
      <div className="h-32 shimmer-bg animate-shimmer" />
      <div className="space-y-2 p-3.5">
        <div className="h-3.5 w-2/3 rounded-full shimmer-bg animate-shimmer" />
        <div className="h-3 w-1/2 rounded-full shimmer-bg animate-shimmer" />
      </div>
    </div>
  );
}
