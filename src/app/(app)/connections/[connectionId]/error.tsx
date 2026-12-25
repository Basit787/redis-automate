'use client'

import { RAPageError } from '@/components/common'

export default function ConnectionError({
  error,
  retry,
}: {
  error: unknown
  retry: () => void
}) {
  return (
    <RAPageError error={error} retry={retry} title="This view failed to load" />
  )
}
