/** Streaming skeleton for /admin/users while the user list loads. */
export default function AdminUsersLoading() {
  return (
    <div className="animate-pulse space-y-6" aria-busy="true" aria-label="Loading users">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
        <div>
          <div className="h-4 w-28 rounded bg-slate-200 dark:bg-slate-800" />
          <div className="mt-3 h-8 w-56 rounded-lg bg-slate-200 dark:bg-slate-800" />
          <div className="mt-3 h-4 w-96 max-w-full rounded bg-slate-200 dark:bg-slate-800" />
        </div>
        <div className="h-6 w-20 rounded-full bg-slate-200 dark:bg-slate-800" />
      </div>
      <div className="grid gap-4 sm:grid-cols-3">
        {[0, 1, 2].map((card) => (
          <div key={card} className="h-24 rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900" />
        ))}
      </div>
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
        <div className="h-12 border-b border-slate-100 bg-slate-50/60 dark:border-slate-800 dark:bg-slate-800/30" />
        <div className="divide-y divide-slate-100 dark:divide-slate-800">
          {Array.from({ length: 6 }).map((_, index) => (
            <div key={index} className="flex items-center gap-4 px-5 py-4">
              <div className="h-9 w-9 rounded-full bg-slate-200 dark:bg-slate-800" />
              <div className="flex-1">
                <div className="h-4 w-40 rounded bg-slate-200 dark:bg-slate-800" />
                <div className="mt-2 h-3 w-56 rounded bg-slate-100 dark:bg-slate-800" />
              </div>
              <div className="h-10 w-32 rounded-xl bg-slate-200 dark:bg-slate-800" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
