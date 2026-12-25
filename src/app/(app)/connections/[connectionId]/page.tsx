import type { Metadata } from 'next'
import { ConnectionGate } from './components/connection-shell'
import { OverviewView } from './components/overview-view'

export const metadata: Metadata = { title: 'Overview' }

export default function ConnectionOverviewPage() {
  return (
    <ConnectionGate>
      <OverviewView />
    </ConnectionGate>
  )
}
