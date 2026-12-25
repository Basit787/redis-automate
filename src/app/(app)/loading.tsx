import { Skeleton } from '@/components/ui/skeleton'

export default function AppLoading() {
  return (
    <div aria-busy="true" className="space-y-6">
      <output className="sr-only">Loading</output>
      <Skeleton className="h-8 w-56" />
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {['a', 'b', 'c'].map((id) => (
          <Skeleton key={id} className="h-32 rounded-xl" />
        ))}
      </div>
    </div>
  )
}
