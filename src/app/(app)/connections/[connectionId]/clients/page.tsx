'use client'

import { useWorkspace } from '../api/hook'
import { ClientsTable } from '../components/clients-table'
import { ConnectionGate } from '../components/connection-shell'

export default function ClientsPage() {
  const { connectionId, db } = useWorkspace()
  return (
    <ConnectionGate>
      <ClientsTable connectionId={connectionId} db={db} />
    </ConnectionGate>
  )
}
