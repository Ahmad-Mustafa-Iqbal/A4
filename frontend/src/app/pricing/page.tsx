import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowRight, Check, HelpCircle, RefreshCw, Sparkles } from 'lucide-react';
import { PublicFooter } from '@/components/public-footer';
import { PublicHeader } from '@/components/public-header';
import { backendBaseUrl } from '@/lib/backend';
import { FALLBACK_PLANS } from '@/lib/plans';
import type { Plan } from '@/lib/types';

export const metadata: Metadata = {
  title: 'Pricing',
  description: 'Simple DeskFlow pricing for growing support teams. Compare the Free, Pro and Enterprise plans.',
};

/**
 * Incremental Static Regeneration: the page is prerendered and refreshed at
 * most every 120 seconds. The plan list comes from the public GET /api/v1/plans
 * endpoint with the same 120-second revalidation window.
 */
export const revalidate = 120;

async function getPlans(): Promise<Plan[]> {
  try {
    const res = await fetch(`${backendBaseUrl()}/api/v1/plans`, {
      next: { revalidate: 120 },
    });
    if (!res.ok) throw new Error(`Plans request failed with ${res.status}`);
    const json = (await res.json()) as { success: boolean; data?: Plan[] };
    if (!json.success || !Array.isArray(json.data) || json.data.length === 0) {
      throw new Error('Unexpected plans payload');
    }
    return json.data;
  } catch {
    // Keeps builds portable when the API is not running (e.g. CI); live ISR revalidation uses the API.
    return FALLBACK_PLANS;
  }
}

export default async function PricingPage() {
  const plans = await getPlans();

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950">
      <PublicHeader />

      <main id="main-content">
        <section className="relative overflow-hidden border-b border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-950">
          <div className="bg-grid absolute inset-0" aria-hidden="true" />
          <div
            className="pointer-events-none absolute -top-32 left-1/2 h-96 w-[42rem] -translate-x-1/2 rounded-full bg-gradient-to-r from-indigo-300/35 via-violet-300/30 to-fuchsia-200/20 blur-3xl dark:from-indigo-600/20 dark:via-violet-600/15 dark:to-fuchsia-600/10"
            aria-hidden="true"
          />
          <div className="relative mx-auto w-full max-w-6xl px-4 pb-16 pt-20 text-center sm:px-6 lg:px-8">
            <span className="inline-flex items-center gap-2 rounded-full border border-indigo-200 bg-white/80 px-3.5 py-1.5 text-xs font-semibold text-indigo-700 shadow-sm backdrop-blur dark:border-indigo-500/30 dark:bg-indigo-500/10 dark:text-indigo-300">
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              Simple, transparent pricing
            </span>
            <h1 className="mx-auto mt-6 max-w-3xl text-4xl font-bold tracking-tight text-slate-950 sm:text-5xl dark:text-white">
              Pick the plan that fits your support team
            </h1>
            <p className="mx-auto mt-5 max-w-2xl text-base leading-7 text-slate-600 sm:text-lg dark:text-slate-300">
              Start free, upgrade when your queue grows. Every plan includes real-time updates, secure
              cookie-based sessions and complete tenant isolation.
            </p>
          </div>
        </section>

        <section className="mx-auto w-full max-w-6xl px-4 py-16 sm:px-6 lg:px-8" aria-label="Pricing plans">
          <div className="grid gap-6 lg:grid-cols-3 lg:items-stretch">
            {plans.map((plan) => (
              <article
                key={plan.id}
                className={`relative flex flex-col rounded-2xl border bg-white p-7 shadow-sm dark:bg-slate-900 ${
                  plan.highlighted
                    ? 'border-indigo-500 shadow-lg shadow-indigo-600/10 ring-1 ring-indigo-500 dark:border-indigo-400 dark:ring-indigo-400'
                    : 'border-slate-200 dark:border-slate-800'
                }`}
              >
                {plan.badge && (
                  <span className="absolute -top-3.5 left-6 inline-flex items-center gap-1 rounded-full bg-indigo-600 px-3 py-1 text-xs font-semibold text-white shadow-sm">
                    <Sparkles className="h-3 w-3" aria-hidden="true" />
                    {plan.badge}
                  </span>
                )}

                <div>
                  <h2 className="text-lg font-semibold text-slate-900 dark:text-white">{plan.name}</h2>
                  <p className="mt-2 min-h-12 text-sm leading-6 text-slate-600 dark:text-slate-300">
                    {plan.tagline}
                  </p>
                </div>

                <div className="mt-6 flex items-end gap-1.5 border-b border-slate-100 pb-6 dark:border-slate-800">
                  <span className="text-5xl font-bold tracking-tight text-slate-950 dark:text-white">
                    ${plan.priceMonthly}
                  </span>
                  <span className="pb-1.5 text-sm font-medium text-slate-500 dark:text-slate-400">
                    {plan.priceMonthly === 0 ? 'forever' : `per month, ${plan.currency}`}
                  </span>
                </div>

                <ul className="mt-6 flex-1 space-y-3.5" aria-label={`${plan.name} plan features`}>
                  {plan.features.map((feature) => (
                    <li key={feature} className="flex items-start gap-3 text-sm text-slate-700 dark:text-slate-200">
                      <span
                        className={`mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full ${
                          plan.highlighted
                            ? 'bg-indigo-600 text-white'
                            : 'bg-indigo-50 text-indigo-600 dark:bg-indigo-500/10 dark:text-indigo-300'
                        }`}
                      >
                        <Check className="h-3 w-3" strokeWidth={3} aria-hidden="true" />
                      </span>
                      <span className="leading-5">{feature}</span>
                    </li>
                  ))}
                </ul>

                <Link
                  href={plan.id === 'enterprise' ? '/register' : '/register'}
                  className={`mt-8 inline-flex w-full items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-slate-900 ${
                    plan.highlighted
                      ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/25 hover:bg-indigo-500'
                      : 'border border-slate-300 bg-white text-slate-800 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  {plan.ctaLabel}
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </article>
            ))}
          </div>

          <div className="mt-10 flex flex-col items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white px-6 py-5 text-sm shadow-sm sm:flex-row dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-start gap-3">
              <HelpCircle className="mt-0.5 h-5 w-5 shrink-0 text-indigo-500" aria-hidden="true" />
              <div>
                <p className="font-semibold text-slate-900 dark:text-white">Need something tailored?</p>
                <p className="mt-0.5 text-slate-600 dark:text-slate-300">
                  Create a workspace first and our team will help you choose the right plan.
                </p>
              </div>
            </div>
            <Link
              href="/register"
              className="inline-flex shrink-0 items-center gap-2 rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 dark:bg-white dark:text-slate-900 dark:hover:bg-slate-200 dark:focus-visible:ring-offset-slate-900"
            >
              Create workspace
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>

          <p className="mt-6 flex items-center justify-center gap-2 text-xs text-slate-500 dark:text-slate-400">
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            Plan data is refreshed in the background every 120 seconds (ISR).
          </p>
        </section>
      </main>

      <PublicFooter />
    </div>
  );
}
