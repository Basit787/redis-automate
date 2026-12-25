'use client'

import { QueryClientProvider } from '@tanstack/react-query'
import { MotionConfig } from 'motion/react'
import type { ReactNode } from 'react'
import { Toaster } from '@/components/ui/sonner'
import { TooltipProvider } from '@/components/ui/tooltip'
import { queryClient } from '@/lib/query-client'

export const IndexProvider = ({ children }: { children: ReactNode }) => (
  <QueryClientProvider client={queryClient}>
    <MotionConfig reducedMotion="user">
      <TooltipProvider delay={300}>{children}</TooltipProvider>
    </MotionConfig>
    <Toaster position="bottom-right" closeButton />
  </QueryClientProvider>
)
