import type { Metadata } from 'next'
import { ConnectionGate } from '../components/connection-shell'
import { MemoryView } from './components/memory-view'

export const metadata: Metadata = { title: 'Memory' }

export default function MemoryPage() {
  return (
    <ConnectionGate>
      <MemoryView />
    </ConnectionGate>
  )
}
