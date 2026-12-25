'use client'

import { toast } from 'sonner'

const messageOf = (error: unknown) =>
  error instanceof Error && error.message ? error.message : undefined

/** Toasts with a consistent shape: what failed as the title, the server's reason below. */
export const useToast = () => ({
  successToast: (title: string, description?: string) =>
    toast.success(title, { description }),
  errorToast: (error: unknown, title: string) =>
    toast.error(title, { description: messageOf(error) }),
  infoToast: (title: string, description?: string) =>
    toast(title, { description }),
  warningToast: (title: string, description?: string) =>
    toast.warning(title, { description }),
})
