'use client'

import { RAPageError } from '@/components/common'

export default function AppError({
  error,
  retry,
}: {
  error: unknown
  retry: () => void
}) {
  return <RAPageError error={error} retry={retry} />
}
