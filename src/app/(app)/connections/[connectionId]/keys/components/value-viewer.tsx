'use client'

import { CopyIcon, PencilIcon, PlusIcon, Trash2Icon } from 'lucide-react'
import { type ReactNode, useId, useState } from 'react'
import { z } from 'zod'
import {
  RAActionButton,
  RAConfirmDialog,
  RAEmptyState,
  RATable,
  type RATableAction,
  type RATableColumn,
  type RATableRowAction,
  useAppForm,
} from '@/components/common'
import { Button } from '@/components/ui/button'
import { useCopy } from '@/hooks/use-copy'
import { tryFormatJson } from '@/lib/format'
import type { KeyDetail, KeyEditOp } from '../types/api.types'
import { isJson, parsePairs } from './value-input'
import {
  ValueItemDialog,
  type ValueItemDialogConfig,
} from './value-item-dialog'

const mono = 'font-mono text-xs break-all'

type EditFn = (op: KeyEditOp, doneTitle: string) => Promise<unknown>

/** Inline editor for a whole string or JSON document. */
const TextEditor = ({
  initial,
  json,
  pending,
  onCancel,
  onSave,
}: {
  initial: string
  json: boolean
  pending: boolean
  onCancel: () => void
  onSave: (text: string) => Promise<unknown>
}) => {
  const formId = useId()
  const form = useAppForm({
    defaultValues: { text: initial },
    validators: {
      onChange: z.object({
        text: json
          ? z.string().refine(isJson, 'Enter valid JSON.')
          : z.string(),
      }),
    },
    onSubmit: ({ value }) => onSave(value.text).catch(() => undefined),
  })

  return (
    <form
      id={formId}
      noValidate
      onSubmit={(event) => {
        event.preventDefault()
        form.handleSubmit()
      }}
      className="space-y-3"
    >
      <form.AppField name="text">
        {(field) => (
          <field.TextareaField
            label={json ? 'JSON document' : 'Value'}
            hint="The expiry stays as it is."
            rows={14}
            mono
          />
        )}
      </form.AppField>
      <div className="flex justify-end gap-2">
        <Button type="button" variant="outline" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit" disabled={pending}>
          {pending ? 'Saving…' : json ? 'Save document' : 'Save value'}
        </Button>
      </div>
    </form>
  )
}

const TextValue = ({
  text,
  label,
  json,
  editBlockedReason,
  pending,
  onSave,
}: {
  text: string
  label: string
  json: boolean
  /** Why the value can't be edited here, if it can't. */
  editBlockedReason: string | null
  pending: boolean
  onSave: (text: string) => Promise<unknown>
}) => {
  const copy = useCopy()
  const [editing, setEditing] = useState(false)
  const formatted = tryFormatJson(text)

  if (editing) {
    return (
      <TextEditor
        // Strings are edited byte for byte; only JSON documents get reformatted.
        initial={json ? (formatted ?? text) : text}
        json={json}
        pending={pending}
        onCancel={() => setEditing(false)}
        onSave={(next) => onSave(next).then(() => setEditing(false))}
      />
    )
  }

  return (
    <div className="space-y-2">
      <div className="overflow-hidden rounded-xl border border-border">
        <div className="flex items-center justify-between border-b border-rule bg-muted/40 px-3 py-1.5">
          <span className="text-xs text-muted-foreground">
            {formatted ? 'JSON, formatted' : label}
          </span>
          <div className="flex gap-1">
            <RAActionButton
              label="Copy value"
              icon={CopyIcon}
              iconOnly
              size="xs"
              onClick={() => copy(text, 'Value')}
            />
            <RAActionButton
              label={json ? 'Edit document' : 'Edit value'}
              icon={PencilIcon}
              iconOnly
              size="xs"
              disabled={editBlockedReason !== null}
              onClick={() => setEditing(true)}
            />
          </div>
        </div>
        <pre className="max-h-[28rem] overflow-auto p-3 font-mono text-xs leading-relaxed whitespace-pre-wrap break-all">
          {formatted ??
            (text === '' ? (
              <span className="text-muted-foreground">Empty string</span>
            ) : (
              text
            ))}
        </pre>
      </div>
      {editBlockedReason ? (
        <p className="text-sm text-muted-foreground">{editBlockedReason}</p>
      ) : null}
    </div>
  )
}

type Row = Record<string, string | number>

const CollectionTable = ({
  caption,
  rows,
  columns,
  copyField,
  rowActions = [],
  tableActions = [],
}: {
  caption: string
  rows: Row[]
  columns: RATableColumn<Row>[]
  copyField: string
  rowActions?: RATableRowAction<Row>[]
  tableActions?: RATableAction[]
}) => {
  const copy = useCopy()

  return (
    <div className="overflow-hidden rounded-xl border border-border">
      <RATable
        tableData={{
          caption,
          rows,
          getRowId: (row) => String(row.id),
          columns,
          density: 'compact',
          maxHeight: '28rem',
          singleRowActions: [
            {
              id: 'copy',
              label: 'Copy value',
              icon: CopyIcon,
              onClick: (row) => copy(String(row[copyField]), 'Value'),
            },
            ...rowActions,
          ],
          tableActions,
          emptyMessage: 'This collection is empty.',
        }}
        filter={{ search: { placeholder: 'Search loaded items' } }}
      />
    </div>
  )
}

const textColumn = (
  id: string,
  title: string,
  sortable = true,
): RATableColumn<Row> => ({
  id,
  title,
  accessor: (row) => row[id],
  cell: (row) => <span className={mono}>{String(row[id])}</span>,
  sortable,
})

const monoText = (text: string) => (
  <span className="break-all font-mono text-xs">{text}</span>
)

type ConfirmState = {
  title: string
  description: ReactNode
  confirmLabel: string
  op: KeyEditOp
  doneTitle: string
}

const STRING_TOO_LARGE =
  "Only the first 256 KB of this value is loaded, so it can't be edited here."

/** Shows a key's value and lets each type be edited the way Redis allows. */
export const ValueViewer = ({
  detail,
  pending,
  onEdit,
}: {
  detail: KeyDetail
  pending: boolean
  onEdit: EditFn
}) => {
  const [dialog, setDialog] = useState<ValueItemDialogConfig | null>(null)
  const [confirm, setConfirm] = useState<ConfirmState | null>(null)
  const value = detail.value

  /** Opens a dialog that closes itself once the change is saved. */
  const openDialog = (config: ValueItemDialogConfig) =>
    setDialog({
      ...config,
      onSubmit: (values) => config.onSubmit(values).then(() => setDialog(null)),
    })

  const deleteAction = (
    label: string,
    toConfirm: (row: Row) => ConfirmState,
  ): RATableRowAction<Row> => ({
    id: 'delete',
    label,
    icon: Trash2Icon,
    variant: 'destructive',
    onClick: (row) => setConfirm(toConfirm(row)),
  })

  const addAction = (
    label: string,
    config: ValueItemDialogConfig,
  ): RATableAction => ({
    id: 'add',
    label,
    icon: PlusIcon,
    onClick: () => openDialog(config),
  })

  let body: ReactNode
  switch (value.kind) {
    case 'string':
    case 'json': {
      const json = value.kind === 'json'
      body = (
        <TextValue
          text={value.value}
          label={json ? 'RedisJSON' : 'String'}
          json={json}
          editBlockedReason={
            !json && detail.truncated ? STRING_TOO_LARGE : null
          }
          pending={pending}
          onSave={(text) =>
            onEdit(
              json
                ? { type: 'json.set', value: text }
                : { type: 'string.set', value: text },
              json ? 'Document saved' : 'Value saved',
            )
          }
        />
      )
      break
    }
    case 'hash':
      body = (
        <CollectionTable
          caption="Hash fields"
          rows={value.entries.map(([field, fieldValue]) => ({
            id: field,
            field,
            value: fieldValue,
          }))}
          columns={[textColumn('field', 'Field'), textColumn('value', 'Value')]}
          copyField="value"
          rowActions={[
            {
              id: 'edit',
              label: 'Edit value',
              icon: PencilIcon,
              onClick: (row) =>
                openDialog({
                  title: 'Edit field',
                  description: monoText(String(row.field)),
                  valueLabel: 'Value',
                  initialValue: String(row.value),
                  submitLabel: 'Save field',
                  onSubmit: ({ value: next }) =>
                    onEdit(
                      {
                        type: 'hash.set',
                        field: String(row.field),
                        value: next,
                      },
                      'Field saved',
                    ),
                }),
            },
            deleteAction('Delete field', (row) => ({
              title: 'Delete this field?',
              description: monoText(String(row.field)),
              confirmLabel: 'Delete field',
              op: { type: 'hash.delete', field: String(row.field) },
              doneTitle: 'Field deleted',
            })),
          ]}
          tableActions={[
            addAction('Add field', {
              title: 'Add field',
              nameLabel: 'Field',
              nameHint: 'If the field exists, its value is replaced.',
              valueLabel: 'Value',
              submitLabel: 'Add field',
              onSubmit: ({ name, value: next }) =>
                onEdit(
                  { type: 'hash.set', field: name, value: next },
                  'Field added',
                ),
            }),
          ]}
        />
      )
      break
    case 'list':
      body = (
        <CollectionTable
          caption="List items"
          rows={value.items.map((item, index) => ({
            id: index,
            index,
            value: item,
          }))}
          columns={[
            {
              id: 'index',
              title: 'Index',
              accessor: (row) => row.index,
              cell: (row) => (
                <span className="tabular text-muted-foreground">
                  {row.index}
                </span>
              ),
              sortable: true,
              searchable: false,
              width: '5rem',
            },
            textColumn('value', 'Value'),
          ]}
          copyField="value"
          rowActions={[
            {
              id: 'edit',
              label: 'Edit item',
              icon: PencilIcon,
              onClick: (row) =>
                openDialog({
                  title: `Edit item ${row.index}`,
                  valueLabel: 'Value',
                  initialValue: String(row.value),
                  submitLabel: 'Save item',
                  onSubmit: ({ value: next }) =>
                    onEdit(
                      {
                        type: 'list.set',
                        index: Number(row.index),
                        value: next,
                        expected: String(row.value),
                      },
                      'Item saved',
                    ),
                }),
            },
            deleteAction('Remove item', (row) => ({
              title: `Remove item ${row.index}?`,
              description: monoText(String(row.value)),
              confirmLabel: 'Remove item',
              op: {
                type: 'list.remove',
                index: Number(row.index),
                expected: String(row.value),
              },
              doneTitle: 'Item removed',
            })),
          ]}
          tableActions={[
            addAction('Add item', {
              title: 'Add item',
              valueLabel: 'Value',
              askEnd: true,
              submitLabel: 'Add item',
              onSubmit: ({ value: next, end }) =>
                onEdit({ type: 'list.push', value: next, end }, 'Item added'),
            }),
          ]}
        />
      )
      break
    case 'set':
      body = (
        <CollectionTable
          caption="Set members"
          rows={value.members.map((member) => ({ id: member, member }))}
          columns={[textColumn('member', 'Member')]}
          copyField="member"
          rowActions={[
            deleteAction('Remove member', (row) => ({
              title: 'Remove this member?',
              description: monoText(String(row.member)),
              confirmLabel: 'Remove member',
              op: { type: 'set.remove', member: String(row.member) },
              doneTitle: 'Member removed',
            })),
          ]}
          tableActions={[
            addAction('Add member', {
              title: 'Add member',
              nameLabel: 'Member',
              nameHint: 'Sets keep one copy of each member.',
              submitLabel: 'Add member',
              onSubmit: ({ name }) =>
                onEdit({ type: 'set.add', member: name }, 'Member added'),
            }),
          ]}
        />
      )
      break
    case 'zset':
      body = (
        <CollectionTable
          caption="Sorted set members"
          rows={value.members.map(([member, score]) => ({
            id: member,
            member,
            score: Number(score),
          }))}
          columns={[
            textColumn('member', 'Member'),
            {
              id: 'score',
              title: 'Score',
              accessor: (row) => row.score,
              cell: (row) => <span className="tabular">{row.score}</span>,
              sortable: true,
              searchable: false,
              align: 'right',
            },
          ]}
          copyField="member"
          rowActions={[
            {
              id: 'edit',
              label: 'Change score',
              icon: PencilIcon,
              onClick: (row) =>
                openDialog({
                  title: 'Change score',
                  description: monoText(String(row.member)),
                  scoreLabel: 'Score',
                  initialScore: Number(row.score),
                  submitLabel: 'Save score',
                  onSubmit: ({ score }) =>
                    onEdit(
                      { type: 'zset.add', member: String(row.member), score },
                      'Score saved',
                    ),
                }),
            },
            deleteAction('Remove member', (row) => ({
              title: 'Remove this member?',
              description: monoText(String(row.member)),
              confirmLabel: 'Remove member',
              op: { type: 'zset.remove', member: String(row.member) },
              doneTitle: 'Member removed',
            })),
          ]}
          tableActions={[
            addAction('Add member', {
              title: 'Add member',
              nameLabel: 'Member',
              nameHint: 'If the member exists, only its score changes.',
              scoreLabel: 'Score',
              submitLabel: 'Add member',
              onSubmit: ({ name, score }) =>
                onEdit(
                  { type: 'zset.add', member: name, score },
                  'Member added',
                ),
            }),
          ]}
        />
      )
      break
    case 'stream':
      body = (
        <CollectionTable
          caption="Stream entries, newest first"
          rows={value.entries.map((entry) => ({
            id: entry.id,
            entryId: entry.id,
            fields: entry.fields
              .map(([field, fieldValue]) => `${field}=${fieldValue}`)
              .join('  '),
          }))}
          columns={[
            textColumn('entryId', 'Entry ID'),
            textColumn('fields', 'Fields', false),
          ]}
          copyField="fields"
          rowActions={[
            deleteAction('Delete entry', (row) => ({
              title: 'Delete this entry?',
              description: monoText(String(row.entryId)),
              confirmLabel: 'Delete entry',
              op: { type: 'stream.delete', id: String(row.entryId) },
              doneTitle: 'Entry deleted',
            })),
          ]}
          tableActions={[
            addAction('Add entry', {
              title: 'Add entry',
              description: 'Redis gives the entry an ID based on the time.',
              valueLabel: 'Fields',
              valueHint: 'One field=value pair per line.',
              valueMode: 'pairs',
              submitLabel: 'Add entry',
              onSubmit: ({ value: next }) =>
                onEdit(
                  { type: 'stream.add', fields: parsePairs(next) ?? [] },
                  'Entry added',
                ),
            }),
          ]}
        />
      )
      break
    default:
      body = (
        <RAEmptyState
          title={`This app can't display ${value.type} values yet`}
          description="The key's type, TTL and size above are still accurate."
        />
      )
  }

  return (
    <>
      {body}

      {dialog ? (
        <ValueItemDialog
          {...dialog}
          pending={pending}
          onClose={() => setDialog(null)}
        />
      ) : null}

      <RAConfirmDialog
        open={confirm !== null}
        onOpenChange={(open) => !open && setConfirm(null)}
        title={confirm?.title ?? ''}
        description={confirm?.description}
        confirmLabel={confirm?.confirmLabel ?? 'Delete'}
        pendingLabel="Removing…"
        destructive
        pending={pending}
        onConfirm={() => {
          if (!confirm) return
          onEdit(confirm.op, confirm.doneTitle)
            .then(() => setConfirm(null))
            .catch(() => undefined)
        }}
      />
    </>
  )
}
