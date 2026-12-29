import { cn } from '@/core/utils/cn'
import { WORK_ORDER_STATUS_META, type WorkOrderStatus } from '@/data/contracts/types'

interface StatusBadgeProps {
  status: WorkOrderStatus
  compact?: boolean
  className?: string
}

export function StatusBadge({ status, compact = false, className }: StatusBadgeProps) {
  const meta = WORK_ORDER_STATUS_META[status]
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold whitespace-nowrap',
        meta.badgeClass,
        className,
      )}
    >
      <span className={cn('h-1.5 w-1.5 rounded-full', meta.dotClass)} />
      {compact ? meta.shortLabel : meta.label}
    </span>
  )
}
