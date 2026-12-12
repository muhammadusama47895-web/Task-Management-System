import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts';
import { ChartLegend, ChartTooltip } from '../common/ChartCard.jsx';
import EmptyState from '../common/EmptyState.jsx';
import { CHART_COLORS } from '../../utils/constants.js';
import { statusBreakdown } from '../../utils/analytics.js';
import { percent } from '../../utils/helpers.js';
import { PieChart as PieIcon } from 'lucide-react';

/** Donut chart of tasks by status with total in the centre. */
export default function TaskStatusChart({ tasks, height = 220 }) {
  const data = statusBreakdown(tasks);
  const total = tasks.length;

  if (!total) return <EmptyState icon={PieIcon} title="No tasks yet" message="Task analytics will appear here." compact />;

  return (
    <div>
      {/* Screen readers get a text summary; the SVG drawing itself is presentational. */}
      <div className="relative" style={{ height }} role="img" aria-label={`Tasks by status: ${data.map((d) => `${d.name} ${d.value}`).join(', ')}`}>
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={data}
              dataKey="value"
              nameKey="name"
              innerRadius="64%"
              outerRadius="90%"
              paddingAngle={2}
              stroke="#fff"
              strokeWidth={2}
              cornerRadius={4}
              animationDuration={600}
            >
              {data.map((d) => (
                <Cell key={d.name} fill={CHART_COLORS[d.name]} aria-label={`${d.name}: ${d.value} tasks`} />
              ))}
            </Pie>
            <Tooltip content={<ChartTooltip />} />
          </PieChart>
        </ResponsiveContainer>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-3xl font-bold text-ink">{total}</span>
          <span className="text-xs text-muted">Total tasks</span>
        </div>
      </div>
      <div className="mt-4 grid grid-cols-3 gap-2">
        {data.map((d) => (
          <div key={d.name} className="rounded-lg bg-slate-50 px-2 py-2 text-center">
            <ChartLegend items={[{ label: d.name, color: CHART_COLORS[d.name] }]} />
            <p className="mt-1 text-lg font-bold text-ink">{d.value}</p>
            <p className="text-[11px] text-muted">{percent(d.value, total)}%</p>
          </div>
        ))}
      </div>
    </div>
  );
}
