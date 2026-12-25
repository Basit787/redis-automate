'use client'

import { useStore } from '@tanstack/react-form'
import { LockIcon, TriangleAlertIcon } from 'lucide-react'
import { z } from 'zod'
import { RACard, RAErrorState, useAppForm } from '@/components/common'
import { Skeleton } from '@/components/ui/skeleton'
import { formatPercent } from '@/lib/format'
import type { KeyspaceDb } from '../../types/api.types'
import { useRedisConfig, useUpdateRedisConfig } from '../api/hook'
import type { EvictionPolicy } from '../types/api.types'

export const POLICIES: {
  value: EvictionPolicy
  label: string
  description: string
}[] = [
  {
    value: 'noeviction',
    label: 'noeviction',
    description:
      'Never evicts. When memory is full, writes fail with an error and reads keep working.',
  },
  {
    value: 'allkeys-lru',
    label: 'allkeys-lru',
    description: 'Evicts the least recently used keys, from all keys.',
  },
  {
    value: 'allkeys-lfu',
    label: 'allkeys-lfu',
    description: 'Evicts the least frequently used keys, from all keys.',
  },
  {
    value: 'allkeys-random',
    label: 'allkeys-random',
    description: 'Evicts random keys, from all keys.',
  },
  {
    value: 'volatile-lru',
    label: 'volatile-lru',
    description:
      'Evicts the least recently used keys, only among keys with a TTL.',
  },
  {
    value: 'volatile-lfu',
    label: 'volatile-lfu',
    description:
      'Evicts the least frequently used keys, only among keys with a TTL.',
  },
  {
    value: 'volatile-random',
    label: 'volatile-random',
    description: 'Evicts random keys, only among keys with a TTL.',
  },
  {
    value: 'volatile-ttl',
    label: 'volatile-ttl',
    description:
      'Evicts the keys closest to expiring first, only among keys with a TTL.',
  },
]

const POLICY_VALUES = POLICIES.map((policy) => policy.value) as [
  EvictionPolicy,
  ...EvictionPolicy[],
]

const describePolicy = (policy: string) =>
  POLICIES.find((entry) => entry.value === policy)?.description ??
  'A policy this app does not recognize.'

const policySchema = z.object({
  policy: z.enum(POLICY_VALUES, { error: 'Pick a policy.' }),
})

const PolicyForm = ({
  connectionId,
  db,
  current,
}: {
  connectionId: string
  db: number
  current: EvictionPolicy
}) => {
  const update = useUpdateRedisConfig(connectionId, db)
  const form = useAppForm({
    defaultValues: { policy: current },
    validators: { onChange: policySchema },
    onSubmit: ({ value }) =>
      update
        .mutateAsync({ maxmemoryPolicy: value.policy })
        .catch(() => undefined),
  })
  const selected = useStore(form.store, (state) => state.values.policy)

  return (
    <form
      noValidate
      onSubmit={(event) => {
        event.preventDefault()
        form.handleSubmit()
      }}
      className="space-y-3"
    >
      <form.AppField name="policy">
        {(field) => (
          <field.SelectField
            label="Change to"
            options={POLICIES.map(({ value, label }) => ({ value, label }))}
            hint={describePolicy(selected)}
          />
        )}
      </form.AppField>
      <form.AppForm>
        <form.SubmitButton
          label="Change policy"
          pendingLabel="Changing…"
          pending={update.isPending}
          size="default"
        />
      </form.AppForm>
    </form>
  )
}

type EvictionPolicyCardProps = {
  connectionId: string
  db: number
  /** Used to warn when a volatile policy has few keys with a TTL to evict. */
  keyspace?: KeyspaceDb[]
}

/** What Redis does when it reaches its memory limit, and a control to change it. */
export const EvictionPolicyCard = ({
  connectionId,
  db,
  keyspace,
}: EvictionPolicyCardProps) => {
  const config = useRedisConfig(connectionId, db)

  const totals = (keyspace ?? []).reduce(
    (sum, entry) => ({
      keys: sum.keys + entry.keys,
      expires: sum.expires + entry.expires,
    }),
    { keys: 0, expires: 0 },
  )
  const ttlShare = totals.keys > 0 ? totals.expires / totals.keys : null

  return (
    <RACard
      title="Eviction policy"
      description="What Redis removes when it reaches its memory limit."
    >
      {config.isPending ? (
        <div className="space-y-3">
          <Skeleton className="h-6 w-40" />
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-9 w-full" />
        </div>
      ) : config.isError ? (
        <RAErrorState
          title="Couldn't read the eviction policy"
          error={config.error}
          onRetry={() => config.refetch()}
          retrying={config.isFetching}
        />
      ) : (
        <div className="space-y-4">
          <div>
            <p className="font-mono text-lg font-medium">
              {config.data.maxmemoryPolicy}
            </p>
            <p className="mt-1 text-sm text-muted-foreground">
              {describePolicy(config.data.maxmemoryPolicy)}
            </p>
          </div>

          {config.data.maxmemoryBytes === 0 ? (
            <p className="text-sm text-muted-foreground">
              No memory limit is set, so Redis never needs to evict. The policy
              takes effect once you set a limit on the Memory page.
            </p>
          ) : null}

          {config.data.maxmemoryPolicy.startsWith('volatile-') &&
          ttlShare !== null &&
          ttlShare < 0.5 ? (
            <p className="flex items-start gap-2 rounded-lg bg-warn-soft px-3 py-2.5 text-sm">
              <TriangleAlertIcon
                aria-hidden
                className="mt-0.5 size-4 shrink-0 text-warn"
              />
              <span>
                Only {formatPercent(ttlShare)} of keys have a TTL. A volatile
                policy can evict only those; once they're gone, writes fail as
                if the policy were noeviction.
              </span>
            </p>
          ) : null}

          {config.data.editable ? (
            <PolicyForm
              key={config.data.maxmemoryPolicy}
              connectionId={connectionId}
              db={db}
              current={config.data.maxmemoryPolicy as EvictionPolicy}
            />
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
