import React, { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  ArrowUpDown,
  Building2,
  CheckCircle2,
  Clock,
  CloudRain,
  Compass,
  Droplets,
  Eye,
  FolderCheck,
  FolderKanban,
  IndianRupee,
  Layers,
  MapPin,
  Package,
  Plus,
  RefreshCw,
  Search,
  Sun,
  TrendingUp,
  Users,
  Wind,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { useBuildWise } from "../../context/BuildWiseContext";
import { formatCompactINR, getMaterialStockStatus } from "../../utils/materialHelpers";

export default function EnterpriseAnalytics({ onOpenModal, onViewProject }) {
  const navigate = useNavigate();
  const {
    kpis,
    projects,
    selectedProject,
    setSelectedProjectId,
    materials,
    materialKpis,
    materialTransactions,
    workforce,
    weather,
    weatherLoading,
    weatherNote,
    refreshLiveWeather,
    recentActivities,
    alerts,
    resolveAlert,
  } = useBuildWise();

  // Chart view toggle (Line vs Bar)
  const [chartType, setChartType] = useState("line");

  // Active Projects table filter/search/sort
  const [tableSearch, setTableSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [sortBy, setSortBy] = useState({ key: "progress", dir: "desc" });

  const filteredProjects = useMemo(() => {
    const q = tableSearch.trim().toLowerCase();
    return projects
      .filter((p) => {
        const matchesQuery =
          !q ||
          p.name.toLowerCase().includes(q) ||
          p.location.toLowerCase().includes(q) ||
          p.siteManager.toLowerCase().includes(q);
        const matchesStatus = statusFilter === "All" || p.status === statusFilter;
        return matchesQuery && matchesStatus;
      })
      .sort((a, b) => {
        const dir = sortBy.dir === "asc" ? 1 : -1;
        if (sortBy.key === "progress") return (a.progress - b.progress) * dir;
        if (sortBy.key === "name") return a.name.localeCompare(b.name) * dir;
        if (sortBy.key === "expectedCompletion") {
          return a.expectedCompletion.localeCompare(b.expectedCompletion) * dir;
        }
        return 0;
      });
  }, [projects, tableSearch, statusFilter, sortBy]);

  const toggleSort = (key) => {
    setSortBy((prev) =>
      prev.key === key
        ? { key, dir: prev.dir === "asc" ? "desc" : "asc" }
        : { key, dir: "desc" }
    );
  };

  const progressVariance =
    (selectedProject?.progress ?? 0) - (selectedProject?.plannedProgress ?? 0);

  const overviewStats = [
    {
      label: "Total Projects",
      value: kpis.totalProjects,
      sub: "Portfolio register",
      icon: FolderKanban,
      accent: "bg-blue-50 text-blue-600",
    },
    {
      label: "Active Projects",
      value: kpis.activeProjects,
      sub: "In execution",
      icon: Building2,
      accent: "bg-sky-50 text-sky-600",
    },
    {
      label: "Completed",
      value: kpis.completedProjects,
      sub: "Handed over",
      icon: FolderCheck,
      accent: "bg-emerald-50 text-emerald-600",
    },
    {
      label: "Overall Progress",
      value: `${kpis.overallProgress}%`,
      sub: "Across all sites",
      icon: TrendingUp,
      accent: "bg-teal-50 text-teal-600",
    },
    {
      label: "Total Workforce",
      value: kpis.totalWorkforce,
      sub: `${kpis.presentWorkforce} present today`,
      icon: Users,
      accent: "bg-violet-50 text-violet-600",
    },
    {
      label: "Material Availability",
      value: `${kpis.materialAvailability}%`,
      sub: `${formatCompactINR(materialKpis.totalInventoryValue)} • ${
        materialKpis.lowStockCount + materialKpis.outOfStockCount
      } alerts`,
      icon: Package,
      accent: "bg-amber-50 text-amber-600",
    },
    {
      label: "Budget Utilization",
      value: `${kpis.budgetUtilization}%`,
      sub: `₹${kpis.usedBudget} / ₹${kpis.totalBudget} Cr`,
      icon: IndianRupee,
      accent: "bg-indigo-50 text-indigo-600",
    },
  ];

  return (
    <div className="mt-7 flex flex-col gap-6 pb-8">
      {/* 3.A: Dashboard Overview KPI Strip */}
      <section aria-label="Dashboard Overview Metrics">
        <div className="mb-3 flex items-center justify-between">
          <div>
            <h2 className="font-display text-[17px] font-bold text-slate-800">
              Portfolio Overview &amp; Site Telemetry
            </h2>
            <p className="text-xs font-medium text-slate-500">
              Consolidated metrics across all active construction projects and modules
            </p>
          </div>
          <span className="hidden rounded-full bg-white/80 px-3 py-1 text-[11px] font-bold text-[#1b3b6f] shadow-2xs sm:inline-flex">
            Selected: {selectedProject?.name}
          </span>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 xl:grid-cols-7">
          {overviewStats.map((stat) => {
            const Icon = stat.icon;
            return (
              <div
                key={stat.label}
                className="bw-glass-card flex flex-col justify-between rounded-[20px] p-3.5 transition hover:-translate-y-0.5"
              >
                <div className="flex items-center justify-between">
                  <span className={`flex h-8 w-8 items-center justify-center rounded-xl ${stat.accent}`}>
                    <Icon className="h-4 w-4" />
                  </span>
                </div>
                <div className="mt-2.5">
                  <div className="font-display text-[21px] font-extrabold text-slate-900">
                    {stat.value}
                  </div>
                  <div className="text-[11.5px] font-bold text-slate-700">{stat.label}</div>
                  <div className="mt-0.5 truncate text-[10.5px] font-medium text-slate-400">
                    {stat.sub}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* 3.B & 3.C: Project Progress Overview + Milestones */}
      <section
        id="progress-overview"
        className="grid grid-cols-1 gap-5 xl:grid-cols-12"
      >
        {/* Planned vs Actual & Weekly Trend Chart */}
        <div className="bw-glass-card rounded-[24px] p-5 xl:col-span-7">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="font-display text-[16px] font-bold text-slate-800">
                Project Progress Overview &mdash; {selectedProject?.name}
              </h3>
              <p className="text-xs font-medium text-slate-500">
                Planned vs Actual completion (%) &amp; weekly execution velocity
              </p>
            </div>

            <div className="flex items-center gap-2">
              <span
                className={`rounded-full px-3 py-1 text-[11px] font-bold ${
                  progressVariance >= 0
                    ? "bg-emerald-100 text-emerald-700"
                    : "bg-rose-100 text-rose-700"
                }`}
              >
                {progressVariance >= 0
                  ? `+${progressVariance}% Ahead of Plan`
                  : `${Math.abs(progressVariance)}% Delay Variance`}
              </span>
              <div className="flex rounded-xl border border-slate-200 bg-white p-0.5 text-[11px] font-bold">
                <button
                  type="button"
                  onClick={() => setChartType("line")}
                  className={`rounded-lg px-2.5 py-1 transition ${
                    chartType === "line"
                      ? "bg-[#1b3b6f] text-white"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  Trend
                </button>
                <button
                  type="button"
                  onClick={() => setChartType("bar")}
                  className={`rounded-lg px-2.5 py-1 transition ${
                    chartType === "bar"
                      ? "bg-[#1b3b6f] text-white"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  Bars
                </button>
              </div>
            </div>
          </div>

          <div className="h-[250px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              {chartType === "line" ? (
                <LineChart
                  data={selectedProject?.weeklyTrend || []}
                  margin={{ top: 10, right: 16, left: -16, bottom: 0 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="week" tick={{ fontSize: 12, fill: "#64748b" }} />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 12, fill: "#64748b" }} unit="%" />
                  <Tooltip
                    contentStyle={{
                      borderRadius: "14px",
                      border: "1px solid #e2e8f0",
                      boxShadow: "0 10px 25px rgba(15,23,42,0.1)",
                      fontSize: "12px",
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: "12px" }} />
                  <Line
                    type="monotone"
                    dataKey="planned"
                    name="Planned Progress (%)"
                    stroke="#94a3b8"
                    strokeWidth={2.4}
                    strokeDasharray="5 5"
                    dot={{ r: 3.5 }}
                  />
                  <Line
                    type="monotone"
                    dataKey="actual"
                    name="Actual Progress (%)"
                    stroke="#0d9488"
                    strokeWidth={3}
                    dot={{ r: 4, fill: "#ffffff", stroke: "#0d9488", strokeWidth: 2 }}
                    activeDot={{ r: 6 }}
                  />
                </LineChart>
              ) : (
                <BarChart
                  data={selectedProject?.weeklyTrend || []}
                  margin={{ top: 10, right: 16, left: -16, bottom: 0 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="week" tick={{ fontSize: 12, fill: "#64748b" }} />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 12, fill: "#64748b" }} unit="%" />
                  <Tooltip
                    contentStyle={{
                      borderRadius: "14px",
                      border: "1px solid #e2e8f0",
                      boxShadow: "0 10px 25px rgba(15,23,42,0.1)",
                      fontSize: "12px",
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: "12px" }} />
                  <Bar dataKey="planned" name="Planned (%)" fill="#cbd5e1" radius={[6, 6, 0, 0]} />
                  <Bar dataKey="actual" name="Actual (%)" fill="#1b3b6f" radius={[6, 6, 0, 0]} />
                </BarChart>
              )}
            </ResponsiveContainer>
          </div>
        </div>

        {/* 3.C: Project Milestones */}
        <div className="bw-glass-card rounded-[24px] p-5 xl:col-span-5">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h3 className="font-display text-[16px] font-bold text-slate-800">
                Project Milestones
              </h3>
              <p className="text-xs font-medium text-slate-500">
                Structural stage tracking for {selectedProject?.name}
              </p>
            </div>
            <span className="rounded-xl bg-blue-50 px-2.5 py-1 text-[11px] font-bold text-[#1b3b6f]">
              {selectedProject?.progress}% Total
            </span>
          </div>

          <div className="flex flex-col gap-3">
            {(selectedProject?.milestones || []).map((ms) => {
              const barColor =
                ms.status === "Completed"
                  ? "bg-emerald-500"
                  : ms.status === "Delayed"
                  ? "bg-rose-500"
                  : ms.status === "In Progress"
                  ? "bg-blue-600"
                  : "bg-slate-300";

              const pillStyle =
                ms.status === "Completed"
                  ? "bg-emerald-100 text-emerald-700"
                  : ms.status === "Delayed"
                  ? "bg-rose-100 text-rose-700"
                  : ms.status === "In Progress"
                  ? "bg-sky-100 text-sky-700"
                  : "bg-slate-100 text-slate-600";

              return (
                <div
                  key={ms.id}
                  className="rounded-2xl border border-slate-100 bg-white/80 p-3 shadow-2xs"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Layers className="h-4 w-4 text-[#1b3b6f]" />
                      <span className="text-[13px] font-bold text-slate-800">{ms.name}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-[11px] font-medium text-slate-400">
                        Target: {ms.expectedDate}
                      </span>
                      <span className={`rounded-lg px-2 py-0.5 text-[10.5px] font-bold ${pillStyle}`}>
                        {ms.status}
                      </span>
                    </div>
                  </div>
                  <div className="mt-2 flex items-center gap-2.5">
                    <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-100">
                      <div
                        className={`h-full rounded-full transition-all duration-500 ${barColor}`}
                        style={{ width: `${ms.progress}%` }}
                      />
                    </div>
                    <span className="w-9 text-right text-[11.5px] font-extrabold text-slate-700">
                      {ms.progress}%
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 3.D, 3.E, 3.F: Material Overview + Workforce Overview + Weather & Site Conditions */}
      <section className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* 3.D: Material Overview */}
        <div className="bw-glass-card flex flex-col justify-between rounded-[24px] p-5 lg:col-span-5">
          <div>
            <div className="mb-3 flex items-center justify-between gap-2">
              <div>
                <h3 className="font-display text-[16px] font-bold text-slate-800">
                  Material Overview
                </h3>
                <p className="text-xs font-medium text-slate-500">
                  Live inventory, valuation &amp; consumption summary
                </p>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => navigate("/materials")}
                  className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-bold text-slate-700 transition hover:bg-slate-50"
                >
                  Open Module <ArrowRight className="h-3 w-3" />
                </button>
                <button
                  type="button"
                  onClick={() => onOpenModal("addMaterial")}
                  className="inline-flex items-center gap-1 rounded-xl bg-blue-50 px-2.5 py-1.5 text-[11.5px] font-bold text-[#1b3b6f] transition hover:bg-blue-100"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Restock
                </button>
              </div>
            </div>

            {/* Integrated Material KPI Summary Strip */}
            <div className="mb-3 grid grid-cols-4 gap-2 text-center">
              <div className="rounded-xl bg-blue-50/80 p-2">
                <div className="font-display text-sm font-extrabold text-[#1b3b6f]">
                  {materialKpis.totalMaterials}
                </div>
                <div className="text-[10px] font-bold text-slate-500">Items</div>
              </div>
              <div className="rounded-xl bg-emerald-50/80 p-2">
                <div className="font-display text-sm font-extrabold text-emerald-700">
                  {formatCompactINR(materialKpis.totalInventoryValue)}
                </div>
                <div className="text-[10px] font-bold text-slate-500">Stock Value</div>
              </div>
              <div className="rounded-xl bg-rose-50/80 p-2">
                <div className="font-display text-sm font-extrabold text-rose-700">
                  {materialKpis.lowStockCount + materialKpis.outOfStockCount}
                </div>
                <div className="text-[10px] font-bold text-slate-500">Low / Out</div>
              </div>
              <div className="rounded-xl bg-amber-50/80 p-2">
                <div className="font-display text-sm font-extrabold text-amber-800">
                  {materialKpis.totalConsumedCount}
                </div>
                <div className="text-[10px] font-bold text-slate-500">Used Units</div>
              </div>
            </div>

            <div className="flex flex-col gap-2">
              {[...materials]
                .sort((a, b) => getMaterialStockStatus(b).level - getMaterialStockStatus(a).level)
                .slice(0, 4)
                .map((mat) => {
                  const pct = Math.min(100, Math.round((mat.stock / Math.max(1, mat.maxCapacity)) * 100));
                  const st = getMaterialStockStatus(mat);
                  const isLow = st.level > 0;
                  return (
                    <div
                      key={mat.id}
                      onClick={() => navigate("/materials?tab=inventory")}
                      className={`cursor-pointer rounded-2xl border p-2.5 transition hover:shadow-xs ${
                        isLow
                          ? "border-rose-200 bg-rose-50/70"
                          : "border-slate-100 bg-white/85"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="truncate text-[12.5px] font-bold text-slate-800">
                              {mat.name}
                            </span>
                            {isLow && (
                              <span className="inline-flex items-center gap-1 rounded-md bg-rose-100 px-1.5 py-0.5 text-[10px] font-bold text-rose-700">
                                <AlertTriangle className="h-2.5 w-2.5" />
                                {st.label}
                              </span>
                            )}
                          </div>
                          <div className="text-[10.5px] font-medium text-slate-400">
                            {mat.supplier} &bull; {mat.projectName}
                          </div>
                        </div>
                        <div className="text-right">
                          <div className="font-display text-[13px] font-extrabold text-slate-900">
                            {mat.stock.toLocaleString()} {mat.unit}
                          </div>
                          <div className="text-[10px] font-medium text-slate-400">
                            {pct}% capacity
                          </div>
                        </div>
                      </div>
                      <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-200/70">
                        <div
                          className={`h-full rounded-full ${
                            isLow ? "bg-rose-500" : pct < 45 ? "bg-amber-500" : "bg-blue-600"
                          }`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
            </div>
          </div>

          {/* Recent Material Transactions Mini-Feed */}
          <div className="mt-3 border-t border-slate-100 pt-2.5">
            <div className="mb-1.5 flex items-center justify-between text-[11px] font-bold text-slate-500">
              <span>Recent Material Transactions</span>
              <button
                type="button"
                onClick={() => navigate("/materials?tab=movements")}
                className="text-blue-600 hover:text-blue-800"
              >
                Full Ledger &rarr;
              </button>
            </div>
            <div className="flex flex-col gap-1">
              {materialTransactions.slice(0, 2).map((txn) => (
                <div
                  key={txn.id}
                  className="flex items-center justify-between rounded-xl bg-slate-50/90 px-2.5 py-1.5 text-[11px]"
                >
                  <span className="truncate font-semibold text-slate-700">
                    <span
                      className={`mr-1.5 font-bold ${
                        txn.type === "Inward"
                          ? "text-emerald-700"
                          : txn.type === "Outward"
                          ? "text-amber-700"
                          : "text-sky-700"
                      }`}
                    >
                      [{txn.type}]
                    </span>
                    {txn.materialName} ({txn.type === "Outward" ? "-" : "+"}
                    {txn.quantity} {txn.unit})
                  </span>
                  <span className="ml-2 shrink-0 text-[10px] text-slate-400">{txn.date}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* 3.E: Workforce Overview */}
        <div className="bw-glass-card rounded-[24px] p-5 lg:col-span-4">
          <div className="mb-3 flex items-center justify-between">
            <div>
              <h3 className="font-display text-[16px] font-bold text-slate-800">
                Workforce Overview
              </h3>
              <p className="text-xs font-medium text-slate-500">
                Shift attendance &amp; trade allocation
              </p>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => navigate("/workers")}
                className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-bold text-slate-700 transition hover:bg-slate-50"
              >
                Open Module <ArrowRight className="h-3 w-3" />
              </button>
              <button
                type="button"
                onClick={() => onOpenModal("markAttendance")}
                className="rounded-xl bg-violet-50 px-2.5 py-1.5 text-[11.5px] font-bold text-violet-700 transition hover:bg-violet-100"
              >
                Update
              </button>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2">
            <div className="rounded-2xl bg-slate-50/90 p-2.5 text-center">
              <div className="font-display text-lg font-extrabold text-slate-900">
                {workforce.totalWorkers}
              </div>
              <div className="text-[10.5px] font-bold text-slate-500">Total</div>
            </div>
            <div className="rounded-2xl bg-emerald-50/90 p-2.5 text-center">
              <div className="font-display text-lg font-extrabold text-emerald-700">
                {workforce.presentWorkers}
              </div>
              <div className="text-[10.5px] font-bold text-emerald-600">Present</div>
            </div>
            <div className="rounded-2xl bg-rose-50/90 p-2.5 text-center">
              <div className="font-display text-lg font-extrabold text-rose-700">
                {workforce.absentWorkers}
              </div>
              <div className="text-[10.5px] font-bold text-rose-600">Absent</div>
            </div>
          </div>

          <div className="mt-3 flex items-center justify-between rounded-xl bg-blue-50/70 px-3 py-2">
            <span className="text-xs font-bold text-slate-700">Attendance Rate</span>
            <span className="font-display text-sm font-extrabold text-[#1b3b6f]">
              {kpis.attendancePct}%
            </span>
          </div>

          <div className="mt-3 grid grid-cols-12 items-center gap-2">
            <div className="col-span-5 h-[145px]">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={workforce.distribution}
                    dataKey="count"
                    nameKey="role"
                    innerRadius={34}
                    outerRadius={54}
                    paddingAngle={3}
                  >
                    {workforce.distribution.map((entry) => (
                      <Cell key={entry.role} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{
                      borderRadius: "10px",
                      fontSize: "11px",
                      padding: "4px 8px",
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="col-span-7 flex flex-col gap-1.5">
              {workforce.distribution.map((d) => (
                <div key={d.role} className="flex items-center justify-between text-[11.5px]">
                  <span className="flex items-center gap-1.5 font-semibold text-slate-700">
                    <span
                      className="h-2.5 w-2.5 rounded-full"
                      style={{ backgroundColor: d.color }}
                    />
                    {d.role}
                  </span>
                  <span className="font-bold text-slate-900">
                    {d.present}/{d.count}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* 3.F: Weather & Site Conditions */}
        <div className="bw-glass-card flex flex-col justify-between rounded-[24px] p-5 lg:col-span-3">
          <div>
            <div className="mb-3 flex items-start justify-between gap-2">
              <div className="min-w-0">
                <h3 className="font-display text-[16px] font-bold text-slate-800">
                  Weather &amp; Site
                </h3>
                <p className="truncate text-xs font-medium text-slate-500">
                  {weather.city}
                  {weather.region ? `, ${weather.region}` : ""}
                </p>
                {Number.isFinite(weather.latitude) && Number.isFinite(weather.longitude) && !weather.isDemo && (
                  <p className="text-[10px] font-medium text-slate-400">
                    {weather.latitude.toFixed(2)}°N, {weather.longitude.toFixed(2)}°E
                  </p>
                )}
              </div>
              <span
                className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-extrabold ${
                  weather.isStale
                    ? "bg-orange-100 text-orange-800"
                    : weather.isDemo
                    ? "bg-amber-100 text-amber-800"
                    : "bg-emerald-100 text-emerald-700"
                }`}
              >
                {weather.isStale ? "STALE CACHE" : weather.isDemo ? "SAMPLE DATA" : "LIVE API"}
              </span>
            </div>

            <div className="flex items-center justify-between rounded-2xl bg-gradient-to-br from-sky-50 to-indigo-50/70 p-3.5">
              <div>
                <div className="font-display text-3xl font-extrabold text-slate-900">
                  {weather.temperature}°C
                </div>
                <div className="text-xs font-bold text-slate-600">{weather.condition}</div>
              </div>
              <Sun className="h-11 w-11 text-amber-400" fill="#fbbf24" />
            </div>

            <div className="mt-3 grid grid-cols-2 gap-2 text-xs">
              <div className="flex items-center gap-2 rounded-xl bg-white/85 p-2.5">
                <Droplets className="h-4 w-4 text-sky-500" />
                <div>
                  <div className="text-[10px] font-medium text-slate-400">Humidity</div>
                  <div className="font-bold text-slate-800">{weather.humidity}%</div>
                </div>
              </div>
              <div className="flex items-center gap-2 rounded-xl bg-white/85 p-2.5">
                <Wind className="h-4 w-4 text-teal-500" />
                <div>
                  <div className="text-[10px] font-medium text-slate-400">Wind Speed</div>
                  <div className="font-bold text-slate-800">{weather.windSpeed} km/h</div>
                </div>
              </div>
            </div>

            <div className="mt-2.5 flex items-center gap-2 rounded-xl bg-white/85 p-2.5 text-xs">
              <CloudRain className="h-4 w-4 shrink-0 text-indigo-500" />
              <div>
                <div className="text-[10px] font-medium text-slate-400">Rain / Precipitation</div>
                <div className="font-bold text-slate-800">{weather.rainForecast}</div>
              </div>
            </div>

            {Array.isArray(weather.forecast) && weather.forecast.length > 0 && !weather.isDemo && (
              <div className="mt-2.5 grid grid-cols-3 gap-1.5 text-center">
                {weather.forecast.slice(0, 3).map((day) => (
                  <div
                    key={day.date}
                    className="rounded-xl border border-slate-100 bg-white/80 px-1.5 py-1.5"
                  >
                    <div className="text-[9.5px] font-bold text-slate-500">
                      {new Date(`${day.date}T00:00:00`).toLocaleDateString("en-IN", {
                        weekday: "short",
                      })}
                    </div>
                    <div className="text-xs font-extrabold text-slate-800">
                      {day.tempMax ?? day.avgTemp}°C
                    </div>
                    <div className="truncate text-[9px] text-slate-500">{day.condition}</div>
                  </div>
                ))}
              </div>
            )}

            <div className="mt-2.5 rounded-xl border border-amber-200/70 bg-amber-50/80 p-2.5 text-[11px] font-medium text-amber-900">
              <strong>Advisory:</strong> {weather.alert}
            </div>
            {weatherNote && (
              <p className="mt-1.5 text-[10.5px] font-semibold text-rose-700">{weatherNote}</p>
            )}
            <div className="mt-1.5 flex items-center justify-between text-[10px] font-medium text-slate-400">
              <span>
                {weather.fetchedAt
                  ? `Updated ${new Date(weather.fetchedAt).toLocaleTimeString([], {
                      hour: "2-digit",
                      minute: "2-digit",
                    })}`
                  : "Sample fallback"}
              </span>
              <a
                href="https://open-meteo.com/"
                target="_blank"
                rel="noreferrer"
                className="underline hover:text-slate-600"
              >
                Open-Meteo
              </a>
            </div>
          </div>

          <button
            type="button"
            onClick={() => refreshLiveWeather(undefined, { force: true })}
            disabled={weatherLoading}
            className="mt-3 flex w-full items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white py-2 text-xs font-bold text-[#1b3b6f] shadow-2xs transition hover:bg-blue-50 disabled:opacity-60"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${weatherLoading ? "animate-spin" : ""}`} />
            {weatherLoading ? "Fetching Open-Meteo..." : weatherNote ? "Retry Live Weather" : "Fetch Live Weather"}
          </button>
        </div>
      </section>

      {/* 3.I: Active Projects Table (Search, Sort, Filter, View Details) */}
      <section className="bw-glass-card rounded-[24px] p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="font-display text-[16px] font-bold text-slate-800">
              Active &amp; Portfolio Projects
            </h3>
            <p className="text-xs font-medium text-slate-500">
              Search, filter, and sort all registered BUILDORA construction sites
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-1.5">
              <Search className="h-3.5 w-3.5 text-slate-400" />
              <input
                type="text"
                value={tableSearch}
                onChange={(e) => setTableSearch(e.target.value)}
                placeholder="Filter projects or location..."
                className="w-40 bg-transparent text-xs font-medium text-slate-700 placeholder-slate-400 outline-none sm:w-48"
              />
            </div>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 outline-none"
              aria-label="Filter projects by status"
            >
              <option value="All">All Statuses</option>
              <option value="On Track">On Track</option>
              <option value="Delayed">Delayed</option>
              <option value="Completed">Completed</option>
            </select>

            <button
              type="button"
              onClick={() => onOpenModal("addProject")}
              className="inline-flex items-center gap-1 rounded-xl bg-[#1b3b6f] px-3 py-1.5 text-xs font-bold text-white shadow-xs transition hover:bg-[#234b8e]"
            >
              <Plus className="h-3.5 w-3.5" />
              Add Project
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[680px] border-collapse text-left">
            <thead>
              <tr className="border-b border-slate-200/80 text-[11px] font-bold tracking-wider text-slate-400 uppercase">
                <th className="py-2.5 pr-4">
                  <button
                    type="button"
                    onClick={() => toggleSort("name")}
                    className="inline-flex items-center gap-1 hover:text-slate-700"
                  >
                    Project Name <ArrowUpDown className="h-3 w-3" />
                  </button>
                </th>
                <th className="py-2.5 pr-4">Location</th>
                <th className="py-2.5 pr-4">
                  <button
                    type="button"
                    onClick={() => toggleSort("progress")}
                    className="inline-flex items-center gap-1 hover:text-slate-700"
                  >
                    Progress <ArrowUpDown className="h-3 w-3" />
                  </button>
                </th>
                <th className="py-2.5 pr-4">Status</th>
                <th className="py-2.5 pr-4">
                  <button
                    type="button"
                    onClick={() => toggleSort("expectedCompletion")}
                    className="inline-flex items-center gap-1 hover:text-slate-700"
                  >
                    Expected Completion <ArrowUpDown className="h-3 w-3" />
                  </button>
                </th>
                <th className="py-2.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-[13px]">
              {filteredProjects.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-xs font-semibold text-slate-500">
                    No matching projects found. Clear your search or status filter.
                  </td>
                </tr>
              ) : (
                filteredProjects.map((proj) => {
                  const statusBadge =
                    proj.status === "Completed"
                      ? "bg-emerald-100 text-emerald-700"
                      : proj.status === "Delayed"
                      ? "bg-rose-100 text-rose-700"
                      : "bg-sky-100 text-sky-700";

                  const isSelected = proj.id === selectedProject?.id;

                  return (
                    <tr
                      key={proj.id}
                      onClick={() => setSelectedProjectId(proj.id)}
                      className={`cursor-pointer transition hover:bg-blue-50/50 ${
                        isSelected ? "bg-blue-50/40" : ""
                      }`}
                    >
                      <td className="py-3 pr-4">
                        <div className="flex items-center gap-2.5">
                          <img
                            src={proj.thumbnail || "/assets/hero-site.jpg"}
                            alt={proj.name}
                            className="h-9 w-11 shrink-0 rounded-lg object-cover ring-1 ring-slate-200"
                          />
                          <div>
                            <div className="font-bold text-slate-800">{proj.name}</div>
                            <div className="text-[11px] font-medium text-slate-400">
                              Lead: {proj.siteManager}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 pr-4 text-xs font-semibold text-slate-600">
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="h-3.5 w-3.5 text-slate-400" />
                          {proj.location}
                        </span>
                      </td>
                      <td className="py-3 pr-4">
                        <div className="flex items-center gap-2">
                          <div className="h-2 w-24 overflow-hidden rounded-full bg-slate-100">
                            <div
                              className={`h-full rounded-full ${
                                proj.status === "Delayed"
                                  ? "bg-amber-500"
                                  : proj.status === "Completed"
                                  ? "bg-emerald-500"
                                  : "bg-blue-600"
                              }`}
                              style={{ width: `${proj.progress}%` }}
                            />
                          </div>
                          <span className="text-xs font-extrabold text-slate-800">
                            {proj.progress}%
                          </span>
                        </div>
                      </td>
                      <td className="py-3 pr-4">
                        <span className={`rounded-lg px-2.5 py-1 text-[11px] font-bold ${statusBadge}`}>
                          {proj.status}
                        </span>
                      </td>
                      <td className="py-3 pr-4 text-xs font-semibold text-slate-600">
                        {proj.expectedCompletion}
                      </td>
                      <td className="py-3 text-right">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedProjectId(proj.id);
                            onViewProject(proj);
                          }}
                          className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-[#1b3b6f] shadow-2xs transition hover:border-blue-300 hover:bg-blue-50"
                        >
                          <Eye className="h-3.5 w-3.5" />
                          View Details
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* 3.G & 3.H: Recent Cross-Module Activities + Full Alerts & Notifications */}
      <section className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* 3.G: Recent Activities */}
        <div
          id="recent-activities"
          className="bw-glass-card rounded-[24px] p-5 lg:col-span-6"
        >
          <div className="mb-3.5 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Activity className="h-4 w-4 text-[#1b3b6f]" />
              <h3 className="font-display text-[16px] font-bold text-slate-800">
                Recent Activities Across Modules
              </h3>
            </div>
            <span className="text-[11px] font-bold text-slate-400">
              {recentActivities.length} logs
            </span>
          </div>

          <div className="flex flex-col gap-2.5">
            {recentActivities.slice(0, 6).map((item) => {
              const toneMap = {
                orange: "bg-orange-100 text-orange-700",
                blue: "bg-blue-100 text-blue-700",
                purple: "bg-violet-100 text-violet-700",
                green: "bg-emerald-100 text-emerald-700",
                cyan: "bg-cyan-100 text-cyan-700",
              };
              const Icon =
                item.tone === "orange"
                  ? Compass
                  : item.tone === "blue"
                  ? Package
                  : item.tone === "purple"
                  ? Users
                  : item.tone === "green"
                  ? Droplets
                  : TrendingUp;

              return (
                <div
                  key={item.id}
                  className="flex items-start gap-3 rounded-2xl border border-slate-100 bg-white/85 p-3"
                >
                  <span
                    className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                      toneMap[item.tone] || "bg-slate-100 text-slate-700"
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate text-[13px] font-bold text-slate-800">
                        {item.title}
                      </span>
                      <span className="flex shrink-0 items-center gap-1 text-[10.5px] font-medium text-slate-400">
                        <Clock className="h-3 w-3" />
                        {item.time}
                      </span>
                    </div>
                    <p className="mt-0.5 text-[11.5px] font-medium text-slate-500">
                      {item.detail}
                    </p>
                    <div className="mt-1 text-[10.5px] font-bold text-slate-400">
                      {item.module} &bull; By {item.user}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* 3.H: Alerts & Notifications Feed */}
        <div
          id="alerts-panel"
          className="bw-glass-card rounded-[24px] p-5 lg:col-span-6"
        >
          <div className="mb-3.5 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 text-rose-500" />
              <h3 className="font-display text-[16px] font-bold text-slate-800">
                Alerts &amp; Notifications Center
              </h3>
            </div>
            <span className="rounded-full bg-rose-100 px-2.5 py-0.5 text-[11px] font-bold text-rose-700">
              {alerts.filter((a) => !a.resolved).length} Open
            </span>
          </div>

          <div className="flex flex-col gap-2.5">
            {alerts.map((al) => {
              const badge =
                al.resolved || al.severity === "success"
                  ? "border-emerald-200 bg-emerald-50/75"
                  : al.severity === "critical"
                  ? "border-rose-200 bg-rose-50/80"
                  : "border-amber-200 bg-amber-50/75";

              return (
                <div
                  key={al.id}
                  className={`flex items-center justify-between gap-3 rounded-2xl border p-3 ${badge}`}
                >
                  <div className="flex min-w-0 items-start gap-2.5">
                    {al.resolved || al.severity === "success" ? (
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                    ) : (
                      <AlertTriangle
                        className={`mt-0.5 h-4 w-4 shrink-0 ${
                          al.severity === "critical" ? "text-rose-600" : "text-amber-600"
                        }`}
                      />
                    )}
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="text-[13px] font-bold text-slate-800">{al.title}</span>
                        <span className="rounded-md bg-white/80 px-1.5 py-0.5 text-[10px] font-bold text-slate-600">
                          {al.type}
                        </span>
                      </div>
                      <div className="text-[11.5px] font-medium text-slate-600">
                        {al.description}
                      </div>
                    </div>
                  </div>
                  {!al.resolved ? (
                    <button
                      type="button"
                      onClick={() => resolveAlert(al.id)}
                      className="shrink-0 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-[11.5px] font-bold text-slate-700 shadow-2xs transition hover:border-blue-300 hover:text-[#1b3b6f]"
                    >
                      Resolve
                    </button>
                  ) : (
                    <span className="shrink-0 rounded-xl bg-emerald-100 px-2.5 py-1 text-[11px] font-bold text-emerald-700">
                      Cleared
                    </span>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
}
