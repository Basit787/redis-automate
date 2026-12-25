import type { Metadata } from 'next'
import { ConnectionGate } from '../components/connection-shell'
import { KeysView } from './components/keys-view'

export const metadata: Metadata = { title: 'Keys' }

export default function KeysPage() {
  return (
    <ConnectionGate>
      <KeysView />
    </ConnectionGate>
  )
}
