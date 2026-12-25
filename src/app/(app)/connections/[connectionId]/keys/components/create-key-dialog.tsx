'use client'

import { useStore } from '@tanstack/react-form'
import { useId } from 'react'
import { z } from 'zod'
import { RADialog, useAppForm } from '@/components/common'
import type { CreateKeyPayload, NewKeyValue } from '../types/api.types'
import { KEY_TYPES } from './key-types'
import { isJson, parsePairs, splitLines } from './value-input'

const TYPE_VALUES = [
  'string',
  'hash',
  'list',
  'set',
  'zset',
  'stream',
  'ReJSON-RL',
] as const
type NewKeyType = (typeof TYPE_VALUES)[number]

const TYPE_OPTIONS = KEY_TYPES.map(({ label, value }) => ({ label, value }))

type CreateKeyValues = {
  key: string
  type: NewKeyType
  text: string
  name: string
  score: number
  ttl: number
}

const issue = (
  ctx: z.RefinementCtx,
  path: keyof CreateKeyValues,
  message: string,
) => ctx.addIssue({ code: 'custom', path: [path], message })

// Empty number inputs hold NaN, so the base schema accepts it and the
// checks below decide what each type needs.
const createKeySchema = z
  .object({
    key: z.string(),
    type: z.enum(TYPE_VALUES),
    text: z.string(),
    name: z.string(),
    score: z.union([z.number(), z.nan()]),
    ttl: z.union([z.number(), z.nan()]),
  })
  .superRefine((value, ctx) => {
    if (value.key === '') issue(ctx, 'key', 'Enter a key name.')
    if (
      !Number.isNaN(value.ttl) &&
      !(Number.isInteger(value.ttl) && value.ttl > 0)
    ) {
      issue(ctx, 'ttl', 'Use a whole number of seconds, or leave it empty.')
    }
    switch (value.type) {
      case 'ReJSON-RL':
        if (!isJson(value.text)) issue(ctx, 'text', 'Enter valid JSON.')
        break
      case 'hash':
        if (value.name === '') issue(ctx, 'name', 'Enter a field name.')
        break
      case 'zset':
        if (value.name === '') issue(ctx, 'name', 'Enter a member.')
        if (!Number.isFinite(value.score))
          issue(ctx, 'score', 'Enter a number.')
        break
      case 'list':
      case 'set':
        if (splitLines(value.text).length === 0) {
          issue(ctx, 'text', 'Add at least one line.')
        }
        break
      case 'stream':
        if (!parsePairs(value.text)) {
          issue(ctx, 'text', 'Write each line as field=value.')
        }
        break
    }
  })

const toNewKeyValue = (value: CreateKeyValues): NewKeyValue => {
  switch (value.type) {
    case 'hash':
      return { type: 'hash', field: value.name, value: value.text }
    case 'list':
      return { type: 'list', items: splitLines(value.text) }
    case 'set':
      return { type: 'set', members: splitLines(value.text) }
    case 'zset':
      return { type: 'zset', member: value.name, score: value.score }
    case 'stream':
      return { type: 'stream', fields: parsePairs(value.text) ?? [] }
    case 'ReJSON-RL':
      return { type: 'json', value: value.text }
    default:
      return { type: 'string', value: value.text }
  }
}

/** What the value input is called for each type. */
const TEXT_FIELD: Partial<
  Record<
    NewKeyType,
    { label: string; hint?: string; placeholder?: string; rows: number }
  >
> = {
  string: { label: 'Value', rows: 5 },
  hash: { label: 'Value', rows: 3 },
  list: {
    label: 'Items',
    hint: 'One item per line, added in this order.',
    rows: 5,
  },
  set: { label: 'Members', hint: 'One member per line.', rows: 5 },
  stream: {
    label: 'First entry',
    hint: 'One field=value pair per line.',
    placeholder: 'status=shipped\nitems=3',
    rows: 4,
  },
  'ReJSON-RL': {
    label: 'JSON document',
    placeholder: '{ "name": "Ada" }',
    rows: 6,
  },
}

const isNewKeyType = (value: string | null): value is NewKeyType =>
  TYPE_VALUES.includes(value as NewKeyType)

/** Creates a key with its first value. Mounted only while open. */
export const CreateKeyDialog = ({
  initialType,
  pending,
  onClose,
  onSubmit,
}: {
  /** Pre-selects the type the list is filtered to. */
  initialType: string | null
  pending: boolean
  onClose: () => void
  onSubmit: (payload: CreateKeyPayload) => Promise<unknown>
}) => {
  const formId = useId()
  const form = useAppForm({
    defaultValues: {
      key: '',
      type: isNewKeyType(initialType) ? initialType : 'string',
      text: '',
      name: '',
      score: 0,
      ttl: Number.NaN,
    } as CreateKeyValues,
    validators: { onChange: createKeySchema },
    onSubmit: ({ value }) =>
      onSubmit({
        key: value.key,
        value: toNewKeyValue(value),
        ttlSeconds: Number.isNaN(value.ttl) ? null : value.ttl,
      }).catch(() => undefined),
  })
  const type = useStore(form.store, (state) => state.values.type)
  const textField = TEXT_FIELD[type]

  return (
    <RADialog
      open
      onOpenChange={(open) => !open && onClose()}
      title="New key"
      description="Creates the key with a first value. An existing key is never overwritten."
      size="lg"
      actions={[
        { id: 'cancel', label: 'Cancel', variant: 'outline', onClick: onClose },
        {
          id: 'create',
          label: 'Create key',
          type: 'submit',
          form: formId,
          pending,
          pendingLabel: 'Creating…',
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
        <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_11rem]">
          <form.AppField name="key">
            {(field) => (
              <field.TextField
                label="Key name"
                placeholder="user:1001:profile"
                mono
              />
            )}
          </form.AppField>
          <form.AppField name="type">
            {(field) => (
              <field.SelectField label="Type" options={TYPE_OPTIONS} />
            )}
          </form.AppField>
        </div>

        {type === 'hash' || type === 'zset' ? (
          <form.AppField name="name">
            {(field) => (
              <field.TextField
                label={type === 'hash' ? 'Field' : 'Member'}
                mono
              />
            )}
          </form.AppField>
        ) : null}

        {type === 'zset' ? (
          <form.AppField name="score">
            {(field) => <field.NumberField label="Score" step={0.5} />}
          </form.AppField>
        ) : null}

        {textField ? (
          <form.AppField name="text">
            {(field) => (
              <field.TextareaField
                label={textField.label}
                hint={textField.hint}
                placeholder={textField.placeholder}
                rows={textField.rows}
                mono
              />
            )}
          </form.AppField>
        ) : null}

        <form.AppField name="ttl">
          {(field) => (
            <field.NumberField
              label="Expires in (seconds)"
              hint="Leave empty to keep the key until it's deleted."
              min={1}
            />
          )}
        </form.AppField>
      </form>
    </RADialog>
  )
}
