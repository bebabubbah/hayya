import { pageClass } from "./primitives";

export function DetailSkeleton() {
  return (
    <div className={pageClass} aria-busy="true" aria-label="Loading">
      <div className="mb-4 h-5 w-32 rounded skeleton" />
      <div className="grid gap-8 lg:grid-cols-[1.1fr_1fr]">
        <div className="aspect-[5/4] rounded-3xl skeleton" />
        <div className="space-y-3">
          <div className="h-6 w-40 rounded skeleton" />
          <div className="h-10 w-3/4 rounded skeleton" />
          <div className="h-24 w-full rounded skeleton" />
        </div>
      </div>
    </div>
  );
}
