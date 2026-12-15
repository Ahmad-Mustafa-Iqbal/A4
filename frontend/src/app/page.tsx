import Link from 'next/link';
import {
  ArrowRight,
  CheckCircle2,
  Clock3,
  GitBranch,
  Inbox,
  LifeBuoy,
  LockKeyhole,
  MessageSquareText,
  Radio,
  ShieldCheck,
  Sparkles,
  UsersRound,
  Zap,
} from 'lucide-react';
import { PublicFooter } from '@/components/public-footer';
import { PublicHeader } from '@/components/public-header';
import { PriorityBadge } from '@/components/tickets/priority-badge';
import { StatusBadge } from '@/components/tickets/status-badge';

const features = [
  {
    icon: Inbox,
    title: 'One shared queue',
    body: 'Every customer request lands in a searchable workspace, filtered by status, priority or free text.',
  },
  {
    icon: Radio,
    title: 'Live by default',
    body: 'New tickets, status changes and comments appear for the whole team instantly — no page refresh needed.',
  },
  {
    icon: ShieldCheck,
    title: 'Roles that make sense',
    body: 'Admins manage people and roles, agents move the workflow forward, customers see only their own tickets.',
  },
  {
    icon: GitBranch,
    title: 'A workflow with guardrails',
    body: 'Open → In Progress → Resolved → Closed. Invalid jumps are rejected by the API, never silently accepted.',
  },
];

const steps = [
  {
    number: '01',
    title: 'Customer opens a ticket',
    body: 'A focused form captures the issue and its priority, validates it with zod and creates it through a Server Action.',
  },
  {
    number: '02',
    title: 'Agent picks it up live',
    body: 'The ticket appears in the agent’s queue instantly. Status changes are optimistic, and roll back if the API says no.',
  },
  {
    number: '03',
    title: 'Everyone stays in the loop',
    body: 'Comments and status moves stream to the customer’s detail page, keeping the conversation in one place.',
  },
];

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-white dark:bg-slate-950">
      <PublicHeader />

      <main id="main-content">
        {/* Hero */}
        <section className="relative overflow-hidden border-b border-slate-200/80 dark:border-slate-800/80">
          <div className="bg-grid absolute inset-0" aria-hidden="true" />
          <div
            className="pointer-events-none absolute -top-40 left-1/2 h-[36rem] w-[36rem] -translate-x-1/2 rounded-full bg-gradient-to-br from-indigo-300/40 via-violet-300/30 to-fuchsia-200/20 blur-3xl dark:from-indigo-600/20 dark:via-violet-600/15 dark:to-fuchsia-600/10"
            aria-hidden="true"
          />
          <div className="relative mx-auto grid w-full max-w-6xl items-center gap-14 px-4 py-20 sm:px-6 lg:grid-cols-[1.05fr_0.95fr] lg:px-8 lg:py-28">
            <div>
              <span className="inline-flex items-center gap-2 rounded-full border border-indigo-200 bg-white/80 px-3.5 py-1.5 text-xs font-semibold text-indigo-700 shadow-sm backdrop-blur dark:border-indigo-500/30 dark:bg-indigo-500/10 dark:text-indigo-300">
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                Real-time support, without the refresh button
              </span>
              <h1 className="mt-6 max-w-2xl text-4xl font-bold tracking-tight text-slate-950 sm:text-5xl lg:text-[3.4rem] lg:leading-[1.08] dark:text-white">
                Support tickets that move at the speed of your{' '}
                <span className="bg-gradient-to-r from-indigo-600 via-violet-600 to-fuchsia-600 bg-clip-text text-transparent dark:from-indigo-400 dark:via-violet-400 dark:to-fuchsia-400">
                  team
                </span>
                .
              </h1>
              <p className="mt-6 max-w-xl text-base leading-7 text-slate-600 sm:text-lg dark:text-slate-300">
                DeskFlow is a multi-tenant workspace where customers raise issues, agents resolve them and
                admins keep roles tidy — with live updates flowing between every screen.
              </p>
              <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                <Link
                  href="/register"
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-indigo-600/25 transition hover:bg-indigo-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-slate-950"
                >
                  Create your workspace
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
                <Link
                  href="/pricing"
                  className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-5 py-3 text-sm font-semibold text-slate-800 shadow-sm transition hover:border-slate-400 hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:hover:border-slate-600 dark:hover:bg-slate-800 dark:focus-visible:ring-offset-slate-950"
                >
                  See pricing
                </Link>
              </div>
              <ul className="mt-8 flex flex-wrap gap-x-6 gap-y-2 text-sm text-slate-600 dark:text-slate-400">
                {['Free plan available', 'No credit card needed', 'Set up in minutes'].map((item) => (
                  <li key={item} className="inline-flex items-center gap-1.5">
                    <CheckCircle2 className="h-4 w-4 text-emerald-500" aria-hidden="true" />
                    {item}
                  </li>
                ))}
              </ul>
            </div>

            {/* Product preview */}
            <div className="relative mx-auto w-full max-w-lg">
              <div
                className="absolute -inset-4 rounded-[2rem] bg-gradient-to-br from-indigo-500/20 via-violet-500/10 to-fuchsia-500/20 blur-2xl"
                aria-hidden="true"
              />
              <div className="relative rounded-2xl border border-slate-200/80 bg-white p-4 shadow-2xl shadow-slate-900/10 sm:p-5 dark:border-slate-700/80 dark:bg-slate-900 dark:shadow-black/40">
                <div className="flex items-center justify-between gap-3 border-b border-slate-100 pb-4 dark:border-slate-800">
                  <div>
                    <p className="text-xs font-medium uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      Acme workspace
                    </p>
                    <p className="mt-0.5 text-sm font-semibold text-slate-900 dark:text-white">Support queue</p>
                  </div>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700 ring-1 ring-inset ring-emerald-600/20 dark:bg-emerald-500/10 dark:text-emerald-300 dark:ring-emerald-400/30">
                    <span className="relative flex h-2 w-2">
                      <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-60" />
                      <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
                    </span>
                    Live
                  </span>
                </div>

                <div className="mt-4 space-y-3">
                  <div className="rounded-xl border border-indigo-200 bg-indigo-50/60 p-3.5 shadow-sm dark:border-indigo-500/30 dark:bg-indigo-500/10">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-xs font-semibold text-indigo-600 dark:text-indigo-300">
                        #26
                      </span>
                      <span className="text-[11px] font-medium text-indigo-600 dark:text-indigo-300">
                        just arrived
                      </span>
                    </div>
                    <p className="mt-1.5 text-sm font-semibold text-slate-900 dark:text-white">
                      Checkout page stuck on loading spinner
                    </p>
                    <div className="mt-2.5 flex items-center gap-2">
                      <StatusBadge status="open" />
                      <PriorityBadge priority="high" />
                    </div>
                  </div>

                  {[
                    { id: '#25', title: 'Invoice PDF is missing line items', status: 'in_progress' as const, priority: 'medium' as const },
                    { id: '#24', title: 'Add SSO metadata refresh', status: 'resolved' as const, priority: 'high' as const },
                    { id: '#23', title: 'Export tickets as CSV', status: 'closed' as const, priority: 'low' as const },
                  ].map((ticket) => (
                    <div
                      key={ticket.id}
                      className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 dark:border-slate-800 dark:bg-slate-950/40"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-xs font-semibold text-slate-500 dark:text-slate-400">
                          {ticket.id}
                        </span>
                        <StatusBadge status={ticket.status} />
                      </div>
                      <p className="mt-1.5 text-sm font-medium text-slate-800 dark:text-slate-200">{ticket.title}</p>
                      <div className="mt-2">
                        <PriorityBadge priority={ticket.priority} />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="absolute -bottom-5 -left-3 hidden items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs font-medium text-slate-700 shadow-lg sm:flex dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200">
                <Zap className="h-4 w-4 text-amber-500" aria-hidden="true" />
                Updated in real time
              </div>
            </div>
          </div>
        </section>

        {/* Feature grid */}
        <section className="mx-auto w-full max-w-6xl px-4 py-20 sm:px-6 lg:px-8" aria-labelledby="features-heading">
          <div className="max-w-2xl">
            <p className="text-sm font-semibold uppercase tracking-widest text-indigo-600 dark:text-indigo-400">
              Everything you need
            </p>
            <h2
              id="features-heading"
              className="mt-3 text-3xl font-bold tracking-tight text-slate-950 sm:text-4xl dark:text-white"
            >
              A calmer way to run customer support
            </h2>
            <p className="mt-4 text-base leading-7 text-slate-600 dark:text-slate-300">
              Built around the moments that matter in a support team: a request arriving, an agent taking
              ownership, and the customer seeing progress.
            </p>
          </div>

          <div className="mt-12 grid gap-6 sm:grid-cols-2">
            {features.map((feature) => (
              <div
                key={feature.title}
                className="group rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition hover:-translate-y-0.5 hover:border-indigo-200 hover:shadow-md dark:border-slate-800 dark:bg-slate-900/60 dark:hover:border-indigo-500/40"
              >
                <span className="inline-grid h-11 w-11 place-items-center rounded-xl bg-indigo-50 text-indigo-600 ring-1 ring-inset ring-indigo-600/10 transition group-hover:bg-indigo-600 group-hover:text-white dark:bg-indigo-500/10 dark:text-indigo-300 dark:ring-indigo-400/20">
                  <feature.icon className="h-5 w-5" aria-hidden="true" />
                </span>
                <h3 className="mt-5 text-lg font-semibold text-slate-900 dark:text-white">{feature.title}</h3>
                <p className="mt-2 text-sm leading-6 text-slate-600 dark:text-slate-300">{feature.body}</p>
              </div>
            ))}
          </div>
        </section>

        {/* How it works */}
        <section className="border-y border-slate-200 bg-slate-50/80 dark:border-slate-800 dark:bg-slate-900/40">
          <div className="mx-auto w-full max-w-6xl px-4 py-20 sm:px-6 lg:px-8">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
              <div className="max-w-xl">
                <p className="text-sm font-semibold uppercase tracking-widest text-indigo-600 dark:text-indigo-400">
                  How it flows
                </p>
                <h2 className="mt-3 text-3xl font-bold tracking-tight text-slate-950 sm:text-4xl dark:text-white">
                  From “we have a problem” to resolved
                </h2>
              </div>
              <p className="max-w-sm text-sm leading-6 text-slate-600 dark:text-slate-400">
                Three roles, one shared timeline. Each screen shows only what that person needs to do next.
              </p>
            </div>

            <ol className="mt-12 grid gap-6 lg:grid-cols-3">
              {steps.map((step) => (
                <li
                  key={step.number}
                  className="relative rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900"
                >
                  <span className="font-mono text-sm font-bold text-indigo-600 dark:text-indigo-400">
                    {step.number}
                  </span>
                  <h3 className="mt-4 text-lg font-semibold text-slate-900 dark:text-white">{step.title}</h3>
                  <p className="mt-2 text-sm leading-6 text-slate-600 dark:text-slate-300">{step.body}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* Role cards */}
        <section className="mx-auto w-full max-w-6xl px-4 py-20 sm:px-6 lg:px-8" aria-labelledby="roles-heading">
          <div className="grid gap-10 lg:grid-cols-[0.9fr_1.1fr] lg:items-center">
            <div>
              <p className="text-sm font-semibold uppercase tracking-widest text-indigo-600 dark:text-indigo-400">
                Built for every seat
              </p>
              <h2
                id="roles-heading"
                className="mt-3 text-3xl font-bold tracking-tight text-slate-950 sm:text-4xl dark:text-white"
              >
                The right view for every role
              </h2>
              <p className="mt-4 text-base leading-7 text-slate-600 dark:text-slate-300">
                Access is enforced on the server and in middleware, not just by hiding a button. Every
                workspace is isolated, so two companies on DeskFlow never see each other’s data.
              </p>
              <div className="mt-6 flex items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm text-slate-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300">
                <LockKeyhole className="h-5 w-5 shrink-0 text-indigo-500" aria-hidden="true" />
                Sessions live in httpOnly cookies. JavaScript in the browser can never read your tokens.
              </div>
            </div>

            <div className="grid gap-4">
              {[
                {
                  icon: ShieldCheck,
                  role: 'Admins',
                  accent: 'bg-indigo-50 text-indigo-600 dark:bg-indigo-500/10 dark:text-indigo-300',
                  body: 'See workspace-wide ticket stats, manage the team and change roles from a dedicated users page.',
                },
                {
                  icon: LifeBuoy,
                  role: 'Agents',
                  accent: 'bg-teal-50 text-teal-600 dark:bg-teal-500/10 dark:text-teal-300',
                  body: 'Work the shared queue, move tickets through the status workflow and reply to customers.',
                },
                {
                  icon: UsersRound,
                  role: 'Customers',
                  accent: 'bg-orange-50 text-orange-600 dark:bg-orange-500/10 dark:text-orange-300',
                  body: 'Raise tickets, follow progress live and comment — with a private view of only their own requests.',
                },
              ].map((item) => (
                <div
                  key={item.role}
                  className="flex items-start gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900/60"
                >
                  <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl ${item.accent}`}>
                    <item.icon className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <div>
                    <h3 className="text-base font-semibold text-slate-900 dark:text-white">{item.role}</h3>
                    <p className="mt-1 text-sm leading-6 text-slate-600 dark:text-slate-300">{item.body}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* CTA */}
        <section className="mx-auto w-full max-w-6xl px-4 pb-24 sm:px-6 lg:px-8">
          <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-indigo-600 via-violet-600 to-fuchsia-600 px-6 py-12 shadow-xl shadow-indigo-600/20 sm:px-12 sm:py-16">
            <div
              className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-white/15 blur-2xl"
              aria-hidden="true"
            />
            <div className="relative flex flex-col items-start justify-between gap-8 lg:flex-row lg:items-center">
              <div className="max-w-2xl">
                <h2 className="text-3xl font-bold tracking-tight text-white sm:text-4xl">
                  Ready to give your support queue a flow?
                </h2>
                <p className="mt-4 text-base leading-7 text-indigo-100">
                  Create a free workspace, invite your team and watch the first ticket arrive live.
                </p>
              </div>
              <div className="flex flex-col gap-3 sm:flex-row">
                <Link
                  href="/register"
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-semibold text-indigo-700 shadow-sm transition hover:bg-indigo-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-indigo-600"
                >
                  Get started free
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
                <Link
                  href="/login"
                  className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/30 bg-white/10 px-5 py-3 text-sm font-semibold text-white backdrop-blur transition hover:bg-white/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
                >
                  <MessageSquareText className="h-4 w-4" aria-hidden="true" />
                  Log in to a workspace
                </Link>
              </div>
            </div>
            <div className="relative mt-8 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs font-medium text-indigo-100">
              <span className="inline-flex items-center gap-1.5">
                <Clock3 className="h-3.5 w-3.5" aria-hidden="true" />
                Live updates in under a second
              </span>
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                Tenant-isolated by design
              </span>
            </div>
          </div>
        </section>
      </main>

      <PublicFooter />
    </div>
  );
}
