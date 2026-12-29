import { cn } from '@/core/utils/cn'

interface PlateBadgeProps {
  plate: string
  size?: 'sm' | 'md' | 'lg'
  className?: string
}

export function PlateBadge({ plate, size = 'md', className }: PlateBadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-stretch overflow-hidden rounded-md border border-slate-300 bg-white font-mono font-bold tracking-wider text-slate-950 shadow-xs select-all',
        size === 'sm' && 'h-6 text-[11px]',
        size === 'md' && 'h-8 text-xs',
        size === 'lg' && 'h-10 text-base',
        className,
      )}
    >
      <span
        className={cn(
          'flex items-end justify-center bg-[#1D4ED8] font-sans font-bold text-white',
          size === 'sm' && 'w-3.5 pb-0.5 text-[7px]',
          size === 'md' && 'w-4 pb-0.5 text-[8px]',
          size === 'lg' && 'w-5 pb-1 text-[9px]',
        )}
      >
        TR
      </span>
      <span
        className={cn(
          'flex items-center',
          size === 'sm' && 'px-1.5',
          size === 'md' && 'px-2',
          size === 'lg' && 'px-3',
        )}
      >
        {plate}
      </span>
    </span>
  )
}
