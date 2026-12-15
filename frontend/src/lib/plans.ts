import 'server-only';
import type { Plan } from './types';

/** Used only if the backend is unreachable at build time (CI); live requests still hit GET /api/v1/plans. */
export const FALLBACK_PLANS: Plan[] = [
  {
    id: 'free',
    name: 'Free',
    tagline: 'For individuals and small teams testing the waters.',
    priceMonthly: 0,
    currency: 'USD',
    highlighted: false,
    ctaLabel: 'Start for free',
    features: [
      'Up to 3 team members',
      '100 tickets per month',
      'Email support inbox',
      'Community help centre',
    ],
  },
  {
    id: 'pro',
    name: 'Pro',
    tagline: 'For growing support teams that need speed and insight.',
    priceMonthly: 29,
    currency: 'USD',
    highlighted: true,
    badge: 'Most popular',
    ctaLabel: 'Start 14-day trial',
    features: [
      'Unlimited team members',
      'Unlimited tickets and comments',
      'Real-time ticket updates',
      'Priority and status workflows',
      'Role-based access control',
    ],
  },
  {
    id: 'enterprise',
    name: 'Enterprise',
    tagline: 'For large organisations with advanced security needs.',
    priceMonthly: 99,
    currency: 'USD',
    highlighted: false,
    ctaLabel: 'Talk to sales',
    features: [
      'Everything in Pro',
      'Dedicated success manager',
      'Custom SLA and audit logs',
      'Single sign-on (SSO)',
      '99.9% uptime commitment',
    ],
  },
];
