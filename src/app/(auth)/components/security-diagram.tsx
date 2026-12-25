'use client'

import { DatabaseIcon, LaptopIcon } from 'lucide-react'
import { type ReactNode, type RefObject, useRef } from 'react'
import { LogoMark } from '@/components/brand/logo'
import { AnimatedBeam } from '@/components/ui/animated-beam'

const Node = ({
  nodeRef,
  label,
  children,
}: {
  nodeRef: RefObject<HTMLDivElement | null>
  label: string
  children: ReactNode
}) => (
  <div className="z-10 flex flex-col items-center gap-2">
    <div
      ref={nodeRef}
      className="flex size-14 items-center justify-center rounded-xl border border-white/15 bg-[#232b29]"
    >
      {children}
    </div>
    <span className="text-xs text-white/70">{label}</span>
  </div>
)

/**
 * Where a Redis URL travels: the browser only ever holds a session cookie;
 * the server decrypts the URL and talks to Redis.
 */
export const SecurityDiagram = () => {
  const containerRef = useRef<HTMLDivElement>(null)
  const browserRef = useRef<HTMLDivElement>(null)
  const serverRef = useRef<HTMLDivElement>(null)
  const redisRef = useRef<HTMLDivElement>(null)

  return (
    <figure className="space-y-5">
      <div
        ref={containerRef}
        className="relative flex items-start justify-between"
      >
        <Node nodeRef={browserRef} label="Your browser">
          <LaptopIcon aria-hidden className="size-6 text-white/80" />
        </Node>
        <Node nodeRef={serverRef} label="This app's server">
          <LogoMark className="size-6 text-brand-ink" />
        </Node>
        <Node nodeRef={redisRef} label="Your Redis">
          <DatabaseIcon aria-hidden className="size-6 text-white/80" />
        </Node>
        <AnimatedBeam
          containerRef={containerRef}
          fromRef={browserRef}
          toRef={serverRef}
          endYOffset={-12}
          startYOffset={-12}
          pathColor="white"
          pathOpacity={0.15}
          gradientStartColor="#fb7299"
          gradientStopColor="#fde7ef"
          duration={4}
        />
        <AnimatedBeam
          containerRef={containerRef}
          fromRef={serverRef}
          toRef={redisRef}
          endYOffset={-12}
          startYOffset={-12}
          pathColor="white"
          pathOpacity={0.15}
          gradientStartColor="#fb7299"
          gradientStopColor="#fde7ef"
          duration={4}
          delay={2}
        />
      </div>
      <figcaption className="max-w-sm text-sm leading-relaxed text-white/70">
        Saved Redis URLs are encrypted with AES-256-GCM and decrypted only on
        the server, when it connects. Your browser never receives them.
      </figcaption>
    </figure>
  )
}
