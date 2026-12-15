/** Route-level loading skeleton for /tickets. */
export default function TicketsLoading() {
  return (
    <div className="animate-pulse space-y-6" aria-busy="true" aria-label="Loading tickets">
      <div>
        <div className="h-4 w-28 rounded bg-slate-200 dark:bg-slate-800" />
        <div className="mt-3 h-8 w-40 rounded-lg bg-slate-200 dark:bg-slate-800" />
        <div className="mt-3 h-4 w-96 max-w-full rounded bg-slate-200 dark:bg-slate-800" />
      </div>
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
        <div className="h-20 border-b border-slate-100 bg-slate-50/60 dark:border-slate-800 dark:bg-slate-800/30" />
        <div className="divide-y divide-slate-100 dark:divide-slate-800">
          {Array.from({ length: 5 }).map((_, index) => (
            <div key={index} className="flex items-start gap-4 px-5 py-5">
              <div className="h-9 w-9 rounded-full bg-slate-200 dark:bg-slate-800" />
              <div className="flex-1">
                <div className="h-4 w-2/3 rounded bg-slate-200 dark:bg-slate-800" />
                <div className="mt-2.5 h-3 w-11/12 rounded bg-slate-100 dark:bg-slate-800" />
                <div className="mt-3 h-3 w-1/3 rounded bg-slate-100 dark:bg-slate-800" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
