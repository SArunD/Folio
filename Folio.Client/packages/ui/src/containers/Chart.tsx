import type { ReactNode } from 'react'
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ComposedChart,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar,
  RadarChart,
  RadialBar,
  RadialBarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  type TooltipContentProps,
} from 'recharts'
import { cn } from '../lib/cn'

export type ChartKind =
  | 'line'
  | 'area'
  | 'bar'
  | 'composed'
  | 'pie'
  | 'donut'
  | 'radial'
  | 'radar'

export type ChartDatum = Record<string, string | number | null | undefined>

export interface ChartSeries {
  /** Key in each datum that holds this series' value. */
  key: string
  /** Human-readable name used by tooltips and the legend. */
  label?: string
  /** Any CSS color. Defaults to the next `--ui-chart-*` token. */
  color?: string
  /** Stack this series with others that share the same id. */
  stackId?: string
  /** Mark for a `composed` chart. Defaults to `bar`. */
  chartType?: 'bar' | 'line' | 'area'
}

export interface ChartProps {
  /** Chart geometry. `pie` and `donut` use the first entry in `series`. */
  kind?: ChartKind
  data: readonly ChartDatum[]
  /** Key used for category labels on the X axis (or slice names for pie charts). */
  xKey: string
  series: readonly ChartSeries[]
  /** Plot height in pixels. */
  height?: number
  className?: string
  /** Accessible name for the chart region. */
  ariaLabel?: string
  /** Message shown when there is no data to plot. */
  emptyMessage?: string
  showLegend?: boolean
  showGrid?: boolean
  /** Format values in tooltips and the Y axis. */
  valueFormat?: (value: number) => string
}

const fallbackColors = [
  'var(--ui-chart-1)',
  'var(--ui-chart-2)',
  'var(--ui-chart-3)',
  'var(--ui-chart-4)',
  'var(--ui-chart-5)',
] as const

const axisTick = { fill: 'var(--ui-text-muted)', fontSize: 11 }
const gridStroke = 'var(--ui-row-divider)'

function seriesColor(series: ChartSeries, index: number) {
  return series.color ?? fallbackColors[index % fallbackColors.length]
}

function formatValue(value: unknown, valueFormat?: (value: number) => string) {
  if (typeof value === 'number') return valueFormat ? valueFormat(value) : value.toLocaleString()
  if (Array.isArray(value)) return value.map((item) => String(item)).join(', ')
  return value == null ? '—' : String(value)
}

function ChartTooltip({
  active,
  payload,
  label,
  valueFormat,
}: TooltipContentProps & {
  valueFormat?: (value: number) => string
}) {
  if (!active || !payload?.length) return null

  return (
    <div className="pointer-events-none rounded-(--ui-radius) border border-(--ui-border) bg-(--ui-surface-solid)/95 px-3 py-2 shadow-lg backdrop-blur-md">
      {label != null && label !== '' && (
        <p className="m-0 mb-1.5 text-[11px] tracking-widest text-(--ui-text-dim) uppercase">
          {label}
        </p>
      )}
      <ul className="m-0 flex list-none flex-col gap-1 p-0">
        {payload.map((entry) => (
          <li
            key={`${entry.dataKey}-${entry.name}`}
            className="flex items-center justify-between gap-4 text-xs"
          >
            <span className="flex items-center gap-1.5 text-(--ui-text-dim)">
              <span
                className="size-2 shrink-0 rounded-full"
                style={{ backgroundColor: entry.color ?? entry.payload?.fill }}
                aria-hidden="true"
              />
              {entry.name}
            </span>
            <span className="font-medium text-(--ui-text)">
              {formatValue(entry.value, valueFormat)}
            </span>
          </li>
        ))}
      </ul>
    </div>
  )
}

function EmptyChart({ height, message }: { height: number; message: string }): ReactNode {
  return (
    <div
      className="flex items-center justify-center rounded-(--ui-radius) border border-dashed border-(--ui-border) text-sm text-(--ui-text-dim)"
      style={{ height }}
    >
      {message}
    </div>
  )
}

function legendFormatter(value: ReactNode) {
  return <span style={{ color: 'var(--ui-text-dim)', fontSize: 12 }}>{value}</span>
}

export function Chart({
  kind = 'bar',
  data,
  xKey,
  series,
  height = 280,
  className,
  ariaLabel,
  emptyMessage = 'No data to display yet.',
  showLegend = true,
  showGrid = true,
  valueFormat,
}: ChartProps) {
  const primary = series[0]

  if (data.length === 0 || !primary) {
    return <EmptyChart height={height} message={emptyMessage} />
  }

  const circular = kind === 'pie' || kind === 'donut' || kind === 'radial'
  const tooltip = <Tooltip content={(props) => <ChartTooltip {...props} valueFormat={valueFormat} />} />
  const legend = showLegend ? (
    <Legend
      verticalAlign="bottom"
      height={28}
      iconType={circular ? 'circle' : 'square'}
      iconSize={8}
      formatter={legendFormatter}
    />
  ) : null

  return (
    <div className={cn('w-full', className)} role="img" aria-label={ariaLabel}>
      <ResponsiveContainer width="100%" height={height}>
        {kind === 'pie' || kind === 'donut' ? (
          <PieChart margin={{ top: 4, right: 8, bottom: 4, left: 8 }}>
            <Pie
              data={data as ChartDatum[]}
              dataKey={primary.key}
              nameKey={xKey}
              innerRadius={kind === 'donut' ? '58%' : 0}
              outerRadius="82%"
              paddingAngle={kind === 'donut' ? 2 : 0}
              stroke="var(--ui-surface-solid)"
              strokeWidth={2}
            >
              {data.map((_, index) => (
                <Cell
                  key={index}
                  fill={series[index]?.color ?? primary.color ?? fallbackColors[index % fallbackColors.length]}
                />
              ))}
            </Pie>
            {tooltip}
            {legend}
          </PieChart>
        ) : kind === 'radial' ? (
          <RadialBarChart
            data={data as ChartDatum[]}
            innerRadius="30%"
            outerRadius="94%"
            startAngle={90}
            endAngle={-270}
          >
            <RadialBar dataKey={primary.key} background={{ fill: gridStroke }} cornerRadius={5}>
              {data.map((_, index) => (
                <Cell
                  key={index}
                  fill={series[index]?.color ?? primary.color ?? fallbackColors[index % fallbackColors.length]}
                />
              ))}
            </RadialBar>
            {tooltip}
            {legend}
          </RadialBarChart>
        ) : kind === 'radar' ? (
          <RadarChart data={data as ChartDatum[]} outerRadius="72%">
            <PolarGrid stroke={gridStroke} />
            <PolarAngleAxis dataKey={xKey} tick={axisTick} />
            <PolarRadiusAxis tick={false} axisLine={false} />
            {tooltip}
            {legend}
            {series.map((item, index) => (
              <Radar
                key={item.key}
                dataKey={item.key}
                name={item.label ?? item.key}
                stroke={seriesColor(item, index)}
                fill={seriesColor(item, index)}
                fillOpacity={0.18}
                strokeWidth={2}
              />
            ))}
          </RadarChart>
        ) : kind === 'line' ? (
          <LineChart data={data as ChartDatum[]} margin={{ top: 8, right: 12, bottom: 4, left: 0 }}>
            {showGrid && <CartesianGrid stroke={gridStroke} strokeDasharray="3 4" vertical={false} />}
            <XAxis dataKey={xKey} tick={axisTick} tickLine={false} axisLine={{ stroke: gridStroke }} />
            <YAxis
              tick={axisTick}
              tickLine={false}
              axisLine={false}
              width={44}
              tickFormatter={(value: number) => formatValue(value, valueFormat)}
            />
            {tooltip}
            {legend}
            {series.map((item, index) => (
              <Line
                key={item.key}
                type="monotone"
                dataKey={item.key}
                name={item.label ?? item.key}
                stroke={seriesColor(item, index)}
                strokeWidth={2}
                dot={{ r: 2.5, strokeWidth: 0, fill: seriesColor(item, index) }}
                activeDot={{ r: 4 }}
              />
            ))}
          </LineChart>
        ) : kind === 'area' ? (
          <AreaChart data={data as ChartDatum[]} margin={{ top: 8, right: 12, bottom: 4, left: 0 }}>
            {showGrid && <CartesianGrid stroke={gridStroke} strokeDasharray="3 4" vertical={false} />}
            <XAxis dataKey={xKey} tick={axisTick} tickLine={false} axisLine={{ stroke: gridStroke }} />
            <YAxis
              tick={axisTick}
              tickLine={false}
              axisLine={false}
              width={44}
              tickFormatter={(value: number) => formatValue(value, valueFormat)}
            />
            {tooltip}
            {legend}
            {series.map((item, index) => (
              <Area
                key={item.key}
                type="monotone"
                dataKey={item.key}
                name={item.label ?? item.key}
                stackId={item.stackId}
                stroke={seriesColor(item, index)}
                fill={seriesColor(item, index)}
                fillOpacity={0.18}
                strokeWidth={2}
              />
            ))}
          </AreaChart>
        ) : kind === 'composed' ? (
          <ComposedChart data={data as ChartDatum[]} margin={{ top: 8, right: 12, bottom: 4, left: 0 }}>
            {showGrid && <CartesianGrid stroke={gridStroke} strokeDasharray="3 4" vertical={false} />}
            <XAxis dataKey={xKey} tick={axisTick} tickLine={false} axisLine={{ stroke: gridStroke }} />
            <YAxis
              tick={axisTick}
              tickLine={false}
              axisLine={false}
              width={44}
              tickFormatter={(value: number) => formatValue(value, valueFormat)}
            />
            {tooltip}
            {legend}
            {series.map((item, index) =>
              item.chartType === 'line' ? (
                <Line
                  key={item.key}
                  type="monotone"
                  dataKey={item.key}
                  name={item.label ?? item.key}
                  stroke={seriesColor(item, index)}
                  strokeWidth={2}
                  dot={{ r: 2.5, strokeWidth: 0, fill: seriesColor(item, index) }}
                  activeDot={{ r: 4 }}
                />
              ) : item.chartType === 'area' ? (
                <Area
                  key={item.key}
                  type="monotone"
                  dataKey={item.key}
                  name={item.label ?? item.key}
                  stackId={item.stackId}
                  stroke={seriesColor(item, index)}
                  fill={seriesColor(item, index)}
                  fillOpacity={0.18}
                  strokeWidth={2}
                />
              ) : (
                <Bar
                  key={item.key}
                  dataKey={item.key}
                  name={item.label ?? item.key}
                  stackId={item.stackId}
                  fill={seriesColor(item, index)}
                  radius={[5, 5, 0, 0]}
                  maxBarSize={44}
                />
              ),
            )}
          </ComposedChart>
        ) : (
          <BarChart data={data as ChartDatum[]} margin={{ top: 8, right: 12, bottom: 4, left: 0 }}>
            {showGrid && <CartesianGrid stroke={gridStroke} strokeDasharray="3 4" vertical={false} />}
            <XAxis dataKey={xKey} tick={axisTick} tickLine={false} axisLine={{ stroke: gridStroke }} />
            <YAxis
              tick={axisTick}
              tickLine={false}
              axisLine={false}
              width={44}
              allowDecimals={false}
              tickFormatter={(value: number) => formatValue(value, valueFormat)}
            />
            {tooltip}
            {legend}
            {series.map((item, index) => (
              <Bar
                key={item.key}
                dataKey={item.key}
                name={item.label ?? item.key}
                stackId={item.stackId}
                fill={seriesColor(item, index)}
                radius={[5, 5, 0, 0]}
                maxBarSize={44}
              />
            ))}
          </BarChart>
        )}
      </ResponsiveContainer>
    </div>
  )
}
