'use client'

import { type ReactNode, useId } from 'react'
import { z } from 'zod'
import { RADialog, useAppForm } from '@/components/common'
import { parsePairs } from './value-input'

export type ValueItemValues = {
  name: string
  value: string
  score: number
  end: 'head' | 'tail'
}

export type ValueItemDialogConfig = {
  title: string
  description?: ReactNode
  submitLabel: string
  /** Single-line name input: hash field, set or sorted set member. */
  nameLabel?: string
  nameHint?: string
  /** Multi-line value input. `pairs` expects field=value lines (streams). */
  valueLabel?: string
  valueHint?: string
  valueMode?: 'text' | 'pairs'
  scoreLabel?: string
  /** Asks which end of a list to add to. */
  askEnd?: boolean
  initialValue?: string
  initialScore?: number
  onSubmit: (values: ValueItemValues) => Promise<unknown>
}

const END_OPTIONS = [
  { label: 'End of the list', value: 'tail' },
  { label: 'Start of the list', value: 'head' },
]

/** One small form for adding or editing a hash field, list item, member or entry. */
export const ValueItemDialog = ({
  title,
  description,
  submitLabel,
  nameLabel,
  nameHint,
  valueLabel,
  valueHint,
  valueMode = 'text',
  scoreLabel,
  askEnd,
  initialValue = '',
  initialScore = 0,
  pending,
  onClose,
  onSubmit,
}: ValueItemDialogConfig & { pending: boolean; onClose: () => void }) => {
  const formId = useId()
  const schema = z
    .object({
      name: z.string(),
      value: z.string(),
      score: z.union([z.number(), z.nan()]),
      end: z.enum(['head', 'tail']),
    })
    .superRefine((values, ctx) => {
      if (nameLabel && values.name === '') {
        ctx.addIssue({
          code: 'custom',
          path: ['name'],
          message: `Enter a ${nameLabel.toLowerCase()}.`,
        })
      }
      if (scoreLabel && !Number.isFinite(values.score)) {
        ctx.addIssue({
          code: 'custom',
          path: ['score'],
          message: 'Enter a number.',
        })
      }
      if (valueLabel && valueMode === 'pairs' && !parsePairs(values.value)) {
        ctx.addIssue({
          code: 'custom',
          path: ['value'],
          message: 'Write each line as field=value.',
        })
      }
    })

  const form = useAppForm({
    defaultValues: {
      name: '',
      value: initialValue,
      score: initialScore,
      end: 'tail',
    } as ValueItemValues,
    validators: { onChange: schema },
    onSubmit: ({ value }) => onSubmit(value).catch(() => undefined),
  })

  return (
    <RADialog
      open
      onOpenChange={(open) => !open && onClose()}
      title={title}
      description={description}
      size="md"
      actions={[
        { id: 'cancel', label: 'Cancel', variant: 'outline', onClick: onClose },
        {
          id: 'save',
          label: submitLabel,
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
        className="space-y-4"
      >
        {nameLabel ? (
          <form.AppField name="name">
            {(field) => (
              <field.TextField label={nameLabel} hint={nameHint} mono />
            )}
          </form.AppField>
        ) : null}
        {valueLabel ? (
          <form.AppField name="value">
            {(field) => (
              <field.TextareaField
                label={valueLabel}
                hint={valueHint}
                placeholder={
                  valueMode === 'pairs' ? 'status=shipped\nitems=3' : undefined
                }
                rows={valueMode === 'pairs' ? 4 : 3}
                mono
              />
            )}
          </form.AppField>
        ) : null}
        {scoreLabel ? (
          <form.AppField name="score">
            {(field) => <field.NumberField label={scoreLabel} step={0.5} />}
          </form.AppField>
        ) : null}
        {askEnd ? (
          <form.AppField name="end">
            {(field) => (
              <field.SelectField label="Add to" options={END_OPTIONS} />
            )}
          </form.AppField>
        ) : null}
      </form>
    </RADialog>
  )
}
