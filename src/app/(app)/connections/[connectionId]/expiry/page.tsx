import type { Metadata } from 'next'
import { ConnectionGate } from '../components/connection-shell'
import { ExpiryView } from './components/expiry-view'

export const metadata: Metadata = { title: 'Expiry' }

export default function ExpiryPage() {
  return (
    <ConnectionGate>
      <ExpiryView />
    </ConnectionGate>
  )
}
