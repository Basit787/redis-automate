'use client'

import { SearchIcon } from 'lucide-react'
import { useParams, useRouter, useSearchParams } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'
import { cn } from '@/lib/utils'

const isMac = () =>
  typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform)

/**
 * Inside a connection it searches keys (a plain word becomes *word*);
 * elsewhere it filters saved connections. ⌘K / Ctrl K focuses it.
 */
export const HeaderSearch = ({ className }: { className?: string }) => {
  const params = useParams<{ connectionId?: string }>()
  const searchParams = useSearchParams()
  const router = useRouter()
  const inputRef = useRef<HTMLInputElement>(null)
  const [value, setValue] = useState('')
  const [shortcut, setShortcut] = useState('Ctrl K')
  const connectionId = params.connectionId

  useEffect(() => {
    if (isMac()) setShortcut('⌘K')
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        inputRef.current?.focus()
        inputRef.current?.select()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])

  const submit = () => {
    const query = value.trim()
    if (connectionId) {
      const next = new URLSearchParams()
      const db = searchParams.get('db')
      if (db !== null) next.set('db', db)
      if (query) next.set('pattern', /[*?[]/.test(query) ? query : `*${query}*`)
      router.push(`/connections/${connectionId}/keys?${next.toString()}`)
    } else {
      router.push(
        query ? `/connections?q=${encodeURIComponent(query)}` : '/connections',
      )
    }
  }

  return (
    <search className={cn('relative', className)}>
      <form
        onSubmit={(event) => {
          event.preventDefault()
          submit()
        }}
      >
        <SearchIcon
          aria-hidden
          className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground"
        />
        <input
          ref={inputRef}
          type="search"
          value={value}
          onChange={(event) => setValue(event.target.value)}
          aria-label={connectionId ? 'Search keys' : 'Search connections'}
          placeholder={
            connectionId
              ? 'Search keys, e.g. user:* or session'
              : 'Search connections'
          }
          className="h-10 w-full rounded-full border border-border bg-muted pr-16 pl-10 text-sm outline-none transition-colors placeholder:text-muted-foreground focus:border-ring focus:bg-card focus-visible:ring-3 focus-visible:ring-ring/30"
        />
        <kbd className="pointer-events-none absolute top-1/2 right-3 hidden -translate-y-1/2 rounded-md border border-border bg-card px-1.5 py-0.5 font-sans text-[11px] text-muted-foreground sm:block">
          {shortcut}
        </kbd>
      </form>
    </search>
  )
}
