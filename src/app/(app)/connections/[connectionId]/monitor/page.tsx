import type { Metadata } from 'next'
import { ConnectionGate } from '../components/connection-shell'
import { MonitorView } from './components/monitor-view'

export const metadata: Metadata = { title: 'Monitor' }

export default function MonitorPage() {
  return (
    <ConnectionGate>
      <MonitorView />
    </ConnectionGate>
  )
}
