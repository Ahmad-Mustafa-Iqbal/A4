/** Only allow same-origin relative redirect targets (prevents open redirects). */
export function sanitizeNextPath(next: string | null | undefined, fallback = '/dashboard'): string {
  if (!next || !next.startsWith('/') || next.startsWith('//') || next.startsWith('/api/')) {
    return fallback;
  }
  return next;
}
