'use client'

import type { ComponentProps, ReactNode } from 'react'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { cn } from '@/lib/utils'

type ButtonVariant = ComponentProps<typeof Button>['variant']

export type RADialogAction = {
  id: string
  label: string
  onClick?: () => void
  variant?: ButtonVariant
  disabled?: boolean
  /** Shows `pendingLabel` and disables the button. */
  pending?: boolean
  pendingLabel?: string
  /** Set to submit a <form id=…> rendered in the dialog body. */
  type?: 'button' | 'submit'
  form?: string
}

export type RADialogProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: string
  description?: ReactNode
  children?: ReactNode
  /** Footer buttons, left to right. The last one is usually the primary action. */
  actions?: RADialogAction[]
  size?: 'sm' | 'md' | 'lg'
}

const sizes = { sm: 'sm:max-w-sm', md: 'sm:max-w-md', lg: 'sm:max-w-2xl' }

/** A general dialog driven by config: title, body and an array of footer actions. */
export const RADialog = ({
  open,
  onOpenChange,
  title,
  description,
  children,
  actions = [],
  size = 'md',
}: RADialogProps) => (
  <Dialog open={open} onOpenChange={onOpenChange}>
    <DialogContent className={cn(sizes[size])}>
      <DialogHeader>
        <DialogTitle>{title}</DialogTitle>
        {description ? (
          <DialogDescription>{description}</DialogDescription>
        ) : null}
      </DialogHeader>
      {children}
      {actions.length > 0 ? (
        <DialogFooter>
          {actions.map((action) => (
            <Button
              key={action.id}
              type={action.type ?? 'button'}
              form={action.form}
              variant={action.variant}
              disabled={action.disabled || action.pending}
              onClick={action.onClick}
            >
              {action.pending && action.pendingLabel
                ? action.pendingLabel
                : action.label}
            </Button>
          ))}
        </DialogFooter>
      ) : null}
    </DialogContent>
  </Dialog>
)

export type RAConfirmDialogProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: string
  description?: ReactNode
  confirmLabel: string
  pendingLabel?: string
  cancelLabel?: string
  pending?: boolean
  destructive?: boolean
  onConfirm: () => void
}

/** Asks before doing something that can't be undone. Stays open until the caller closes it. */
export const RAConfirmDialog = ({
  open,
  onOpenChange,
  title,
  description,
  confirmLabel,
  pendingLabel,
  cancelLabel = 'Cancel',
  pending,
  destructive,
  onConfirm,
}: RAConfirmDialogProps) => (
  <AlertDialog open={open} onOpenChange={onOpenChange}>
    <AlertDialogContent>
      <AlertDialogHeader>
        <AlertDialogTitle>{title}</AlertDialogTitle>
        {description ? (
          <AlertDialogDescription>{description}</AlertDialogDescription>
        ) : null}
      </AlertDialogHeader>
      <AlertDialogFooter>
        <AlertDialogCancel disabled={pending}>{cancelLabel}</AlertDialogCancel>
        <AlertDialogAction
          variant={destructive ? 'destructive' : 'default'}
          disabled={pending}
          onClick={onConfirm}
        >
          {pending && pendingLabel ? pendingLabel : confirmLabel}
        </AlertDialogAction>
      </AlertDialogFooter>
    </AlertDialogContent>
  </AlertDialog>
)
