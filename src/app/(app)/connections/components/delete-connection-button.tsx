'use client'

import { Trash2Icon } from 'lucide-react'
import { useState } from 'react'
import { RAActionButton, RAConfirmDialog } from '@/components/common'
import { useDeleteConnection } from '../api/hook'
import type { ConnectionSummary } from '../types/api.types'

export const DeleteConnectionButton = ({
  connection,
}: {
  connection: ConnectionSummary
}) => {
  const [open, setOpen] = useState(false)
  const remove = useDeleteConnection()

  return (
    <>
      <RAActionButton
        label={`Delete ${connection.name}`}
        icon={Trash2Icon}
        iconOnly
        destructive
        onClick={() => setOpen(true)}
      />
      <RAConfirmDialog
        open={open}
        onOpenChange={setOpen}
        title={`Delete “${connection.name}”?`}
        description="This removes the saved, encrypted URL from your account. Nothing in Redis itself changes."
        confirmLabel="Delete connection"
        pendingLabel="Deleting…"
        cancelLabel="Keep it"
        destructive
        pending={remove.isPending}
        onConfirm={() =>
          remove.mutate(connection.id, { onSuccess: () => setOpen(false) })
        }
      />
    </>
  )
}
