"use client"

import { cn } from "cn"
import {
  Bar,
  BarChart as RechartsBarChart,
  CartesianGrid,
  Line,
  LineChart as RechartsLineChart,
  XAxis,
  YAxis,
} from "recharts"
import {
  type ChartConfig,
  ChartContainer,
  ChartLegend,
  ChartLegendContent,
  ChartTooltip,
  ChartTooltipContent,
} from "@repo/ui/components/chart"

export type { ChartConfig }

type ChartProps = {
  data: Record<string, string | number>[]
  /** One series per key. Keys must be valid CSS identifiers. */
  config: ChartConfig
  xKey: string
  className?: string
}

export function BarChart({
  data,
  config,
  xKey,
  stacked = false,
  className,
}: ChartProps & { stacked?: boolean }) {
  const keys = Object.keys(config)
  return (
    <ChartContainer config={config} className={cn("h-72 w-full aspect-auto", className)}>
      <RechartsBarChart data={data} accessibilityLayer>
        <CartesianGrid vertical={false} />
        <XAxis dataKey={xKey} tickLine={false} axisLine={false} tickMargin={8} minTickGap={16} />
        <YAxis tickLine={false} axisLine={false} width={32} allowDecimals={false} />
        <ChartTooltip content={<ChartTooltipContent />} />
        {keys.length > 1 ? <ChartLegend content={<ChartLegendContent />} /> : null}
        {keys.map((key, index) => (
          <Bar
            key={key}
            dataKey={key}
            fill={`var(--color-${key})`}
            stackId={stacked ? "stack" : undefined}
            radius={stacked ? (index === keys.length - 1 ? [4, 4, 0, 0] : 0) : 4}
          />
        ))}
      </RechartsBarChart>
    </ChartContainer>
  )
}

export function LineChart({ data, config, xKey, className }: ChartProps) {
  const keys = Object.keys(config)
  return (
    <ChartContainer config={config} className={cn("h-72 w-full aspect-auto", className)}>
      <RechartsLineChart data={data} accessibilityLayer>
        <CartesianGrid vertical={false} />
        <XAxis dataKey={xKey} tickLine={false} axisLine={false} tickMargin={8} />
        <YAxis tickLine={false} axisLine={false} width={32} />
        <ChartTooltip content={<ChartTooltipContent indicator="line" />} />
        {keys.length > 1 ? <ChartLegend content={<ChartLegendContent />} /> : null}
        {keys.map((key) => (
          <Line
            key={key}
            dataKey={key}
            type="monotone"
            stroke={`var(--color-${key})`}
            strokeWidth={2}
            dot={false}
          />
        ))}
      </RechartsLineChart>
    </ChartContainer>
  )
}
