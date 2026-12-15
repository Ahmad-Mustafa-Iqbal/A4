'use client';

import { Moon, Sun } from 'lucide-react';

/**
 * Theme toggle is a tiny client island: it flips the `dark` class on <html>
 * and stores the preference in localStorage. Static pages can include it
 * without becoming dynamic.
 */
export function ThemeToggle({ className = '' }: { className?: string }) {
  function toggleTheme() {
    const root = document.documentElement;
    const nextIsDark = !root.classList.contains('dark');
    root.classList.toggle('dark', nextIsDark);
    try {
      localStorage.setItem('deskflow-theme', nextIsDark ? 'dark' : 'light');
    } catch {
      // Private mode: theme still applies for this page view.
    }
  }

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label="Toggle dark mode"
      title="Toggle dark mode"
      className={`inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white/80 text-slate-600 shadow-sm transition hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 dark:border-slate-700 dark:bg-slate-900/80 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white ${className}`}
    >
      <Sun className="h-4 w-4 dark:hidden" aria-hidden="true" />
      <Moon className="hidden h-4 w-4 dark:block" aria-hidden="true" />
    </button>
  );
}
