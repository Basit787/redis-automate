import { cn } from '@/lib/utils'

/** Three key bars of decreasing length: keys running down their TTL. */
export const LogoMark = ({ className }: { className?: string }) => (
  <svg
    viewBox="0 0 20 20"
    aria-hidden="true"
    className={cn('size-5 shrink-0', className)}
    fill="currentColor"
  >
    <rect x="2" y="3" width="16" height="3.2" rx="1.6" />
    <rect x="2" y="8.4" width="11" height="3.2" rx="1.6" opacity="0.75" />
    <rect x="2" y="13.8" width="5.5" height="3.2" rx="1.6" opacity="0.5" />
  </svg>
)

/** Mark in a crimson tile, name set on two lines. */
export const Logo = ({ className }: { className?: string }) => (
  <span className={cn('inline-flex items-center gap-2.5', className)}>
    <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-brand text-brand-foreground shadow-sm shadow-brand/30">
      <LogoMark className="size-[18px]" />
    </span>
    <span className="text-[15px] font-semibold leading-[1.1] tracking-tight">
      Redis
      <br />
      Automate
    </span>
  </span>
)
