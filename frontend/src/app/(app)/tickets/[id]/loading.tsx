/** Streaming skeleton for /tickets/[id] while the server fetches the ticket. */
export default function TicketDetailLoading() {
  return (
    <div className="animate-pulse space-y-6" aria-busy="true" aria-label="Loading ticket">
      <div className="flex items-center justify-between">
        <div className="h-4 w-28 rounded bg-slate-200 dark:bg-slate-800" />
        <div className="h-6 w-16 rounded-full bg-slate-200 dark:bg-slate-800" />
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-center gap-2">
          <div className="h-5 w-12 rounded bg-slate-200 dark:bg-slate-800" />
          <div className="h-6 w-20 rounded-full bg-slate-200 dark:bg-slate-800" />
          <div className="h-6 w-16 rounded-full bg-slate-200 dark:bg-slate-800" />
        </div>
        <div className="mt-4 h-8 w-3/4 rounded-lg bg-slate-200 dark:bg-slate-800" />
        <div className="mt-5 space-y-2.5">
          <div className="h-4 w-full rounded bg-slate-100 dark:bg-slate-800" />
          <div className="h-4 w-11/12 rounded bg-slate-100 dark:bg-slate-800" />
          <div className="h-4 w-2/3 rounded bg-slate-100 dark:bg-slate-800" />
        </div>
        <div className="mt-6 flex flex-wrap gap-4 border-t border-slate-100 pt-5 dark:border-slate-800">
          <div className="h-9 w-40 rounded-full bg-slate-100 dark:bg-slate-800" />
          <div className="h-9 w-36 rounded bg-slate-100 dark:bg-slate-800" />
          <div className="h-9 w-44 rounded bg-slate-100 dark:bg-slate-800" />
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.6fr_1fr]">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <div className="h-5 w-32 rounded bg-slate-200 dark:bg-slate-800" />
          <div className="mt-6 space-y-6">
            {[0, 1, 2].map((row) => (
              <div key={row} className="flex gap-3">
                <div className="h-9 w-9 shrink-0 rounded-full bg-slate-200 dark:bg-slate-800" />
                <div className="flex-1">
                  <div className="h-4 w-40 rounded bg-slate-200 dark:bg-slate-800" />
                  <div className="mt-2 h-16 w-full rounded-xl bg-slate-100 dark:bg-slate-800" />
                </div>
              </div>
            ))}
          </div>
        </div>
        <div className="space-y-4">
          <div className="h-48 rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900" />
          <div className="h-64 rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900" />
        </div>
      </div>
    </div>
  );
}
