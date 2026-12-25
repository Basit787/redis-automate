'use client'

import {
  CopyIcon,
  FileTextIcon,
  InfoIcon,
  PencilLineIcon,
  RotateCwIcon,
  TimerIcon,
  TimerOffIcon,
  Trash2Icon,
} from 'lucide-react'
import { type ReactNode, useState } from 'react'
import {
  RAActionButton,
  RABadge,
  RACard,
  RAEmptyState,
  RAErrorState,
} from '@/components/common'
import { TtlCountdown } from '@/components/redis/ttl'
import { Skeleton } from '@/components/ui/skeleton'
import { useCopy } from '@/hooks/use-copy'
import { formatBytes, formatNumber, plural } from '@/lib/format'
import { useEditKey, useKeyDetail } from '../api/hook'
import type { KeyDetail as KeyDetailData, KeyEditOp } from '../types/api.types'
import { findKeyType } from './key-types'
import { RenameKeyDialog } from './rename-key-dialog'
import { ValueViewer } from './value-viewer'

type KeyDetailProps = {
  connectionId: string
  db: number
  keyName: string | null
  onSetTtl: (key: string) => void
  onRemoveTtl: (key: string) => void
  onDelete: (key: string) => void
  /** After a rename, so the list can select the new name. */
  onRenamed: (newKey: string) => void
  /** When an edit removed the last item, which deletes the key. */
  onKeyGone: () => void
}

const sizeLabel = (detail: KeyDetailData) => {
  if (detail.type === 'string') return formatBytes(detail.length)
  if (detail.type === 'ReJSON-RL')
    return `${formatNumber(detail.length)} characters`
  if (detail.type === 'hash') return plural(detail.length, 'field')
  if (detail.type === 'stream') return plural(detail.length, 'entry', 'entries')
  return plural(detail.length, 'item')
}

const KeyTitle = ({ name }: { name: string }) => (
  <span className="block break-all font-mono text-sm font-medium">{name}</span>
)

const Fact = ({ label, children }: { label: string; children: ReactNode }) => (
  <div className="grid grid-cols-[8rem_minmax(0,1fr)] items-center gap-4 border-b border-rule py-3 last:border-0">
    <dt className="text-sm text-muted-foreground">{label}</dt>
    <dd className="tabular min-w-0 text-sm font-medium">{children}</dd>
  </div>
)

export const KeyDetail = ({
  connectionId,
  db,
  keyName,
  onSetTtl,
  onRemoveTtl,
  onDelete,
  onRenamed,
  onKeyGone,
}: KeyDetailProps) => {
  const detail = useKeyDetail(connectionId, db, keyName)
  const editKey = useEditKey(connectionId, db)
  const copy = useCopy()
  const [renaming, setRenaming] = useState(false)

  if (!keyName) {
    return (
      <RAEmptyState
        title="Pick a key"
        description="Select a key from the list to see its value, size and how long it has left."
        className="rounded-2xl bg-card"
      />
    )
  }

  if (detail.isPending) {
    return (
      <RACard title={<KeyTitle name={keyName} />}>
        <div className="space-y-4">
          <Skeleton className="h-8 w-40 rounded-full" />
          <Skeleton className="h-56 w-full rounded-xl" />
        </div>
      </RACard>
    )
  }

  if (detail.isError) {
    return (
      <RACard title={<KeyTitle name={keyName} />}>
        <RAErrorState
          title="This key couldn't be loaded"
          error={detail.error}
          onRetry={() => detail.refetch()}
          retrying={detail.isFetching}
        />
      </RACard>
    )
  }

  const data = detail.data
  const hasExpiry = data.ttlMs > 0
  const onEdit = (op: KeyEditOp, doneTitle: string) =>
    editKey.mutateAsync({ key: data.key, op, doneTitle }).then((result) => {
      if (!result.exists) onKeyGone()
      return result
    })

  return (
    <>
      <RACard
        title={<KeyTitle name={data.key} />}
        description={
          <RABadge tone="neutral" className="mt-1">
            {findKeyType(data.type)?.label ?? data.type}
          </RABadge>
        }
        actions={
          <>
            <RAActionButton
              label="Copy key name"
              icon={CopyIcon}
              iconOnly
              onClick={() => copy(data.key, 'Key name')}
            />
            <RAActionButton
              label="Rename key"
              icon={PencilLineIcon}
              iconOnly
              onClick={() => setRenaming(true)}
            />
            <RAActionButton
              label={hasExpiry ? 'Change expiry' : 'Set expiry'}
              icon={TimerIcon}
              iconOnly
              onClick={() => onSetTtl(data.key)}
            />
            <RAActionButton
              label="Reload"
              icon={RotateCwIcon}
              iconOnly
              pending={detail.isFetching}
              onClick={() => detail.refetch()}
            />
            <RAActionButton
              label="Delete key"
              icon={Trash2Icon}
              iconOnly
              destructive
              onClick={() => onDelete(data.key)}
            />
          </>
        }
        tabsLabel="Key view"
        tabs={[
          {
            id: 'value',
            label: 'Value',
            icon: FileTextIcon,
            content: (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-muted/60 px-3 py-2.5">
                  <TtlCountdown ttlMs={data.ttlMs} readAt={data.readAt} />
                  {hasExpiry ? (
                    <RAActionButton
                      label="Remove expiry"
                      icon={TimerOffIcon}
                      variant="outline"
                      onClick={() => onRemoveTtl(data.key)}
                    />
                  ) : (
                    <RAActionButton
                      label="Set expiry"
                      icon={TimerIcon}
                      variant="outline"
                      onClick={() => onSetTtl(data.key)}
                    />
                  )}
                </div>
                {data.truncated && data.type !== 'string' ? (
                  <p className="rounded-xl bg-muted px-3 py-2 text-sm text-muted-foreground">
                    This key is large, so only the first part is shown. Changes
                    still apply to the whole key.
                  </p>
                ) : null}
                <ValueViewer
                  detail={data}
                  pending={editKey.isPending}
                  onEdit={onEdit}
                />
              </div>
            ),
          },
          {
            id: 'details',
            label: 'Details',
            icon: InfoIcon,
            content: (
              <dl>
                <Fact label="Name">
                  <span className="break-all font-mono text-xs">
                    {data.key}
                  </span>
                </Fact>
                <Fact label="Type">
                  {findKeyType(data.type)?.label ?? data.type}
                  <span className="ml-2 font-mono text-xs font-normal text-muted-foreground">
                    {data.type}
                  </span>
                </Fact>
                <Fact label="Size">{sizeLabel(data)}</Fact>
                <Fact label="Memory">
                  {data.memoryBytes === null ? (
                    <span className="font-normal text-muted-foreground">
                      Not available on this server
                    </span>
                  ) : (
                    formatBytes(data.memoryBytes)
                  )}
                </Fact>
                <Fact label="Encoding">
                  {data.encoding ? (
                    <span className="font-mono text-xs">{data.encoding}</span>
                  ) : (
                    <span className="font-normal text-muted-foreground">
                      Not available on this server
                    </span>
                  )}
                </Fact>
                <Fact label="Expires">
                  <div className="flex flex-wrap items-center gap-2">
                    <TtlCountdown ttlMs={data.ttlMs} readAt={data.readAt} />
                    <RAActionButton
                      label={hasExpiry ? 'Change expiry' : 'Set expiry'}
                      icon={TimerIcon}
                      variant="outline"
                      onClick={() => onSetTtl(data.key)}
                    />
                    {hasExpiry ? (
                      <RAActionButton
                        label="Remove expiry"
                        icon={TimerOffIcon}
                        variant="outline"
                        onClick={() => onRemoveTtl(data.key)}
                      />
                    ) : null}
                  </div>
                </Fact>
              </dl>
            ),
          },
        ]}
      />
      {renaming ? (
        <RenameKeyDialog
          keyName={data.key}
          pending={editKey.isPending}
          onClose={() => setRenaming(false)}
          onSubmit={(newKey) =>
            onEdit({ type: 'rename', newKey }, 'Key renamed').then((result) => {
              setRenaming(false)
              onRenamed(result.key)
            })
          }
        />
      ) : null}
    </>
  )
}
