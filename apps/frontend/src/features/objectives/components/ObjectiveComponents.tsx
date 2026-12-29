import { Target } from "lucide-react";

import {
  ResponsiveContainer,
  ComposedChart,
  CartesianGrid,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  Line,
} from "recharts";

import type { MonthlyProgress } from "../types/objectives.types";

import { formatCurrency } from "../utils/objectives.utils";

// =====================================================
// STAT CARD
// =====================================================

interface StatCardProps {
  title: string;
  value: string;
  description: string;
  icon: typeof Target;
}

export function StatCard({
  title,
  value,
  description,
  icon: Icon,
}: StatCardProps) {
  return (
    <article className="min-w-0 rounded-2xl border border-border bg-surface p-4 sm:p-5">
      <div className="flex items-center gap-2.5">
        <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
          <Icon size={17} />
        </div>

        <p className="min-w-0 text-sm font-medium text-text-secondary">
          {title}
        </p>
      </div>

      <p className="mt-4 break-words text-2xl font-bold tabular-nums tracking-tight text-text-title sm:text-3xl">
        {value}
      </p>

      <p className="mt-1 text-xs leading-5 text-text-tertiary">
        {description}
      </p>
    </article>
  );
}

// =====================================================
// PROGRESS BAR
// =====================================================

export function ProgressBar({
  value,
  color = "bg-primary",
}: {
  value: number;
  color?: string;
}) {
  const percentage = Math.min(100, Math.max(0, value));

  return (
    <div
      className="h-2 w-full overflow-hidden rounded-full bg-border/60"
      role="progressbar"
      aria-valuenow={percentage}
      aria-valuemin={0}
      aria-valuemax={100}
    >
      <div
        className={`h-full rounded-full transition-all duration-500 ${color}`}
        style={{ width: `${percentage}%` }}
      />
    </div>
  );
}

// =====================================================
// MONTHLY CHART
// =====================================================

interface MonthlyProgressChartProps {
  data: MonthlyProgress[];
}

interface TooltipProps {
  active?: boolean;
  payload?: Array<{
    dataKey: string;
    value: number;
    color: string;
    name: string;
  }>;
  label?: string;
}

function CustomTooltip({
  active,
  payload,
  label,
}: TooltipProps) {
  if (!active || !payload?.length) return null;

  const values = Object.fromEntries(
    payload.map((item) => [item.dataKey, item.value]),
  );

  const rows = [
    {
      label: "Réalisation",
      value: `${values.completionRate ?? 0}%`,
      color: "#2563EB",
    },
    {
      label: "Transactions",
      value: `${values.transactions ?? 0}`,
      color: "#16A34A",
    },
    {
      label: "Commissions",
      value: formatCurrency(values.commissions ?? 0),
      color: "#8B5CF6",
    },
  ];

  return (
    <div className="min-w-52 rounded-xl border border-border bg-surface p-4 shadow-xl">
      <p className="mb-3 text-sm font-bold capitalize text-text-title">
        {label}
      </p>

      <div className="space-y-2">
        {rows.map((row) => (
          <div
            key={row.label}
            className="flex items-center justify-between gap-4"
          >
            <span className="flex items-center gap-2 text-xs text-text-secondary">
              <span
                className="size-2 rounded-full"
                style={{ backgroundColor: row.color }}
              />
              {row.label}
            </span>
            <span className="text-xs font-bold tabular-nums text-text-title">
              {row.value}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

export function MonthlyProgressChart({
  data,
}: MonthlyProgressChartProps) {
  const currentMonth = data[data.length - 1];

  const average = data.length
    ? Math.round(
        data.reduce(
          (total, item) => total + item.completionRate,
          0,
        ) / data.length,
      )
    : 0;

  return (
    <section className="rounded-2xl border border-border bg-surface p-5 sm:p-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
        <div>
          <h3 className="font-bold text-text-title">
            Évolution des performances
          </h3>

          <p className="mt-1 text-xs leading-5 text-text-secondary">
            Résultats commerciaux sur les 12 derniers mois.
          </p>
        </div>

        <div className="flex gap-3">
          <div className="rounded-xl bg-background px-4 py-2.5">
            <p className="text-[11px] font-medium text-text-tertiary">
              Moyenne
            </p>
            <p className="mt-0.5 text-lg font-bold tabular-nums text-text-title">
              {average}%
            </p>
          </div>

          <div className="rounded-xl bg-primary/10 px-4 py-2.5">
            <p className="text-[11px] font-medium text-text-tertiary">
              Dernier mois
            </p>
            <p className="mt-0.5 text-lg font-bold tabular-nums text-primary">
              {currentMonth?.completionRate ?? 0}%
            </p>
          </div>
        </div>
      </div>

      <div className="mt-6 h-[280px] w-full text-text-secondary sm:h-[330px]">
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart
            data={data}
            margin={{
              top: 10,
              right: 8,
              left: -15,
              bottom: 5,
            }}
          >
            <CartesianGrid
              stroke="currentColor"
              strokeOpacity={0.09}
              strokeDasharray="4 5"
              vertical={false}
            />

            <XAxis
              dataKey="label"
              tick={{
                fill: "currentColor",
                fontSize: 11,
              }}
              tickLine={false}
              axisLine={false}
              dy={10}
            />

            <YAxis
              yAxisId="left"
              domain={[0, "auto"]}
              tick={{
                fill: "currentColor",
                fontSize: 10,
              }}
              tickLine={false}
              axisLine={false}
            />

            <YAxis
              yAxisId="right"
              orientation="right"
              tickFormatter={(value: number) =>
                `${Math.round(value / 1000)}k`
              }
              tick={{
                fill: "currentColor",
                fontSize: 10,
              }}
              tickLine={false}
              axisLine={false}
              width={40}
            />

            <Tooltip
              content={<CustomTooltip />}
              cursor={{
                stroke: "currentColor",
                strokeOpacity: 0.15,
              }}
            />

            <Legend
              verticalAlign="bottom"
              iconType="circle"
              iconSize={8}
              wrapperStyle={{
                paddingTop: "20px",
                fontSize: "11px",
              }}
            />

            <Line
              yAxisId="left"
              type="monotone"
              dataKey="completionRate"
              name="Réalisation (%)"
              stroke="#2563EB"
              strokeWidth={3}
              dot={false}
              activeDot={{ r: 5 }}
            />

            <Line
              yAxisId="left"
              type="monotone"
              dataKey="transactions"
              name="Transactions"
              stroke="#16A34A"
              strokeWidth={2}
              dot={false}
              activeDot={{ r: 5 }}
            />

            <Line
              yAxisId="right"
              type="monotone"
              dataKey="commissions"
              name="Commissions (FCFA)"
              stroke="#8B5CF6"
              strokeWidth={2}
              strokeDasharray="5 4"
              dot={false}
              activeDot={{ r: 5 }}
            />
          </ComposedChart>
        </ResponsiveContainer>
      </div>
    </section>
  );
}