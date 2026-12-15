import type { Metadata } from 'next';
import { AuthShell } from '@/components/auth-shell';
import { RegisterForm } from '@/components/auth/register-form';

export const metadata: Metadata = {
  title: 'Create a workspace',
  description: 'Create your company workspace on DeskFlow and start managing support tickets in real time.',
};

/**
 * Statically rendered registration page. The form is a client island; the shell
 * and copy are server-rendered and shipped as static HTML.
 */
export default function RegisterPage() {
  return (
    <AuthShell
      eyebrow="Start free"
      headline="Give your support queue a calmer flow."
      description="Create a workspace for your company in under a minute. You become the admin and can invite agents and customers right away."
      bullets={[
        'Every new workspace is isolated from others',
        'Open → In Progress → Resolved → Closed workflow built in',
        'Free plan available — no credit card required',
      ]}
    >
      <RegisterForm />
    </AuthShell>
  );
}
