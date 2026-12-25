'use client'

import { useId } from 'react'
import { z } from 'zod'
import { RADialog, useAppForm } from '@/components/common'

const UNITS = [
  { label: 'Seconds', value: '1' },
  { label: 'Minutes', value: '60' },
  { label: 'Hours', value: '3600' },
  { label: 'Days', value: '86400' },
]

const ttlSchema = z.object({
  amount: z
    .number({ error: 'Enter a number.' })
    .int('Use a whole number.')
    .positive('Use a number greater than 0.'),
  unit: z.enum(['1', '60', '3600', '86400']),
})

type TtlDialogProps = {
  keys: string[]
  pending: boolean
  onClose: () => void
  onSubmit: (ttlSeconds: number) => void
}

/** Sets the same expiry on one or many keys, counted from now. Mounted only while open. */
export const TtlDialog = ({
  keys,
  pending,
  onClose,
  onSubmit,
}: TtlDialogProps) => {
  const formId = useId()
  const form = useAppForm({
    defaultValues: { amount: 1, unit: '3600' as '1' | '60' | '3600' | '86400' },
    validators: { onChange: ttlSchema },
    onSubmit: ({ value }) => onSubmit(value.amount * Number(value.unit)),
  })

  return (
    <RADialog
      open
      onOpenChange={(open) => !open && onClose()}
      title={
        keys.length === 1 ? 'Set expiry' : `Set expiry for ${keys.length} keys`
      }
      description={
        keys.length === 1 ? (
          <span className="break-all font-mono text-xs">{keys[0]}</span>
        ) : (
          'Each key will expire after the same amount of time, counted from now.'
        )
      }
      size="sm"
      actions={[
        { id: 'cancel', label: 'Cancel', variant: 'outline', onClick: onClose },
        {
          id: 'save',
          label: 'Set expiry',
          type: 'submit',
          form: formId,
          pending,
          pendingLabel: 'Saving…',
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
        className="grid grid-cols-2 gap-3"
      >
        <form.AppField name="amount">
          {(field) => <field.NumberField label="Expires in" min={1} />}
        </form.AppField>
        <form.AppField name="unit">
          {(field) => <field.SelectField label="Unit" options={UNITS} />}
        </form.AppField>
      </form>
    </RADialog>
  )
}
