import { LogoMark } from '@/components/brand/logo'

export default function RootLoading() {
  return (
    <div aria-busy="true" className="grid min-h-dvh place-items-center">
      <LogoMark className="size-8 animate-pulse" />
      <output className="sr-only">Loading</output>
    </div>
  )
}
