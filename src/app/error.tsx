'use client'

import { RAPageError } from '@/components/common'

export default function RootError({
  error,
  retry,
}: {
  error: unknown
  retry: () => void
}) {
  return (
    <main className="px-6">
      <RAPageError error={error} retry={retry} title="Something went wrong" />
    </main>
  )
}
