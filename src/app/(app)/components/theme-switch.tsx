'use client'

import { MoonIcon, SunIcon } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useTheme } from '@/hooks/use-theme'
import { cn } from '@/lib/utils'

/** "Dark mode" row with a switch, for the sidebar. */
export const ThemeSwitch = () => {
  const { theme, toggleTheme } = useTheme()
  const dark = theme === 'dark'

  return (
    <button
      type="button"
      role="switch"
      aria-checked={dark}
      onClick={toggleTheme}
      className="flex w-full items-center gap-2.5 rounded-lg px-2 py-1.5 text-sm font-medium outline-none transition-colors hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50"
    >
      <MoonIcon aria-hidden className="size-4 text-muted-foreground" />
      Dark mode
      <span
        aria-hidden
        className={cn(
          'relative ml-auto h-5 w-9 rounded-full transition-colors',
          dark ? 'bg-brand' : 'bg-input',
        )}
      >
        <span
          className={cn(
            'absolute top-0.5 left-0.5 size-4 rounded-full bg-card shadow-sm transition-transform',
            dark && 'translate-x-4',
          )}
        />
      </span>
    </button>
  )
}

/** Icon button for the top bar on small screens. */
export const ThemeToggleButton = ({ className }: { className?: string }) => {
  const { theme, toggleTheme } = useTheme()
  return (
    <Button
      variant="outline"
      size="icon"
      className={cn('rounded-full', className)}
      onClick={toggleTheme}
      aria-label={
        theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'
      }
    >
      {theme === 'dark' ? <SunIcon /> : <MoonIcon />}
    </Button>
  )
}
