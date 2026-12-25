'use client'

import { useWorkspace } from '../api/hook'
import { ConnectionGate } from '../components/connection-shell'
import { SlowlogTable } from '../components/slowlog-table'

export default function SlowlogPage() {
  const { connectionId, db } = useWorkspace()
  return (
    <ConnectionGate>
      <SlowlogTable connectionId={connectionId} db={db} />
    </ConnectionGate>
  )
}
