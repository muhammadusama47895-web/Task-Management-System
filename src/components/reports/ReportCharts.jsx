/** Recharts visualisations used on the Reports page. */
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ChartLegend, ChartTooltip } from '../common/ChartCard.jsx';
import { CHART_COLORS } from '../../utils/constants.js';

const AXIS = { tickLine: false, axisLine: false, tick: { fill: '#64748B', fontSize: 12 } };
const GRID = <CartesianGrid stroke="#E2E8F0" strokeDasharray="3 3" vertical={false} />;

/** Created vs completed over time (area chart). */
export function CompletionTrendChart({ data, height = 280 }) {
  return (
    <div>
      <div className="mb-3">
        <ChartLegend
          items={[
            { label: 'Completed', color: CHART_COLORS.Completed, value: data.reduce((s, d) => s + d.completed, 0) },
            { label: 'Created', color: CHART_COLORS.primary, value: data.reduce((s, d) => s + d.created, 0) },
          ]}
        />
      </div>
      <div style={{ height }}>
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data} margin={{ top: 8, right: 8, left: -24, bottom: 0 }}>
            <defs>
              <linearGradient id="gCompleted" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={CHART_COLORS.Completed} stopOpacity={0.18} />
                <stop offset="100%" stopColor={CHART_COLORS.Completed} stopOpacity={0} />
              </linearGradient>
            </defs>
            {GRID}
            <XAxis dataKey="label" {...AXIS} minTickGap={16} />
            <YAxis allowDecimals={false} {...AXIS} />
            <Tooltip content={<ChartTooltip />} cursor={{ stroke: '#CBD5E1', strokeDasharray: '4 4' }} />
            <Area type="monotone" dataKey="completed" name="Completed" stroke={CHART_COLORS.Completed} strokeWidth={2} fill="url(#gCompleted)" dot={false} activeDot={{ r: 5, strokeWidth: 2, stroke: '#fff' }} />
            <Area type="monotone" dataKey="created" name="Created" stroke={CHART_COLORS.primary} strokeWidth={2} fill="none" dot={false} activeDot={{ r: 5, strokeWidth: 2, stroke: '#fff' }} />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

/** Open vs completed tasks stacked per priority. */
export function PriorityChart({ data, height = 260 }) {
  return (
    <div>
      <div className="mb-3">
        <ChartLegend
          items={[
            { label: 'Completed', color: CHART_COLORS.Completed },
            { label: 'Open', color: CHART_COLORS.High },
          ]}
        />
      </div>
      <div style={{ height }}>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 4, right: 4, left: -24, bottom: 0 }} barCategoryGap="30%">
            {GRID}
            <XAxis dataKey="name" {...AXIS} />
            <YAxis allowDecimals={false} {...AXIS} />
            <Tooltip content={<ChartTooltip />} cursor={{ fill: '#F1F5F9' }} />
            <Bar dataKey="completed" name="Completed" stackId="p" fill={CHART_COLORS.Completed} stroke="#fff" strokeWidth={1} maxBarSize={44} />
            <Bar dataKey="open" name="Open" stackId="p" fill={CHART_COLORS.High} stroke="#fff" strokeWidth={1} radius={[4, 4, 0, 0]} maxBarSize={44} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

/** Horizontal bars of project completion %. */
export function ProjectProgressChart({ data }) {
  const height = Math.max(160, data.length * 44);
  return (
    <div style={{ height }}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} layout="vertical" margin={{ top: 0, right: 36, left: 0, bottom: 0 }} barCategoryGap="28%">
          <CartesianGrid stroke="#E2E8F0" strokeDasharray="3 3" horizontal={false} />
          <XAxis type="number" domain={[0, 100]} unit="%" {...AXIS} />
          <YAxis
            type="category"
            dataKey="name"
            width={140}
            {...AXIS}
            tickFormatter={(v) => (v.length > 20 ? `${v.slice(0, 19)}…` : v)}
          />
          <Tooltip content={<ChartTooltip suffix="%" />} cursor={{ fill: '#F1F5F9' }} />
          <Bar dataKey="progress" name="Progress" radius={[0, 4, 4, 0]} maxBarSize={20} label={{ position: 'right', fill: '#111827', fontSize: 12, formatter: (v) => `${v}%` }}>
            {data.map((d) => (
              <Cell key={d.id} fill={d.progress === 100 ? CHART_COLORS.Completed : CHART_COLORS.primary} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

/** Completed vs open tasks per employee (horizontal stacked bars). */
export function EmployeeProductivityChart({ data }) {
  const height = Math.max(160, data.length * 44);
  return (
    <div>
      <div className="mb-3">
        <ChartLegend
          items={[
            { label: 'Completed', color: CHART_COLORS.Completed },
            { label: 'Open', color: CHART_COLORS.secondary },
          ]}
        />
      </div>
      <div style={{ height }}>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} layout="vertical" margin={{ top: 0, right: 12, left: 0, bottom: 0 }} barCategoryGap="28%">
            <CartesianGrid stroke="#E2E8F0" strokeDasharray="3 3" horizontal={false} />
            <XAxis type="number" allowDecimals={false} {...AXIS} />
            <YAxis type="category" dataKey="name" width={80} {...AXIS} />
            <Tooltip content={<ChartTooltip />} cursor={{ fill: '#F1F5F9' }} />
            <Bar dataKey="completed" name="Completed" stackId="e" fill={CHART_COLORS.Completed} stroke="#fff" strokeWidth={1} maxBarSize={20} />
            <Bar dataKey="open" name="Open" stackId="e" fill={CHART_COLORS.secondary} stroke="#fff" strokeWidth={1} radius={[0, 4, 4, 0]} maxBarSize={20} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

/** Overdue task count per project. */
export function OverdueChart({ data, height = 220 }) {
  return (
    <div style={{ height }}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 16, right: 4, left: -24, bottom: 0 }} barCategoryGap="35%">
          {GRID}
          <XAxis dataKey="name" {...AXIS} tickFormatter={(v) => (v.length > 14 ? `${v.slice(0, 13)}…` : v)} interval={0} />
          <YAxis allowDecimals={false} {...AXIS} />
          <Tooltip content={<ChartTooltip />} cursor={{ fill: '#F1F5F9' }} />
          <Bar dataKey="overdue" name="Overdue tasks" fill={CHART_COLORS.Overdue} radius={[4, 4, 0, 0]} maxBarSize={40} label={{ position: 'top', fill: '#111827', fontSize: 12 }} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
