import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { ChartLegend, ChartTooltip } from '../common/ChartCard.jsx';
import { CHART_COLORS } from '../../utils/constants.js';

const SERIES = [
  { key: 'completed', label: 'Completed', color: CHART_COLORS.Completed },
  { key: 'created', label: 'Created', color: CHART_COLORS.primary },
];

/** Grouped bar chart of tasks created vs. completed per period. */
export default function ProductivityChart({ data, height = 260, series = SERIES }) {
  return (
    <div>
      <div className="mb-3">
        <ChartLegend
          items={series.map((s) => ({ label: s.label, color: s.color, value: data.reduce((sum, d) => sum + d[s.key], 0) }))}
        />
      </div>
      <div style={{ height }}>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} barGap={2} barCategoryGap="28%" margin={{ top: 4, right: 4, left: -24, bottom: 0 }}>
            <CartesianGrid vertical={false} stroke="#E2E8F0" strokeDasharray="3 3" />
            <XAxis dataKey="label" tickLine={false} axisLine={false} tick={{ fill: '#64748B', fontSize: 12 }} />
            <YAxis allowDecimals={false} tickLine={false} axisLine={false} tick={{ fill: '#64748B', fontSize: 12 }} />
            <Tooltip content={<ChartTooltip />} cursor={{ fill: '#F1F5F9' }} />
            {series.map((s) => (
              <Bar key={s.key} dataKey={s.key} name={s.label} fill={s.color} radius={[4, 4, 0, 0]} maxBarSize={22} />
            ))}
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
