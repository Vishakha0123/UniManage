export default function PageSkeleton({ fullScreen = false, label = "Loading page" }) {
  return (
    <div role="status" aria-live="polite" className={fullScreen ? "min-h-screen bg-[var(--app-bg)] p-6 md:p-12" : "space-y-6"}>
      <span className="sr-only">{label}</span>
      <div aria-hidden="true" className="mx-auto max-w-7xl space-y-6">
        <div className="skeleton-shimmer h-8 w-48 max-w-full rounded-lg" />
        <div className="skeleton-shimmer h-4 w-72 max-w-full rounded-lg" />
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {[0, 1, 2].map(i => <div key={i} className="app-surface rounded-2xl p-5"><div className="skeleton-shimmer mb-4 h-4 w-24 rounded" /><div className="skeleton-shimmer h-10 w-32 max-w-full rounded-lg" /></div>)}
        </div>
        <div className="app-surface space-y-4 rounded-2xl p-6">
          {[0, 1, 2, 3].map(i => <div key={i} className="skeleton-shimmer h-12 rounded-xl" />)}
        </div>
      </div>
    </div>
  );
}
