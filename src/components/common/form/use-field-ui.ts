'use client'

import { useStore } from '@tanstack/react-form'
import { useFieldContext } from './form-context'

const toMessage = (error: unknown) =>
  typeof error === 'string'
    ? error
    : error && typeof error === 'object' && 'message' in error
      ? String((error as { message: unknown }).message)
      : null

/**
 * Subscribes a field component to its value and visible errors.
 * Errors show once the field has been left or the form was submitted, not
 * while the first characters are typed. Reading through `useStore` (not
 * `field.state`) keeps fields live under the React Compiler.
 */
export const useFieldUi = <TValue>() => {
  const field = useFieldContext<TValue>()
  const value = useStore(field.store, (state) => state.value)
  const meta = useStore(field.store, (state) => state.meta)
  const submitted = useStore(
    field.form.store,
    (state) => state.submissionAttempts > 0,
  )

  const errors =
    meta.isBlurred || submitted
      ? meta.errors
          .map(toMessage)
          .filter((message): message is string => Boolean(message))
      : []

  return {
    field,
    id: `field-${field.name}`,
    value,
    error: errors[0] ?? null,
  }
}
