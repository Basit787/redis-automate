import type { Metadata } from 'next'
import { ConnectionGate } from '../components/connection-shell'
import { MetricsView } from './components/metrics-view'

export const metadata: Metadata = { title: 'Live metrics' }

export default function MetricsPage() {
  return (
    <ConnectionGate>
      <MetricsView />
    </ConnectionGate>
  )
}
