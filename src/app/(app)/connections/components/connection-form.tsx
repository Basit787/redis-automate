'use client'

import { useStore } from '@tanstack/react-form'
import { CheckCircle2Icon, PlugZapIcon } from 'lucide-react'
import { z } from 'zod'
import { RACard, useAppForm } from '@/components/common'
import { BorderBeam } from '@/components/ui/border-beam'
import { Button } from '@/components/ui/button'
import { formatNumber } from '@/lib/format'
import { useCreateConnection, useTestConnection } from '../api/hook'

const REDIS_URL = /^rediss?:\/\/[^\s]+$/

const connectionSchema = z.object({
  url: z
    .string()
    .trim()
    .min(1, 'Paste the Redis URL.')
    .regex(
      REDIS_URL,
      'Start with redis:// or rediss:// (TLS), e.g. redis://localhost:6379',
    ),
  name: z
    .string()
    .trim()
    .min(1, 'Give this connection a name.')
    .max(80, 'Keep it under 80 characters.'),
})

export const ConnectionForm = () => {
  const test = useTestConnection()
  const create = useCreateConnection()

  const form = useAppForm({
    defaultValues: { url: '', name: '' },
    validators: { onChange: connectionSchema },
    onSubmit: ({ value }) =>
      create
        .mutateAsync({ url: value.url.trim(), name: value.name.trim() })
        .catch(() => undefined),
  })

  const url = useStore(form.store, (state) => state.values.url.trim())
  const busy = test.isPending || create.isPending

  return (
    <RACard
      title="Add a Redis server"
      // The beam runs only while we're talking to Redis.
      decoration={
        busy ? (
          <BorderBeam
            size={120}
            duration={2.5}
            borderWidth={2}
            colorFrom="var(--signal)"
            colorTo="var(--signal-soft)"
          />
        ) : null
      }
      bodyClassName="p-5 sm:p-6"
    >
      <form
        noValidate
        onSubmit={(event) => {
          event.preventDefault()
          form.handleSubmit()
        }}
        className="space-y-5"
      >
        <form.AppField name="url" listeners={{ onChange: () => test.reset() }}>
          {(field) => (
            <field.PasswordField
              label="Redis URL"
              mono
              revealNoun="URL"
              placeholder="redis://default:password@redis.example.com:6379/0"
              hint="Use rediss:// for TLS. The URL is tested, then encrypted before it is saved; only the server can read it back."
            />
          )}
        </form.AppField>

        <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
          <form.AppField name="name">
            {(field) => (
              <field.TextField
                label="Name"
                placeholder="Production cache"
                maxLength={80}
                className="sm:w-72"
              />
            )}
          </form.AppField>
          <div className="flex gap-2 sm:mt-6 sm:ml-auto">
            <Button
              type="button"
              variant="outline"
              size="lg"
              className="h-10"
              disabled={!REDIS_URL.test(url) || busy}
              onClick={() => test.mutate({ url })}
            >
              <PlugZapIcon />
              {test.isPending ? 'Testing…' : 'Test connection'}
            </Button>
            <form.AppForm>
              <form.SubmitButton
                label="Save connection"
                pendingLabel="Saving…"
                pending={test.isPending}
                className="h-10"
              />
            </form.AppForm>
          </div>
        </div>

        {test.data ? (
          <output className="flex items-start gap-2 rounded-lg bg-signal-soft/60 px-3 py-2.5 text-sm">
            <CheckCircle2Icon
              aria-hidden
              className="mt-0.5 size-4 shrink-0 text-signal"
            />
            <span>
              Connected to Redis {test.data.version} ({test.data.mode},{' '}
              {test.data.role}) in {test.data.latencyMs} ms. This database holds{' '}
              {formatNumber(test.data.dbSize)} keys.
            </span>
          </output>
        ) : null}
      </form>
    </RACard>
  )
}
