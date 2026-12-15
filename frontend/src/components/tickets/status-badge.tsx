import type { HTMLAttributes } from 'react';
import { STATUS_META, cn } from '@/lib/format';
import type { TicketStatus } from '@/lib/types';

export function StatusBadge({
  status,
  className = '',
  ...rest
}: { status: TicketStatus; className?: string } & Omit<HTMLAttributes<HTMLSpanElement>, 'children'>) {
  const meta = STATUS_META[status] ?? STATUS_META.open;
  return (
    <span
      {...rest}
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset whitespace-nowrap',
        meta.badge,
        className
      )}
    >
      <span className={cn('h-1.5 w-1.5 rounded-full', meta.dot)} aria-hidden="true" />
      {meta.label}
    </span>
  );
}
