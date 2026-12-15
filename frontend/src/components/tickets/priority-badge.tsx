import type { HTMLAttributes } from 'react';
import { ArrowDown, ArrowUp, Minus } from 'lucide-react';
import { PRIORITY_META, cn } from '@/lib/format';
import type { TicketPriority } from '@/lib/types';

export function PriorityBadge({
  priority,
  className = '',
  ...rest
}: { priority: TicketPriority; className?: string } & Omit<HTMLAttributes<HTMLSpanElement>, 'children'>) {
  const meta = PRIORITY_META[priority] ?? PRIORITY_META.medium;
  const Icon = priority === 'high' ? ArrowUp : priority === 'low' ? ArrowDown : Minus;
  return (
    <span
      {...rest}
      className={cn(
        'inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset whitespace-nowrap',
        meta.badge,
        className
      )}
    >
      <Icon className="h-3 w-3" aria-hidden="true" />
      {meta.label}
    </span>
  );
}
