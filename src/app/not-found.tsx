import Link from 'next/link'
import { LogoMark } from '@/components/brand/logo'
import { buttonVariants } from '@/components/ui/button'

export default function NotFound() {
  return (
    <main className="grid min-h-dvh place-items-center px-6">
      <div className="flex max-w-md flex-col items-start gap-4">
        <LogoMark className="size-8" />
        <h1 className="font-semibold text-2xl tracking-tight">
          This page doesn't exist
        </h1>
        <p className="text-muted-foreground">
          The link may be old, or the connection it pointed to was deleted.
        </p>
        <Link href="/connections" className={buttonVariants()}>
          Go to connections
        </Link>
      </div>
    </main>
  )
}
