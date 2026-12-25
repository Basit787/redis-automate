'use client'

import { useToast } from './use-toast'

/** Copies text and confirms with a toast. */
export const useCopy = () => {
  const { successToast, errorToast } = useToast()

  return async (text: string, what = 'Text') => {
    try {
      await navigator.clipboard.writeText(text)
      successToast(`${what} copied`)
    } catch (error) {
      errorToast(error, `Could not copy ${what.toLowerCase()}`)
    }
  }
}
