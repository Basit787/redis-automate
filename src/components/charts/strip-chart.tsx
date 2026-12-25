'use client'

import { AreaChart, type AreaChartProps, type ChartPoint } from './area-chart'

export type StripPoint = ChartPoint

/** Compact sparkline version of AreaChart for metric rows and table cells. */
export const StripChart = ({
  height = 72,
  ...props
}: Omit<AreaChartProps, 'compact'>) => (
  <AreaChart compact height={height} {...props} />
)
