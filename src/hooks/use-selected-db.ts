'use client'

import { usePathname, useRouter, useSearchParams } from 'next/navigation'

/**
 * The logical database (SELECT n) being browsed lives in the URL as `?db=`,
 * so it survives a refresh and links can be shared. Falls back to the db in
 * the connection's URL.
 */
export const useSelectedDb = (defaultDb = 0) => {
  const searchParams = useSearchParams()
  const raw = searchParams.get('db')
  const parsed = raw === null ? Number.NaN : Number(raw)
  return Number.isInteger(parsed) && parsed >= 0 ? parsed : defaultDb
}

export const useSelectDb = () => {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()

  return (db: number) => {
    const params = new URLSearchParams(searchParams)
    params.set('db', String(db))
    router.replace(`${pathname}?${params.toString()}`, { scroll: false })
  }
}
