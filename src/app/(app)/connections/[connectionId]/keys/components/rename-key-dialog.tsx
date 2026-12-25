'use client'

import { useId } from 'react'
import { z } from 'zod'
import { RADialog, useAppForm } from '@/components/common'

/** Renames a key, refusing if the new name is taken (RENAMENX). Mounted only while open. */
export const RenameKeyDialog = ({
  keyName,
  pending,
  onClose,
  onSubmit,
}: {
  keyName: string
  pending: boolean
  onClose: () => void
  onSubmit: (newKey: string) => Promise<unknown>
}) => {
  const formId = useId()
  const form = useAppForm({
    defaultValues: { newKey: keyName },
    validators: {
      onChange: z.object({
        newKey: z
          .string()
          .min(1, 'Enter a name.')
          .refine((value) => value !== keyName, 'Enter a different name.'),
      }),
    },
    onSubmit: ({ value }) => onSubmit(value.newKey).catch(() => undefined),
  })

  return (
    <RADialog
      open
      onOpenChange={(open) => !open && onClose()}
      title="Rename key"
      description="The value and expiry stay the same. If a key with the new name exists, nothing changes."
      size="md"
      actions={[
        { id: 'cancel', label: 'Cancel', variant: 'outline', onClick: onClose },
        {
          id: 'save',
          label: 'Rename key',
          type: 'submit',
          form: formId,
          pending,
          pendingLabel: 'Renaming…',
        },
      ]}
    >
      <form
        id={formId}
        noValidate
        onSubmit={(event) => {
          event.preventDefault()
          form.handleSubmit()
        }}
      >
        <form.AppField name="newKey">
          {(field) => <field.TextField label="New name" mono />}
        </form.AppField>
      </form>
    </RADialog>
  )
}
