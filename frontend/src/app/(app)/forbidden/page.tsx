import { Forbidden403 } from '@/components/forbidden-403';

export const metadata = {
  title: 'Access denied',
};

/**
 * Rendered (or rewritten to by middleware) when a signed-in user reaches a
 * route their role is not allowed to use, e.g. a customer opening /admin/users.
 */
export default function ForbiddenPage() {
  return (
    <Forbidden403
      title="You don’t have access to that page"
      message="This area is restricted to workspace admins. If you believe you should have access, ask an admin to update your role."
    />
  );
}
