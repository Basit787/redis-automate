'use client'

import { useStore } from '@tanstack/react-form'
import { LockIcon, TriangleAlertIcon } from 'lucide-react'
import { z } from 'zod'
import { RACard, RAErrorState, useAppForm } from '@/components/common'
import { Skeleton } from '@/components/ui/skeleton'
import { formatBytes } from '@/lib/format'
import { useRedisConfig, useUpdateRedisConfig } from '../api/hook'

const MB = 1024 ** 2
const GB = 1024 ** 3

const UNITS = [
  { label: 'MB', value: String(MB) },
  { label: 'GB', value: String(GB) },
]

const limitSchema = z.object({
  amount: z
    .number({ error: 'Enter a number.' })
    .int('Use a whole number.')
    .min(0, 'Use 0 or more.'),
  unit: z.enum([String(MB), String(GB)]),
})

const LimitForm = ({
  connectionId,
  db,
  currentBytes,
  usedBytes,
  policy,
}: {
  connectionId: string
  db: number
  currentBytes: number
  usedBytes: number
  policy: string
}) => {
  const update = useUpdateRedisConfig(connectionId, db)
  const inGb = currentBytes > 0 && currentBytes % GB === 0
  const form = useAppForm({
    defaultValues: {
      amount: Math.round(currentBytes / (inGb ? GB : MB)),
      unit: String(inGb ? GB : MB),
    },
    validators: { onChange: limitSchema },
    onSubmit: ({ value }) =>
      update
        .mutateAsync({ maxmemoryBytes: value.amount * Number(value.unit) })
        .catch(() => undefined),
  })
  const nextBytes = useStore(
    form.store,
    (state) => (state.values.amount || 0) * Number(state.values.unit),
  )
  const belowUsage = nextBytes > 0 && nextBytes < usedBytes

  return (
    <form
      noValidate
      onSubmit={(event) => {
        event.preventDefault()
        form.handleSubmit()
      }}
      className="space-y-3"
    >
      <div className="grid grid-cols-[minmax(0,1fr)_7rem] gap-3">
        <form.AppField name="amount">
          {(field) => (
            <field.NumberField
              label="New limit"
              min={0}
              hint="0 removes the limit."
            />
          )}
        </form.AppField>
        <form.AppField name="unit">
          {(field) => <field.SelectField label="Unit" options={UNITS} />}
        </form.AppField>
      </div>
      {belowUsage ? (
        <p className="flex items-start gap-2 rounded-lg bg-warn-soft px-3 py-2.5 text-sm">
          <TriangleAlertIcon
            aria-hidden
            className="mt-0.5 size-4 shrink-0 text-warn"
          />
          <span>
            That's below the {formatBytes(usedBytes)} Redis already uses. As
            soon as you save, Redis{' '}
            {policy === 'noeviction'
              ? 'rejects every write until memory drops'
              : 'starts evicting keys until it fits'}
            .
          </span>
        </p>
      ) : null}
      <form.AppForm>
        <form.SubmitButton
          label="Set limit"
          pendingLabel="Saving…"
          pending={update.isPending}
          size="default"
          variant={belowUsage ? 'destructive' : 'default'}
        />
      </form.AppForm>
    </form>
  )
}

type MemoryLimitCardProps = {
  connectionId: string
  db: number
  usedBytes: number
  policy: string
}

/** maxmemory: the most memory Redis may use for data before it evicts or refuses writes. */
export const MemoryLimitCard = ({
  connectionId,
  db,
  usedBytes,
  policy,
}: MemoryLimitCardProps) => {
  const config = useRedisConfig(connectionId, db)

  return (
    <RACard
      title="Memory limit"
      description="The most memory Redis may use for data (maxmemory)."
    >
      {config.isPending ? (
        <div className="space-y-3">
          <Skeleton className="h-6 w-32" />
          <Skeleton className="h-9 w-full" />
        </div>
      ) : config.isError ? (
        <RAErrorState
          title="Couldn't read the memory limit"
          error={config.error}
          onRetry={() => config.refetch()}
          retrying={config.isFetching}
        />
      ) : (
        <div className="space-y-4">
          <p className="tabular text-2xl font-semibold tracking-tight">
            {config.data.maxmemoryBytes === 0
              ? 'No limit'
              : formatBytes(config.data.maxmemoryBytes)}
          </p>
          {config.data.editable ? (
            <>
              <LimitForm
                key={config.data.maxmemoryBytes}
                connectionId={connectionId}
                db={db}
                currentBytes={config.data.maxmemoryBytes}
                usedBytes={usedBytes}
                policy={policy}
              />
              <p className="text-xs text-muted-foreground">
                Changes apply at once and last until Redis restarts. To keep
                them, set maxmemory in redis.conf too.
              </p>
            </>
          ) : (
            <p className="flex items-start gap-2 text-sm text-muted-foreground">
              <LockIcon aria-hidden className="mt-0.5 size-4 shrink-0" />
              <span>{config.data.reason}</span>
            </p>
          )}
        </div>
      )}
    </RACard>
  )
}
