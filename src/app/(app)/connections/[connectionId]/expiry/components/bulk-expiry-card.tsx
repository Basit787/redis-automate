'use client'

import { useStore } from '@tanstack/react-form'
import { useState } from 'react'
import { z } from 'zod'
import { RACard, RAConfirmDialog, useAppForm } from '@/components/common'
import { useToast } from '@/hooks/use-toast'
import { formatDuration, plural } from '@/lib/format'
import { useBulkExpiry } from '../api/hook'
import type { BulkExpiryPayload, BulkExpiryResult } from '../types/api.types'

const ACTIONS = [
  { label: 'Set an expiry', value: 'set' },
  { label: 'Remove the expiry', value: 'remove' },
]

const SCOPES = [
  { label: 'All matching keys', value: 'all' },
  { label: 'Only keys without an expiry', value: 'without-ttl' },
]

const UNITS = [
  { label: 'Seconds', value: '1' },
  { label: 'Minutes', value: '60' },
  { label: 'Hours', value: '3600' },
  { label: 'Days', value: '86400' },
]

const bulkSchema = z.object({
  pattern: z
    .string()
    .trim()
    .min(1, 'Enter a pattern, e.g. session:*')
    .max(1024, 'Keep the pattern under 1,024 characters.'),
  action: z.enum(['set', 'remove']),
  amount: z
    .number({ error: 'Enter a number.' })
    .int('Use a whole number.')
    .positive('Use a number greater than 0.'),
  unit: z.enum(['1', '60', '3600', '86400']),
  scope: z.enum(['all', 'without-ttl']),
})

type BulkExpiryCardProps = { connectionId: string; db: number }

type Preview = { payload: BulkExpiryPayload; result: BulkExpiryResult }

/** Sets or removes the expiry of every key matching a pattern, after a preview count. */
export const BulkExpiryCard = ({ connectionId, db }: BulkExpiryCardProps) => {
  const preview = useBulkExpiry(connectionId, db)
  const apply = useBulkExpiry(connectionId, db)
  const { infoToast } = useToast()
  const [pending, setPending] = useState<Preview | null>(null)

  const form = useAppForm({
    defaultValues: {
      pattern: '',
      action: 'set' as 'set' | 'remove',
      amount: 1,
      unit: '86400' as '1' | '60' | '3600' | '86400',
      scope: 'without-ttl' as 'all' | 'without-ttl',
    },
    validators: { onChange: bulkSchema },
    onSubmit: async ({ value }) => {
      const payload: BulkExpiryPayload = {
        pattern: value.pattern.trim(),
        ttlSeconds:
          value.action === 'set' ? value.amount * Number(value.unit) : null,
        onlyWithoutTtl: value.action === 'set' && value.scope === 'without-ttl',
        dryRun: true,
      }
      const result = await preview.mutateAsync(payload).catch(() => null)
      if (!result) return
      if (result.matched === 0) {
        infoToast(
          'No keys to change',
          `Nothing in database ${db} matches ${payload.pattern}${payload.onlyWithoutTtl ? ' without an expiry' : payload.ttlSeconds === null ? ' with an expiry' : ''}.`,
        )
        return
      }
      setPending({ payload, result })
    },
  })
  const action = useStore(form.store, (state) => state.values.action)

  const target = pending?.payload
  const count = pending ? plural(pending.result.matched, 'key') : ''

  return (
    <RACard
      title="Set expiry by pattern"
      description={`Changes every key in database ${db} that matches a pattern. You see how many keys match before anything changes.`}
    >
      <form
        noValidate
        onSubmit={(event) => {
          event.preventDefault()
          form.handleSubmit()
        }}
        className="grid gap-4 md:grid-cols-2"
      >
        <form.AppField name="pattern">
          {(field) => (
            <field.TextField
              label="Key pattern"
              placeholder="session:*"
              hint="* matches anything, ? one character. Matching is case-sensitive."
              mono
              maxLength={1024}
            />
          )}
        </form.AppField>
        <form.AppField name="action">
          {(field) => <field.SelectField label="Change" options={ACTIONS} />}
        </form.AppField>

        {action === 'set' ? (
          <>
            <div className="grid grid-cols-2 gap-3">
              <form.AppField name="amount">
                {(field) => <field.NumberField label="Expires in" min={1} />}
              </form.AppField>
              <form.AppField name="unit">
                {(field) => <field.SelectField label="Unit" options={UNITS} />}
              </form.AppField>
            </div>
            <form.AppField name="scope">
              {(field) => (
                <field.SelectField
                  label="Apply to"
                  options={SCOPES}
                  hint="Keys that already expire keep their TTL unless you pick all."
                />
              )}
            </form.AppField>
          </>
        ) : null}

        <div className="md:col-span-2">
          <form.AppForm>
            <form.SubmitButton
              label="Count matching keys"
              pendingLabel="Counting…"
              pending={preview.isPending}
              size="default"
            />
          </form.AppForm>
        </div>
      </form>

      <RAConfirmDialog
        open={pending !== null}
        onOpenChange={(open) => !open && setPending(null)}
        title={
          target?.ttlSeconds === null
            ? `Remove the expiry from ${count}?`
            : `Set expiry on ${count}?`
        }
        description={
          target ? (
            <span className="space-y-2">
              <span className="block">
                Keys matching{' '}
                <span className="break-all font-mono text-xs">
                  {target.pattern}
                </span>{' '}
                in database {db}{' '}
                {target.ttlSeconds === null
                  ? 'will never expire.'
                  : `will expire in ${formatDuration(target.ttlSeconds)}, counted from now.`}
              </span>
              {pending && !pending.result.complete ? (
                <span className="block">
                  The count stopped at the 100,000-key or 10-second limit, so
                  more keys may match. Running it again continues with the rest.
                </span>
              ) : null}
            </span>
          ) : undefined
        }
        confirmLabel={
          target?.ttlSeconds === null ? 'Remove expiry' : 'Set expiry'
        }
        pendingLabel="Saving…"
        destructive={target?.ttlSeconds !== null}
        pending={apply.isPending}
        onConfirm={() =>
          target &&
          apply.mutate(
            { ...target, dryRun: false },
            { onSuccess: () => setPending(null) },
          )
        }
      />
    </RACard>
  )
}
