'use client'

import {
  DatabaseZapIcon,
  type LucideIcon,
  RecycleIcon,
  StethoscopeIcon,
} from 'lucide-react'
import { type ReactNode, useId, useState } from 'react'
import { RACard, RADialog, RAErrorState } from '@/components/common'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Skeleton } from '@/components/ui/skeleton'
import { cn } from '@/lib/utils'
import { useFlushDatabase, useMemoryDoctor, usePurgeMemory } from '../api/hook'

type MemoryToolsProps = {
  connectionId: string
  db: number
  allocator: string | null
}

const Tile = ({
  icon: Icon,
  title,
  description,
  danger,
  children,
}: {
  icon: LucideIcon
  title: string
  description: string
  danger?: boolean
  children: ReactNode
}) => (
  <RACard className="h-full" bodyClassName="flex h-full flex-col gap-4">
    <span
      aria-hidden
      className={cn(
        'flex size-10 items-center justify-center rounded-xl',
        danger ? 'bg-critical-soft text-critical' : 'bg-muted text-foreground',
      )}
    >
      <Icon className="size-5" />
    </span>
    <div className="flex-1">
      <h3 className="font-semibold tracking-tight">{title}</h3>
      <p className="mt-1 text-sm text-muted-foreground">{description}</p>
    </div>
    <div>{children}</div>
  </RACard>
)

/** Server-side actions that free memory or explain where it went. */
export const MemoryTools = ({
  connectionId,
  db,
  allocator,
}: MemoryToolsProps) => {
  const purge = usePurgeMemory(connectionId, db)
  const flush = useFlushDatabase(connectionId, db)
  const [doctorOpen, setDoctorOpen] = useState(false)
  const doctor = useMemoryDoctor(connectionId, db, doctorOpen)
  const [flushOpen, setFlushOpen] = useState(false)
  const [typed, setTyped] = useState('')
  const inputId = useId()

  const jemalloc = allocator === null || allocator.startsWith('jemalloc')
  const confirmed = typed.trim() === String(db)

  const closeFlush = () => {
    setFlushOpen(false)
    setTyped('')
  }

  return (
    <>
      <div className="grid gap-6 md:grid-cols-3">
        <Tile
          icon={RecycleIcon}
          title="Release freed memory"
          description={
            jemalloc
              ? 'Asks the allocator to return memory Redis has freed but still holds (MEMORY PURGE). It often frees little; it helps most after deleting many keys.'
              : `Only works with the jemalloc allocator. This server uses ${allocator}.`
          }
        >
          <Button
            variant="outline"
            onClick={() => purge.mutate()}
            disabled={!jemalloc || purge.isPending}
          >
            {purge.isPending ? 'Releasing…' : 'Release memory'}
          </Button>
        </Tile>

        <Tile
          icon={StethoscopeIcon}
          title="Memory doctor"
          description="Redis's own check for memory problems such as fragmentation or large client buffers (MEMORY DOCTOR)."
        >
          <Button variant="outline" onClick={() => setDoctorOpen(true)}>
            Run memory doctor
          </Button>
        </Tile>

        <Tile
          icon={DatabaseZapIcon}
          title={`Empty database ${db}`}
          description="Deletes every key in this database (FLUSHDB ASYNC). Other databases are not touched. This cannot be undone."
          danger
        >
          <Button variant="destructive" onClick={() => setFlushOpen(true)}>
            Empty database {db}
          </Button>
        </Tile>
      </div>

      <RADialog
        open={doctorOpen}
        onOpenChange={setDoctorOpen}
        title="Memory doctor"
        description="Redis's own report, as it wrote it."
        size="lg"
        actions={[
          {
            id: 'close',
            label: 'Close',
            variant: 'outline',
            onClick: () => setDoctorOpen(false),
          },
        ]}
      >
        {doctor.isPending ? (
          <div className="space-y-2">
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-5/6" />
            <Skeleton className="h-4 w-2/3" />
          </div>
        ) : doctor.isError ? (
          <RAErrorState
            title="The memory doctor didn't run"
            error={doctor.error}
            onRetry={() => doctor.refetch()}
            retrying={doctor.isFetching}
          />
        ) : (
          <pre className="max-h-96 overflow-auto whitespace-pre-wrap rounded-xl bg-muted p-4 font-mono text-xs leading-relaxed">
            {doctor.data?.report}
          </pre>
        )}
      </RADialog>

      <RADialog
        open={flushOpen}
        onOpenChange={(open) => (open ? setFlushOpen(true) : closeFlush())}
        title={`Empty database ${db}?`}
        description="Every key in this database is deleted. This cannot be undone."
        size="sm"
        actions={[
          {
            id: 'cancel',
            label: 'Cancel',
            variant: 'outline',
            onClick: closeFlush,
          },
          {
            id: 'flush',
            label: `Empty database ${db}`,
            variant: 'destructive',
            disabled: !confirmed,
            pending: flush.isPending,
            pendingLabel: 'Emptying…',
            onClick: () => flush.mutate(undefined, { onSuccess: closeFlush }),
          },
        ]}
      >
        <div className="space-y-2">
          <Label htmlFor={inputId}>Type {db} to confirm</Label>
          <Input
            id={inputId}
            value={typed}
            onChange={(event) => setTyped(event.target.value)}
            inputMode="numeric"
            autoComplete="off"
            className="font-mono"
          />
        </div>
      </RADialog>
    </>
  )
}
