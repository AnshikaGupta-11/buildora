import React from "react";
import {
  AlertTriangle,
  BarChart3,
  Briefcase,
  CheckCircle2,
  ClipboardPlus,
  Info,
  Scale,
  TrendingDown,
  TrendingUp,
} from "lucide-react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

export function PlannedVsActualCard({ chartData, timeRange, projectName }) {
  const {
    series,
    hasVerifiedSnapshots,
    hasOnlyBaselineSamples,
    variance,
    actualNow,
    plannedNow,
  } = chartData;

  const isBehind = variance < 0;
  const isAhead = variance > 0;
  const absVar = Math.abs(variance);

  return (
    <div className="bw-glass-card flex flex-col justify-between rounded-[22px] p-5 xl:col-span-5">
      <div>
        <div className="mb-3 flex flex-wrap items-start justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
              <Scale className="h-4 w-4" />
            </span>
            <div>
              <h2 className="font-display text-[15.5px] font-bold text-slate-900">
                Planned vs Actual Progress
              </h2>
              <p className="text-[11px] font-medium text-slate-500">
                {projectName} &bull; Range: {timeRange}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 text-[11.5px] font-semibold">
            <span className="inline-flex items-center gap-1.5 text-slate-700">
              <span className="h-2.5 w-2.5 rounded-full bg-emerald-600" />
              Actual Progress
            </span>
            <span className="inline-flex items-center gap-1.5 text-slate-600">
              <span className="w-3.5 border-t-2 border-dashed border-sky-600" />
              Planned Progress
            </span>
          </div>
        </div>

        {/* Chart Area + Schedule Variance Callout */}
        <div className="relative mt-2 h-[215px] w-full">
          {series.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center rounded-2xl border border-dashed border-slate-200 bg-slate-50/70 p-4 text-center">
              <Info className="mb-1.5 h-5 w-5 text-slate-400" />
              <p className="text-xs font-bold text-slate-700">
                No progress timeline points in selected {timeRange} window
              </p>
              <p className="mt-0.5 text-[11px] text-slate-500">
                Switch time range or log a Daily Progress Entry to plot actual progress.
              </p>
            </div>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={series} margin={{ top: 12, right: 20, left: -18, bottom: 2 }}>
                <defs>
                  <linearGradient id="actualProgressGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#16a34a" stopOpacity={0.24} />
                    <stop offset="100%" stopColor="#16a34a" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis
                  dataKey="label"
                  tick={{ fontSize: 11, fill: "#64748b", fontWeight: 600 }}
                  axisLine={{ stroke: "#e2e8f0" }}
                  tickLine={false}
                />
                <YAxis
                  domain={[0, 100]}
                  ticks={[0, 25, 50, 75, 100]}
                  tick={{ fontSize: 11, fill: "#64748b", fontWeight: 600 }}
                  unit="%"
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  contentStyle={{
                    borderRadius: "14px",
                    border: "1px solid #e2e8f0",
                    backgroundColor: "rgba(255,255,255,0.97)",
                    boxShadow: "0 12px 26px rgba(15,23,42,0.12)",
                    fontSize: "12px",
                  }}
                  formatter={(value, name, props) => {
                    const tag = props?.payload?.isBaselineSample ? " (Baseline)" : " (Recorded)";
                    return [`${value}%`, `${name}${name === "Actual Progress" ? tag : ""}`];
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="planned"
                  name="Planned Progress"
                  stroke="#0284c7"
                  strokeWidth={2.2}
                  strokeDasharray="5 5"
                  fill="none"
                  dot={{ r: 3, fill: "#ffffff", stroke: "#0284c7", strokeWidth: 2 }}
                  activeDot={{ r: 5 }}
                />
                <Area
                  type="monotone"
                  dataKey="actual"
                  name="Actual Progress"
                  stroke="#15803d"
                  strokeWidth={2.8}
                  fill="url(#actualProgressGrad)"
                  dot={{ r: 3.5, fill: "#15803d", stroke: "#ffffff", strokeWidth: 1.5 }}
                  activeDot={{ r: 6 }}
                />
              </AreaChart>
            </ResponsiveContainer>
          )}

          {/* Callout pill/badge matching reference design */}
          {series.length > 0 && (
            <div
              className={`absolute right-2 bottom-7 rounded-2xl border px-3 py-2 text-center shadow-sm backdrop-blur-xs ${
                isBehind
                  ? "border-rose-200 bg-rose-50/95 text-rose-800"
                  : isAhead
                  ? "border-emerald-200 bg-emerald-50/95 text-emerald-800"
                  : "border-sky-200 bg-sky-50/95 text-sky-800"
              }`}
            >
              <div className="flex items-center justify-center gap-1 text-xs font-extrabold">
                {isBehind ? (
                  <AlertTriangle className="h-3.5 w-3.5 text-rose-600" />
                ) : (
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                )}
                <span>{absVar}%</span>
              </div>
              <div className="text-[10px] leading-tight font-bold">
                {isBehind ? "Behind Schedule" : isAhead ? "Ahead of Plan" : "On Schedule"}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Footer: Current Planned vs Actual + Honest Data Source Label */}
      <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-2.5 text-[11px]">
        <div className="flex items-center gap-2 font-semibold text-slate-600">
          <span className="rounded-lg bg-sky-50 px-2 py-0.5 font-bold text-sky-800">
            Planned: {plannedNow}%
          </span>
          <span className="rounded-lg bg-emerald-50 px-2 py-0.5 font-bold text-emerald-800">
            Current Actual: {actualNow}%
          </span>
        </div>
        <span
          className={`inline-flex items-center gap-1 rounded-lg px-2 py-0.5 font-semibold ${
            hasVerifiedSnapshots
              ? "bg-emerald-50 text-emerald-700"
              : hasOnlyBaselineSamples
              ? "bg-amber-50 text-amber-800"
              : "bg-slate-100 text-slate-600"
          }`}
        >
          <Info className="h-3 w-3 shrink-0" />
          {hasVerifiedSnapshots
            ? "Includes recorded daily snapshots"
            : "Sample baseline trend — log daily entries for verified history"}
        </span>
      </div>
    </div>
  );
}

export function ProductivityAnalysisCard({ productivity, timeRange, onOpenDailyEntry }) {
  const {
    hasQuantityData,
    avgOutput,
    primaryUnit,
    previousPeriodComparisonPct,
    chartSeries,
    tasksTotal,
    tasksCompleted,
    taskCompletionRate,
    workerDaysLogged,
  } = productivity;

  return (
    <div className="bw-glass-card flex flex-col justify-between rounded-[22px] p-4">
      <div className="mb-2 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700">
            <BarChart3 className="h-4 w-4" />
          </span>
          <h3 className="font-display text-[14.5px] font-bold text-slate-900">
            Productivity Analysis
          </h3>
        </div>
        <span className="rounded-lg bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-600">
          {timeRange}
        </span>
      </div>

      {hasQuantityData ? (
        <div className="grid grid-cols-12 items-end gap-3">
          <div className="col-span-6">
            <div className="font-display text-[22px] leading-tight font-extrabold text-slate-900">
              {avgOutput}{" "}
              <span className="text-sm font-bold text-slate-600">{primaryUnit}/day</span>
            </div>
            <div className="mt-0.5 text-[11.5px] font-semibold text-slate-500">
              Avg. Work Output
            </div>
            {previousPeriodComparisonPct !== null ? (
              <div
                className={`mt-1 inline-flex items-center gap-1 text-[11.5px] font-bold ${
                  previousPeriodComparisonPct >= 0 ? "text-emerald-600" : "text-rose-600"
                }`}
              >
                {previousPeriodComparisonPct >= 0 ? (
                  <TrendingUp className="h-3.5 w-3.5" />
                ) : (
                  <TrendingDown className="h-3.5 w-3.5" />
                )}
                {previousPeriodComparisonPct >= 0 ? "+" : ""}
                {previousPeriodComparisonPct}% vs prev period
              </div>
            ) : (
              <div className="mt-1 text-[10.5px] font-medium text-slate-400">
                No prior period data yet
              </div>
            )}
          </div>
          <div className="col-span-6 h-[78px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartSeries} margin={{ top: 4, right: 2, left: 2, bottom: 0 }}>
                <Tooltip
                  contentStyle={{
                    borderRadius: "10px",
                    fontSize: "11px",
                    padding: "4px 8px",
                  }}
                  formatter={(v) => [`${v} ${primaryUnit}`, "Output"]}
                />
                <Bar dataKey="output" fill="#15803d" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      ) : (
        <div className="rounded-2xl border border-dashed border-slate-200 bg-slate-50/80 p-3">
          <div className="flex items-start gap-2">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
            <div>
              <div className="text-xs font-bold text-slate-800">
                No Quantity Output Recorded Yet
              </div>
              <p className="mt-0.5 text-[11px] leading-snug text-slate-500">
                Record a Daily Progress Entry with completed quantity (e.g., m², Cum, Nos) to compute verified daily output and period trends.
              </p>
              <button
                type="button"
                onClick={onOpenDailyEntry}
                className="mt-2 inline-flex items-center gap-1 rounded-lg bg-emerald-700 px-2.5 py-1 text-[11px] font-bold text-white transition hover:bg-emerald-800"
              >
                <ClipboardPlus className="h-3 w-3" />
                Log Quantity Entry
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Supporting Workforce Execution Context from Worker Management */}
      <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-2 text-[11px]">
        <span className="font-semibold text-slate-600">
          Crew Tasks:{" "}
          <strong className="text-slate-900">
            {tasksCompleted}/{tasksTotal}
          </strong>{" "}
          ({taskCompletionRate}%)
        </span>
        <span className="font-semibold text-slate-500">
          Attended: <strong className="text-slate-800">{workerDaysLogged}</strong> worker-days
        </span>
      </div>
    </div>
  );
}

export function BudgetVsWorkCard({ budgetVsWork }) {
  const {
    allocatedCr,
    utilizedCr,
    budgetUtilizationPct,
    workCompletedPct,
    status,
    tone,
    explanation,
  } = budgetVsWork;

  const radius = 32;
  const circumference = 2 * Math.PI * radius;
  const workOffset = circumference - (Math.min(100, workCompletedPct) / 100) * circumference;
  const budgetOffset = circumference - (Math.min(100, budgetUtilizationPct) / 100) * circumference;

  const badgeClass =
    tone === "rose"
      ? "bg-rose-50 text-rose-800 border-rose-200"
      : tone === "amber"
      ? "bg-amber-50 text-amber-800 border-amber-200"
      : tone === "emerald"
      ? "bg-emerald-50 text-emerald-800 border-emerald-200"
      : "bg-sky-50 text-sky-800 border-sky-200";

  return (
    <div className="bw-glass-card flex flex-col justify-between rounded-[22px] p-4">
      <div className="mb-2 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700">
            <Briefcase className="h-4 w-4" />
          </span>
          <h3 className="font-display text-[14.5px] font-bold text-slate-900">
            Budget vs Work Progress
          </h3>
        </div>
        <span className={`rounded-lg border px-2 py-0.5 text-[10px] font-bold ${badgeClass}`}>
          {status}
        </span>
      </div>

      <div className="flex items-center gap-4 py-1">
        {/* Dual Concentric Progress Ring */}
        <div className="relative flex h-[86px] w-[86px] shrink-0 items-center justify-center">
          <svg className="h-full w-full -rotate-90" viewBox="0 0 86 86">
            {/* Outer track: Budget Spent */}
            <circle cx="43" cy="43" r={radius} fill="none" stroke="#f1f5f9" strokeWidth="8" />
            <circle
              cx="43"
              cy="43"
              r={radius}
              fill="none"
              stroke="#f59e0b"
              strokeWidth="8"
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={budgetOffset}
            />
            {/* Inner ring: Physical Work Completed */}
            <circle cx="43" cy="43" r="22" fill="none" stroke="#e2e8f0" strokeWidth="6" />
            <circle
              cx="43"
              cy="43"
              r="22"
              fill="none"
              stroke="#15803d"
              strokeWidth="6"
              strokeLinecap="round"
              strokeDasharray={2 * Math.PI * 22}
              strokeDashoffset={
                2 * Math.PI * 22 - (Math.min(100, workCompletedPct) / 100) * (2 * Math.PI * 22)
              }
            />
          </svg>
          <span className="font-display absolute text-[15px] font-extrabold text-slate-900">
            {workCompletedPct}%
          </span>
        </div>

        <div className="flex flex-1 flex-col gap-2 text-xs">
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-1.5 font-semibold text-slate-700">
              <span className="h-2.5 w-2.5 rounded-full bg-emerald-600" />
              Work Completed
            </span>
            <span className="font-display font-extrabold text-slate-900">{workCompletedPct}%</span>
          </div>
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-1.5 font-semibold text-slate-700">
              <span className="h-2.5 w-2.5 rounded-full bg-amber-500" />
              Budget Spent
            </span>
            <span className="font-display font-extrabold text-slate-900">
              {budgetUtilizationPct}%
            </span>
          </div>
          <div className="text-[11px] font-medium text-slate-500">
            ₹{utilizedCr} Cr spent of ₹{allocatedCr} Cr allocated
          </div>
        </div>
      </div>

      <p className="mt-2 border-t border-slate-100 pt-2 text-[11px] leading-snug font-medium text-slate-600">
        {explanation}
      </p>
    </div>
  );
}
