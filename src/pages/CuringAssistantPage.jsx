import React, { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import {
  AlertTriangle,
  ArrowRight,
  Calendar,
  CheckCircle2,
  ClipboardList,
  Clock,
  CloudRain,
  Download,
  Droplets,
  FileText,
  Lightbulb,
  MapPin,
  Plus,
  RefreshCw,
  ShieldAlert,
  TrendingUp,
  Wind,
  Zap,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { useBuildWise } from "../context/BuildWiseContext";
import {
  CuringHeroIcon,
  KpiComplianceBadge,
  KpiPourBadge,
  KpiTasksBadge,
  KpiThermometerBadge,
  WeatherConditionIcon,
} from "../components/curing/CuringArtwork";
import {
  ActivityLogModal,
  ConfirmDeletePourModal,
  PourDetailModal,
  PourFormModal,
  ScheduleGeneratorModal,
  WeatherDetailsModal,
} from "../components/curing/CuringModals";
import {
  ActivePoursTableSection,
  ActivityLogSection,
  ReportsAndAlertsSection,
  ScheduleManagerSection,
} from "../components/curing/CuringSubModules";
import {
  computeCuringMetrics,
  computePourProgress,
  exportRowsToCsv,
} from "../utils/curingHelpers";
import { getLocalDateStr } from "../utils/workerHelpers";

const CURING_TABS = [
  { id: "overview", label: "Overview" },
  { id: "schedules", label: "Pours & Schedules" },
  { id: "logs", label: "Activity Log" },
  { id: "reports", label: "Reports & Alerts" },
];

export default function CuringAssistantPage() {
  const {
    projects,
    selectedProject,
    selectedProjectId,
    setSelectedProjectId,
    curingPours,
    curingSchedules,
    curingTasks,
    curingActivityLogs,
    curingAlerts,
    curingLastUpdated,
    weather,
    weatherLoading,
    weatherNote,
    weatherError,
    refreshLiveWeather,
    deleteCuringPour,
    resolveCuringAlert,
    showToast,
  } = useBuildWise();

  const [searchParams, setSearchParams] = useSearchParams();
  const paramTab = searchParams.get("tab") || "overview";

  const [activeTab, setActiveTab] = useState(
    CURING_TABS.some((t) => t.id === paramTab) ? paramTab : "overview"
  );
  const [projectScope, setProjectScope] = useState(selectedProjectId || "ALL");

  // Chart filters
  const [dateRange, setDateRange] = useState("14d");
  const [elementFilter, setElementFilter] = useState("ALL");
  const [chartView, setChartView] = useState("trend"); // trend | element | project

  // Modals
  const [pourForm, setPourForm] = useState({ open: false, editing: null });
  const [viewingPour, setViewingPour] = useState(null);
  const [deletingPour, setDeletingPour] = useState(null);
  const [scheduleModal, setScheduleModal] = useState({ open: false, initialPour: null });
  const [activityModal, setActivityModal] = useState({
    open: false,
    initialPour: null,
    initialTask: null,
    editingLog: null,
  });
  const [weatherModalOpen, setWeatherModalOpen] = useState(false);

  // Sync with global project selection in Header / HeroSection
  useEffect(() => {
    if (selectedProjectId) {
      setProjectScope(selectedProjectId);
      setElementFilter("ALL");
    }
  }, [selectedProjectId]);

  useEffect(() => {
    const t = searchParams.get("tab") || "overview";
    if (CURING_TABS.some((item) => item.id === t) && t !== activeTab) {
      setActiveTab(t);
    }
  }, [searchParams, activeTab]);

  const switchTab = (tabId) => {
    setActiveTab(tabId);
    if (tabId === "overview") setSearchParams({});
    else setSearchParams({ tab: tabId });
  };

  const handleProjectScopeChange = (val) => {
    setProjectScope(val);
    setElementFilter("ALL");
    if (val !== "ALL") {
      setSelectedProjectId(val);
    }
  };

  // Project-scoped datasets
  const scopedPours = useMemo(
    () =>
      projectScope === "ALL"
        ? curingPours
        : curingPours.filter((p) => p.projectId === projectScope),
    [curingPours, projectScope]
  );

  const scopedSchedules = useMemo(
    () =>
      projectScope === "ALL"
        ? curingSchedules
        : curingSchedules.filter((s) => s.projectId === projectScope),
    [curingSchedules, projectScope]
  );

  const scopedTasks = useMemo(
    () =>
      projectScope === "ALL"
        ? curingTasks
        : curingTasks.filter((t) => t.projectId === projectScope),
    [curingTasks, projectScope]
  );

  const scopedLogs = useMemo(
    () =>
      projectScope === "ALL"
        ? curingActivityLogs
        : curingActivityLogs.filter((l) => l.projectId === projectScope),
    [curingActivityLogs, projectScope]
  );

  const metrics = useMemo(
    () =>
      computeCuringMetrics({
        pours: scopedPours,
        schedules: scopedSchedules,
        tasks: scopedTasks,
        logs: scopedLogs,
        projects,
        dateRange,
        elementFilter,
      }),
    [scopedPours, scopedSchedules, scopedTasks, scopedLogs, projects, dateRange, elementFilter]
  );

  // Also compute all-projects metrics when viewing project-wise chart
  const allProjectsMetrics = useMemo(
    () =>
      computeCuringMetrics({
        pours: curingPours,
        schedules: curingSchedules,
        tasks: curingTasks,
        logs: curingActivityLogs,
        projects,
        dateRange,
        elementFilter: "ALL",
      }),
    [curingPours, curingSchedules, curingTasks, curingActivityLogs, projects, dateRange]
  );

  // Today's Curing Log table rows (merge today's scheduled tasks with today's unlinked logs)
  const todayStr = getLocalDateStr();
  const todaysCuringRows = useMemo(() => {
    const logByTaskId = new Map();
    scopedLogs.forEach((l) => {
      if (l.taskId) logByTaskId.set(l.taskId, l);
    });

    const rows = scopedTasks
      .filter((t) => t.plannedDate === todayStr)
      .map((t) => {
        const linkedLog = logByTaskId.get(t.id) || (t.logId ? scopedLogs.find((l) => l.id === t.logId) : null);
        return {
          id: t.id,
          shift: t.shift,
          shiftLabel: t.shiftLabel || t.shift,
          elementName: t.elementName,
          method: linkedLog?.method || t.method,
          status: linkedLog?.status || t.status,
          remarks: linkedLog?.remarks || "Scheduled check",
          task: t,
          log: linkedLog,
        };
      });

    // Include any manual logs recorded today without a matching scheduled task
    const existingTaskIds = new Set(rows.map((r) => r.id));
    scopedLogs
      .filter((l) => l.date === todayStr && (!l.taskId || !existingTaskIds.has(l.taskId)))
      .forEach((l) => {
        rows.push({
          id: l.id,
          shift: l.shift,
          shiftLabel: `${l.shift} (${l.time})`,
          elementName: l.elementName,
          method: l.method,
          status: l.status,
          remarks: l.remarks || "Logged",
          task: null,
          log: l,
        });
      });

    const shiftOrder = { Morning: 1, Midday: 2, Evening: 3 };
    return rows.sort((a, b) => (shiftOrder[a.shift] || 9) - (shiftOrder[b.shift] || 9));
  }, [scopedTasks, scopedLogs, todayStr]);

  const scopedAlerts = useMemo(
    () =>
      projectScope === "ALL"
        ? curingAlerts
        : curingAlerts.filter(
            (a) => !a.relatedProjectId || a.relatedProjectId === projectScope
          ),
    [curingAlerts, projectScope]
  );

  const activeAlerts = useMemo(
    () => scopedAlerts.filter((a) => !a.resolved),
    [scopedAlerts]
  );

  // Weather active banner status
  const weatherAlertTag = useMemo(() => {
    const cond = String(weather.condition || "").toLowerCase();
    const rain = Number(weather.precipitation) > 0 || cond.includes("rain") || cond.includes("drizzle") || cond.includes("shower");
    if (rain) return { label: "Rain Alert Active", tone: "rose" };
    if (Number(weather.temperature) >= 35) return { label: "Heat Advisory Active", tone: "amber" };
    if (Number(weather.temperature) <= 5) return { label: "Cold Protection Active", tone: "sky" };
    return null;
  }, [weather]);

  const lastUpdatedLabel = useMemo(() => {
    try {
      return new Date(curingLastUpdated).toLocaleTimeString("en-GB", {
        hour: "2-digit",
        minute: "2-digit",
      });
    } catch {
      return "Just now";
    }
  }, [curingLastUpdated]);

  // Circular gauge SVG values
  const gaugeRadius = 46;
  const gaugeCirc = 2 * Math.PI * gaugeRadius;
  const gaugeOffset = gaugeCirc - (metrics.overallCompletionPct / 100) * gaugeCirc;

  const handleQuickExportReport = () => {
    if (metrics.elementProgressList.length === 0) {
      showToast("No concrete pours match the current project filter to export.", "warning");
      return;
    }
    const headers = [
      "Pour ID",
      "Project",
      "Element",
      "Grade",
      "Location",
      "Method",
      "Overall Progress (%)",
      "Due Compliance (%)",
      "Completed Cycles",
      "Total Cycles",
      "Status",
    ];
    const rows = metrics.elementProgressList.map((el) => [
      el.pourId,
      el.projectName,
      el.elementName,
      el.grade,
      el.location,
      el.method,
      el.pct,
      el.dueCompliancePct !== null ? el.dueCompliancePct : "N/A",
      el.completedCount,
      el.totalCount,
      el.status,
    ]);
    exportRowsToCsv(`buildwise-curing-summary-${getLocalDateStr()}.csv`, headers, rows);
    showToast(`Exported curing summary report (${rows.length} element(s)) to CSV.`);
  };

  return (
    <div className="mt-3 flex flex-col gap-4 pb-8">
      {/* =====================================================================
          A. HERO HEADER CARD (FOREST-EMERALD THEME + PROJECT & WEATHER CONTEXT)
          ===================================================================== */}
      <section className="bw-glass-card relative overflow-hidden rounded-[24px] px-5 py-4 sm:px-6 sm:py-5">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 right-0 hidden w-[48%] overflow-hidden md:block"
        >
          <img
            src="/assets/hero-site.jpg"
            alt=""
            className="h-full w-full object-cover object-right opacity-45"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#f8fbf9] via-[#f8fbf9]/88 to-[#f8fbf9]/45" />
        </div>

        <div className="relative z-10 flex flex-col justify-between gap-3.5 xl:flex-row xl:items-center">
          <div className="flex items-start gap-3.5 sm:items-center">
            <CuringHeroIcon />
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="font-display text-2xl font-extrabold tracking-tight text-slate-900 sm:text-[26px]">
                  Curing Assistant
                </h1>
                <select
                  value={projectScope}
                  onChange={(e) => handleProjectScopeChange(e.target.value)}
                  aria-label="Filter Curing Assistant by Project"
                  className="rounded-xl border border-emerald-200 bg-white/95 px-3 py-1 text-xs font-bold text-emerald-900 shadow-2xs outline-none focus:border-emerald-500"
                >
                  <option value="ALL">All Projects ({projects.length} Sites)</option>
                  {projects.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
                <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200/80 bg-emerald-50/90 px-2.5 py-0.5 text-[10.5px] font-bold text-emerald-800">
                  <Clock className="h-3 w-3" />
                  Updated {lastUpdatedLabel}
                </span>
              </div>
              <p className="mt-0.5 text-xs font-medium text-slate-600 sm:text-[13.5px]">
                Monitor, manage and ensure proper curing for long-lasting concrete.
                {projectScope !== "ALL" && selectedProject
                  ? ` • Site: ${selectedProject.name} (${selectedProject.location})`
                  : " • Portfolio-wide curing telemetry"}
              </p>
            </div>
          </div>

          {/* Section Navigation Tabs */}
          <nav
            aria-label="Curing Assistant Sections"
            className="no-print flex flex-wrap items-center gap-1 rounded-2xl border border-emerald-100 bg-white/90 p-1.5 shadow-xs backdrop-blur-md"
          >
            {CURING_TABS.map((tab) => {
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => switchTab(tab.id)}
                  className={`rounded-xl px-3.5 py-1.5 text-xs font-bold transition ${
                    isActive
                      ? "bg-[#0c4a38] text-white shadow-xs"
                      : "text-slate-600 hover:bg-emerald-50 hover:text-emerald-900"
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </nav>
        </div>
      </section>

      {activeTab === "overview" && (
        <>
          {/* =================================================================
              B. FOUR FUNCTIONAL KPI CARDS
              ================================================================= */}
          <section
            aria-label="Curing Key Performance Indicators"
            className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 xl:grid-cols-4"
          >
            {/* 1. Active Pours */}
            <div className="bw-glass-card flex items-center gap-3.5 rounded-[20px] bg-gradient-to-br from-white via-white to-sky-50/70 p-4">
              <KpiPourBadge />
              <div className="min-w-0 flex-1">
                <div className="text-xs font-bold text-slate-500">Active Pours</div>
                <div className="font-display text-2xl font-extrabold text-slate-900">
                  {metrics.activePoursCount}
                </div>
                <div className="mt-0.5 text-[11px] font-semibold">
                  {metrics.activePoursDelta !== null ? (
                    <span
                      className={
                        metrics.activePoursDelta >= 0 ? "text-emerald-700" : "text-amber-700"
                      }
                    >
                      {metrics.activePoursDelta >= 0 ? "↑" : "↓"}{" "}
                      {Math.abs(metrics.activePoursDelta)} vs prior 7 days
                    </span>
                  ) : (
                    <span className="text-slate-500">
                      {metrics.totalPoursCount} total pour(s) in scope
                    </span>
                  )}
                </div>
              </div>
            </div>

            {/* 2. Curing Compliance */}
            <div className="bw-glass-card flex items-center gap-3.5 rounded-[20px] bg-gradient-to-br from-white via-emerald-50/50 to-emerald-100/45 p-4">
              <KpiComplianceBadge />
              <div className="min-w-0 flex-1">
                <div className="text-xs font-bold text-slate-500">Curing Compliance</div>
                <div className="font-display text-2xl font-extrabold text-slate-900">
                  {metrics.compliancePct !== null ? `${metrics.compliancePct}%` : "—"}
                </div>
                <div className="mt-0.5 text-[11px] font-semibold">
                  {metrics.complianceDelta !== null ? (
                    <span
                      className={
                        metrics.complianceDelta >= 0 ? "text-emerald-700" : "text-rose-700"
                      }
                    >
                      {metrics.complianceDelta >= 0 ? "↑" : "↓"}{" "}
                      {Math.abs(metrics.complianceDelta)}% vs prior week
                    </span>
                  ) : (
                    <span className="text-emerald-800">
                      {metrics.completedTasksCount}/{metrics.evaluatedTasksCount} due checks
                      completed
                    </span>
                  )}
                </div>
              </div>
            </div>

            {/* 3. Today's Tasks */}
            <div className="bw-glass-card flex items-center gap-3.5 rounded-[20px] bg-gradient-to-br from-white via-amber-50/45 to-orange-50/55 p-4">
              <KpiTasksBadge />
              <div className="min-w-0 flex-1">
                <div className="text-xs font-bold text-slate-500">Today&apos;s Tasks</div>
                <div className="font-display text-2xl font-extrabold text-slate-900">
                  {metrics.todayTasks.total}
                </div>
                <div className="mt-0.5 flex flex-wrap items-center gap-2 text-[11px] font-bold">
                  <span className="flex items-center gap-1 text-emerald-700">
                    <span className="h-2 w-2 rounded-full bg-emerald-500" />
                    {metrics.todayTasks.completed} Completed
                  </span>
                  <span className="flex items-center gap-1 text-amber-700">
                    <span className="h-2 w-2 rounded-full bg-amber-500" />
                    {metrics.todayTasks.pending} Pending
                  </span>
                  {metrics.todayTasks.missed > 0 && (
                    <span className="flex items-center gap-1 text-rose-700">
                      <span className="h-2 w-2 rounded-full bg-rose-400" />
                      {metrics.todayTasks.missed} Missed
                    </span>
                  )}
                  {(metrics.todayTasks.overdue > 0 || metrics.todayTasks.totalOverdueAllDays > 0) && (
                    <span className="flex items-center gap-1 text-rose-700">
                      <span className="h-2 w-2 rounded-full bg-rose-500" />
                      {metrics.todayTasks.totalOverdueAllDays} Overdue
                    </span>
                  )}
                </div>
              </div>
            </div>

            {/* 4. Average Temperature */}
            <div className="bw-glass-card flex items-center gap-3.5 rounded-[20px] bg-gradient-to-br from-white via-sky-50/50 to-indigo-50/55 p-4">
              <KpiThermometerBadge />
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-1">
                  <span className="text-xs font-bold text-slate-500">Average Temperature</span>
                  <span
                    className={`rounded px-1.5 py-0.5 text-[9.5px] font-extrabold ${
                      weather.isDemo
                        ? "bg-amber-100 text-amber-800"
                        : "bg-emerald-100 text-emerald-800"
                    }`}
                  >
                    {weather.isDemo ? "SAMPLE" : "LIVE"}
                  </span>
                </div>
                <div className="font-display text-2xl font-extrabold text-slate-900">
                  {Number.isFinite(Number(weather.temperature))
                    ? `${weather.temperature}°C`
                    : "N/A"}
                </div>
                <div className="mt-0.5 truncate text-[11px] font-semibold text-slate-600">
                  {weather.condition} &bull; {weather.city}
                </div>
              </div>
            </div>
          </section>

          {/* =================================================================
              C & D. CURING PROGRESS CHART (LEFT) + SITE WEATHER (RIGHT)
              ================================================================= */}
          <section className="grid grid-cols-1 gap-4 xl:grid-cols-12">
            {/* C. Curing Progress Card */}
            <div className="bw-glass-card flex flex-col justify-between rounded-[22px] p-5 xl:col-span-7">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <TrendingUp className="h-4 w-4 text-emerald-700" />
                  <h2 className="font-display text-base font-bold text-slate-900">
                    Curing Progress
                  </h2>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  <select
                    value={dateRange}
                    onChange={(e) => setDateRange(e.target.value)}
                    aria-label="Filter progress date range"
                    className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-[11px] font-bold text-slate-700 outline-none"
                  >
                    <option value="7d">Last 7 Days</option>
                    <option value="14d">14 Days</option>
                    <option value="28d">28 Days</option>
                    <option value="all">All Dates</option>
                  </select>

                  <select
                    value={elementFilter}
                    onChange={(e) => setElementFilter(e.target.value)}
                    aria-label="Filter progress by concrete element"
                    className="max-w-[140px] rounded-lg border border-slate-200 bg-white px-2 py-1 text-[11px] font-bold text-slate-700 outline-none"
                  >
                    <option value="ALL">All Elements</option>
                    {scopedPours.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.elementName}
                      </option>
                    ))}
                  </select>

                  <div className="flex rounded-lg border border-slate-200 bg-white p-0.5 text-[10.5px] font-bold">
                    {[
                      { id: "trend", label: "Daily" },
                      { id: "element", label: "Elements" },
                      { id: "project", label: "Projects" },
                    ].map((v) => (
                      <button
                        key={v.id}
                        type="button"
                        onClick={() => setChartView(v.id)}
                        className={`rounded-md px-2 py-0.5 transition ${
                          chartView === v.id
                            ? "bg-emerald-700 text-white"
                            : "text-slate-600 hover:text-slate-900"
                        }`}
                      >
                        {v.label}
                      </button>
                    ))}
                  </div>

                  <button
                    type="button"
                    onClick={() => switchTab("schedules")}
                    className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50/80 px-2.5 py-1 text-[11px] font-bold text-emerald-800 hover:bg-emerald-100"
                  >
                    View Details <ArrowRight className="h-3 w-3" />
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 items-center gap-4 md:grid-cols-12">
                {/* Circular Overall Progress Ring */}
                <div className="flex flex-col items-center justify-center rounded-2xl bg-slate-50/70 p-4 md:col-span-4">
                  <div className="relative flex h-32 w-32 items-center justify-center">
                    <svg className="h-32 w-32 -rotate-90" viewBox="0 0 112 112">
                      <circle
                        cx="56"
                        cy="56"
                        r={gaugeRadius}
                        stroke="#e2e8f0"
                        strokeWidth="11"
                        fill="none"
                      />
                      <circle
                        cx="56"
                        cy="56"
                        r={gaugeRadius}
                        stroke="#059669"
                        strokeWidth="11"
                        strokeLinecap="round"
                        fill="none"
                        strokeDasharray={gaugeCirc}
                        strokeDashoffset={gaugeOffset}
                      />
                    </svg>
                    <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                      <span className="font-display text-2xl font-extrabold text-slate-900">
                        {metrics.overallCompletionPct}%
                      </span>
                      <span className="text-[10.5px] font-bold text-slate-500">
                        Overall
                        <br />
                        Progress
                      </span>
                    </div>
                  </div>
                  <div className="mt-2 text-center text-[11px] font-semibold text-slate-500">
                    {metrics.totalCompletedTasksCount} of {scopedTasks.length} total schedule checks
                  </div>
                  <div className="mt-0.5 text-center text-[10.5px] font-bold text-emerald-700">
                    Due Compliance:{" "}
                    {metrics.compliancePct !== null ? `${metrics.compliancePct}%` : "Pending start"}
                  </div>
                </div>

                {/* Recharts Visualization */}
                <div className="h-[220px] w-full md:col-span-8">
                  {chartView === "trend" && (
                    metrics.dailyProgressSeries.length === 0 ? (
                      <div className="flex h-full items-center justify-center rounded-2xl border border-dashed border-slate-200 text-xs font-semibold text-slate-500">
                        No scheduled curing tasks yet in this filter. Generate a curing schedule to
                        track Planned vs Actual progress.
                      </div>
                    ) : (
                      <ResponsiveContainer width="100%" height="100%">
                        <LineChart
                          data={metrics.dailyProgressSeries}
                          margin={{ top: 10, right: 16, left: -12, bottom: 0 }}
                        >
                          <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                          <XAxis
                            dataKey="label"
                            tick={{ fontSize: 11, fill: "#64748b", fontWeight: 600 }}
                          />
                          <YAxis
                            domain={[0, 100]}
                            tickFormatter={(v) => `${v}%`}
                            tick={{ fontSize: 11, fill: "#64748b", fontWeight: 600 }}
                          />
                          <Tooltip
                            formatter={(val, name) => [`${val}%`, name]}
                            contentStyle={{
                              borderRadius: "12px",
                              border: "1px solid #e2e8f0",
                              fontSize: "11.5px",
                            }}
                          />
                          <Legend wrapperStyle={{ fontSize: "11.5px", fontWeight: 700 }} />
                          <Line
                            type="monotone"
                            dataKey="planned"
                            name="Planned"
                            stroke="#0284c7"
                            strokeWidth={2.5}
                            dot={{ r: 3.5 }}
                          />
                          <Line
                            type="monotone"
                            dataKey="actual"
                            name="Actual"
                            stroke="#059669"
                            strokeWidth={2.5}
                            dot={{ r: 3.5 }}
                          />
                        </LineChart>
                      </ResponsiveContainer>
                    )
                  )}

                  {chartView === "element" && (
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart
                        data={metrics.elementProgressList}
                        margin={{ top: 10, right: 12, left: -12, bottom: 0 }}
                      >
                        <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                        <XAxis
                          dataKey="elementName"
                          tick={{ fontSize: 10.5, fill: "#64748b", fontWeight: 600 }}
                        />
                        <YAxis
                          domain={[0, 100]}
                          tickFormatter={(v) => `${v}%`}
                          tick={{ fontSize: 11, fill: "#64748b" }}
                        />
                        <Tooltip
                          formatter={(val) => [`${val}%`, "Completion"]}
                          contentStyle={{ borderRadius: "12px", fontSize: "11.5px" }}
                        />
                        <Bar dataKey="pct" name="Curing Completion %" fill="#059669" radius={[6, 6, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  )}

                  {chartView === "project" && (
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart
                        data={allProjectsMetrics.projectProgressList}
                        margin={{ top: 10, right: 12, left: -12, bottom: 0 }}
                      >
                        <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                        <XAxis
                          dataKey="shortName"
                          tick={{ fontSize: 10.5, fill: "#64748b", fontWeight: 600 }}
                        />
                        <YAxis
                          domain={[0, 100]}
                          tickFormatter={(v) => `${v}%`}
                          tick={{ fontSize: 11, fill: "#64748b" }}
                        />
                        <Tooltip
                          formatter={(val) => [`${val}%`, "Progress"]}
                          contentStyle={{ borderRadius: "12px", fontSize: "11.5px" }}
                        />
                        <Bar dataKey="progressPct" name="Project Curing %" fill="#0c4a38" radius={[6, 6, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  )}
                </div>
              </div>
            </div>

            {/* D. Site Weather Card */}
            <div className="bw-glass-card flex flex-col justify-between rounded-[22px] p-5 xl:col-span-5">
              <div>
                <div className="mb-3 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <CloudRain className="h-4 w-4 text-sky-700" />
                    <h2 className="font-display text-base font-bold text-slate-900">
                      Site Weather
                    </h2>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-extrabold ${
                        weather.isStale
                          ? "bg-orange-100 text-orange-800"
                          : weather.isDemo
                          ? "bg-amber-100 text-amber-800"
                          : "bg-emerald-100 text-emerald-700"
                      }`}
                    >
                      {weather.isStale
                        ? "STALE CACHE"
                        : weather.isDemo
                        ? "SAMPLE DATA"
                        : "LIVE OPEN-METEO"}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => refreshLiveWeather(undefined, { force: true })}
                    disabled={weatherLoading}
                    className="no-print inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-bold text-emerald-800 transition hover:bg-emerald-50 disabled:opacity-60"
                  >
                    <RefreshCw className={`h-3 w-3 ${weatherLoading ? "animate-spin" : ""}`} />
                    {weatherLoading
                      ? "Refreshing..."
                      : weatherError
                      ? "Retry Weather"
                      : "Refresh Weather"}
                  </button>
                </div>

                {/* Main Weather Display */}
                <div className="grid grid-cols-12 items-center gap-3 rounded-2xl bg-gradient-to-br from-sky-50/90 to-slate-50 p-3.5">
                  <div className="col-span-6 flex items-center gap-3">
                    <WeatherConditionIcon condition={weather.condition} className="h-12 w-12 shrink-0" />
                    <div className="min-w-0">
                      <div className="font-display text-3xl font-extrabold text-slate-900">
                        {weather.temperature}°C
                      </div>
                      <div className="text-xs font-bold text-slate-600">{weather.condition}</div>
                      <div className="flex items-center gap-1 truncate text-[10.5px] font-medium text-slate-500">
                        <MapPin className="h-3 w-3 shrink-0" />
                        <span className="truncate">
                          {weather.city}
                          {weather.region ? `, ${weather.region}` : ""}
                        </span>
                      </div>
                      {Number.isFinite(weather.latitude) &&
                        Number.isFinite(weather.longitude) &&
                        !weather.isDemo && (
                          <div className="text-[9.5px] font-medium text-slate-400">
                            {weather.latitude.toFixed(2)}°N, {weather.longitude.toFixed(2)}°E
                          </div>
                        )}
                    </div>
                  </div>

                  <div className="col-span-6 flex flex-col gap-1.5 text-xs">
                    <div className="flex items-center justify-between rounded-lg bg-white/85 px-2.5 py-1">
                      <span className="flex items-center gap-1 text-slate-500">
                        <Droplets className="h-3.5 w-3.5 text-sky-500" /> Humidity
                      </span>
                      <strong className="text-slate-800">{weather.humidity}%</strong>
                    </div>
                    <div className="flex items-center justify-between rounded-lg bg-white/85 px-2.5 py-1">
                      <span className="flex items-center gap-1 text-slate-500">
                        <Wind className="h-3.5 w-3.5 text-teal-600" /> Wind Speed
                      </span>
                      <strong className="text-slate-800">{weather.windSpeed} km/h</strong>
                    </div>
                    <div className="flex items-center justify-between rounded-lg bg-white/85 px-2.5 py-1">
                      <span className="flex items-center gap-1 text-slate-500">
                        <CloudRain className="h-3.5 w-3.5 text-indigo-500" /> Rain
                      </span>
                      <strong className="text-slate-800">{weather.rainForecast}</strong>
                    </div>
                    {weatherAlertTag && (
                      <div className="flex items-center justify-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2 py-1 text-[11px] font-bold text-rose-700">
                        <ShieldAlert className="h-3.5 w-3.5" />
                        {weatherAlertTag.label}
                      </div>
                    )}
                  </div>
                </div>

                {/* Short-Term Forecast */}
                <div className="mt-3">
                  {Array.isArray(weather.forecast) && weather.forecast.length > 0 && !weather.isDemo ? (
                    <div className="grid grid-cols-3 gap-2">
                      {weather.forecast.map((f) => (
                        <div
                          key={f.date}
                          className="flex flex-col items-center rounded-xl border border-slate-100 bg-white/90 px-2 py-2 text-center"
                        >
                          <div className="text-[10.5px] font-bold text-slate-500">
                            {new Date(`${f.date}T00:00:00`).toLocaleDateString("en-GB", {
                              weekday: "short",
                              day: "2-digit",
                              month: "short",
                            })}
                          </div>
                          <WeatherConditionIcon condition={f.condition} className="my-1 h-5 w-5" />
                          <div className="text-xs font-extrabold text-slate-800">
                            {f.avgTemp ?? f.tempMax}°C
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50/70 px-3 py-2 text-[11px] font-medium text-slate-500">
                      {weatherError || weatherNote
                        ? weatherNote || weatherError
                        : "Sample weather active. Click Refresh Weather to load live Open-Meteo conditions & 3-day forecast."}
                    </div>
                  )}
                </div>
              </div>

              <div className="mt-3 rounded-xl border border-emerald-200/70 bg-emerald-50/70 px-3 py-2 text-[11px] font-medium text-emerald-950">
                <strong>Advisory:</strong> {weather.alert}{" "}
                <span className="text-slate-500">
                  (Informational only — apply engineering judgment.)
                </span>
              </div>
              <div className="mt-1.5 flex items-center justify-between text-[10px] font-medium text-slate-400">
                <span>
                  {weather.fetchedAt
                    ? `Last updated: ${new Date(weather.fetchedAt).toLocaleTimeString([], {
                        hour: "2-digit",
                        minute: "2-digit",
                      })}`
                    : "Sample weather fallback active"}
                </span>
                <a
                  href="https://open-meteo.com/"
                  target="_blank"
                  rel="noreferrer"
                  className="underline hover:text-slate-600"
                >
                  Weather data by Open-Meteo
                </a>
              </div>
            </div>
          </section>

          {/* =================================================================
              E. BOTTOM 3-COLUMN GRID: TODAY'S LOG + ACTIVE POURS + ALERTS
              ================================================================= */}
          <section className="grid grid-cols-1 gap-4 lg:grid-cols-12">
            {/* Today's Curing Log */}
            <div className="bw-glass-card flex flex-col justify-between rounded-[22px] p-4 lg:col-span-4">
              <div>
                <div className="mb-3 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <ClipboardList className="h-4 w-4 text-emerald-800" />
                    <h3 className="font-display text-[15px] font-bold text-slate-900">
                      Today&apos;s Curing Log
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => switchTab("logs")}
                    className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700 hover:text-emerald-900"
                  >
                    View All <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>

                {todaysCuringRows.length === 0 ? (
                  <div className="rounded-2xl border border-dashed border-slate-200 py-8 text-center text-xs font-semibold text-slate-500">
                    No curing checks scheduled for today in this project scope.
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead>
                        <tr className="border-b border-slate-100 text-[10.5px] font-bold text-slate-400">
                          <th className="pb-2 pr-2">Time</th>
                          <th className="pb-2 pr-2">Activity</th>
                          <th className="pb-2 pr-2">Status</th>
                          <th className="pb-2">Remarks</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {todaysCuringRows.slice(0, 4).map((row) => (
                          <tr key={row.id}>
                            <td className="py-2.5 pr-2">
                              <div className="font-bold text-slate-800">{row.shift}</div>
                              <div className="text-[10px] text-slate-400">
                                {row.elementName}
                              </div>
                            </td>
                            <td className="py-2.5 pr-2 font-medium text-slate-700">
                              {row.method}
                            </td>
                            <td className="py-2.5 pr-2">
                              {row.status === "Completed" ? (
                                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 text-[10.5px] font-bold text-emerald-800">
                                  <CheckCircle2 className="h-3 w-3" /> Completed
                                </span>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() =>
                                    setActivityModal({
                                      open: true,
                                      initialPour: null,
                                      initialTask: row.log ? null : row.task,
                                      editingLog: row.log || null,
                                    })
                                  }
                                  className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-[10.5px] font-bold text-amber-800 hover:bg-amber-200"
                                >
                                  {row.status} &bull; Log
                                </button>
                              )}
                            </td>
                            <td className="max-w-[95px] truncate py-2.5 text-[11px] text-slate-500" title={row.remarks}>
                              {row.log?.remarks || (row.status === "Completed" ? row.remarks : "—")}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>

            {/* Active Pours Preview */}
            <div className="bw-glass-card flex flex-col justify-between rounded-[22px] p-4 lg:col-span-4">
              <div>
                <div className="mb-3 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Droplets className="h-4 w-4 text-sky-700" />
                    <h3 className="font-display text-[15px] font-bold text-slate-900">
                      Active Pours
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      const el = document.getElementById("active-pours-full-table");
                      el?.scrollIntoView({ behavior: "smooth" });
                    }}
                    className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700 hover:text-emerald-900"
                  >
                    View All <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>

                {scopedPours.length === 0 ? (
                  <div className="rounded-2xl border border-dashed border-slate-200 py-8 text-center text-xs font-semibold text-slate-500">
                    No active pours in this project.
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead>
                        <tr className="border-b border-slate-100 text-[10.5px] font-bold text-slate-400">
                          <th className="pb-2 pr-2">Element</th>
                          <th className="pb-2 pr-2">Location</th>
                          <th className="pb-2 pr-2">Grade</th>
                          <th className="pb-2">Progress</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {scopedPours
                          .filter((p) => p.status !== "Completed")
                          .slice(0, 4)
                          .map((pour) => {
                            const prog = computePourProgress(pour, curingTasks, curingActivityLogs);
                            return (
                              <tr
                                key={pour.id}
                                onClick={() => setViewingPour(pour)}
                                className="cursor-pointer transition hover:bg-emerald-50/50"
                              >
                                <td className="py-2.5 pr-2 font-bold text-slate-800">
                                  {pour.elementName}
                                </td>
                                <td className="max-w-[90px] truncate py-2.5 pr-2 text-slate-600" title={pour.location}>
                                  {pour.location.split("•")[0]}
                                </td>
                                <td className="py-2.5 pr-2 font-semibold text-slate-700">
                                  {pour.concreteGrade}
                                </td>
                                <td className="py-2.5">
                                  <div className="flex items-center gap-1.5">
                                    <div className="h-2 w-14 overflow-hidden rounded-full bg-slate-100">
                                      <div
                                        className={`h-full rounded-full ${
                                          prog.pct >= 85 ? "bg-emerald-600" : "bg-sky-600"
                                        }`}
                                        style={{ width: `${prog.pct}%` }}
                                      />
                                    </div>
                                    <span className="font-bold text-slate-800">{prog.pct}%</span>
                                  </div>
                                </td>
                              </tr>
                            );
                          })}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>

            {/* Alerts & Recommendations */}
            <div className="bw-glass-card flex flex-col justify-between rounded-[22px] p-4 lg:col-span-4">
              <div>
                <div className="mb-3 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <AlertTriangle className="h-4 w-4 text-amber-500" />
                    <h3 className="font-display text-[15px] font-bold text-slate-900">
                      Alerts &amp; Recommendations
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => switchTab("reports")}
                    className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700 hover:text-emerald-900"
                  >
                    View All <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>

                <div className="flex flex-col gap-2.5">
                  {activeAlerts.slice(0, 2).map((al) => (
                    <div
                      key={al.id}
                      className={`rounded-2xl border p-3 text-xs ${
                        al.severity === "critical"
                          ? "border-rose-200 bg-rose-50/80"
                          : "border-amber-200 bg-amber-50/80"
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="font-bold text-slate-900">{al.title}</div>
                        <button
                          type="button"
                          onClick={() => resolveCuringAlert(al.id)}
                          className="shrink-0 rounded-lg border border-slate-200 bg-white px-2 py-0.5 text-[10px] font-bold text-slate-700 hover:bg-slate-50"
                        >
                          Resolve
                        </button>
                      </div>
                      <p className="mt-1 text-[11px] text-slate-700">{al.message}</p>
                    </div>
                  ))}

                  {/* Engineering Curing Tip */}
                  <div className="rounded-2xl border border-emerald-200 bg-emerald-50/80 p-3 text-xs">
                    <div className="flex items-center gap-1.5 font-bold text-emerald-900">
                      <Lightbulb className="h-4 w-4 text-emerald-600" />
                      Curing Tip (Advisory)
                    </div>
                    <p className="mt-1 text-[11px] text-emerald-950">
                      Maintain continuous moisture retention as per your approved curing plan and
                      record each shift observation in the Daily Curing Log.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* =================================================================
              F. QUICK ACTIONS BAR
              ================================================================= */}
          <section className="bw-glass-card no-print flex flex-wrap items-center justify-between gap-3 rounded-[20px] px-4 py-3">
            <div className="flex items-center gap-2 text-xs font-extrabold text-slate-700">
              <Zap className="h-4 w-4 text-amber-500" fill="#f59e0b" />
              <span>Quick Actions :</span>
            </div>

            <div className="flex flex-1 flex-wrap items-center gap-2.5 sm:justify-end">
              <button
                type="button"
                onClick={() =>
                  setActivityModal({
                    open: true,
                    initialPour: scopedPours[0] || null,
                    initialTask: null,
                    editingLog: null,
                  })
                }
                className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#0d6e4e] to-[#059669] px-4 py-2 text-xs font-bold text-white shadow-sm transition hover:brightness-110"
              >
                <Droplets className="h-3.5 w-3.5" />
                Log Curing Activity
                <ArrowRight className="h-3.5 w-3.5" />
              </button>

              <button
                type="button"
                onClick={() =>
                  setScheduleModal({ open: true, initialPour: scopedPours[0] || null })
                }
                className="inline-flex items-center gap-2 rounded-xl border border-sky-200 bg-sky-50/70 px-4 py-2 text-xs font-bold text-slate-800 transition hover:bg-sky-100"
              >
                <Calendar className="h-3.5 w-3.5 text-sky-700" />
                View Schedule
                <ArrowRight className="h-3.5 w-3.5 text-slate-400" />
              </button>

              <button
                type="button"
                onClick={() => setWeatherModalOpen(true)}
                className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-800 transition hover:bg-slate-50"
              >
                <CloudRain className="h-3.5 w-3.5 text-sky-700" />
                Weather Details
                <ArrowRight className="h-3.5 w-3.5 text-slate-400" />
              </button>

              <button
                type="button"
                onClick={handleQuickExportReport}
                className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-800 transition hover:bg-slate-50"
              >
                <Download className="h-3.5 w-3.5 text-emerald-700" />
                Export Report
                <ArrowRight className="h-3.5 w-3.5 text-slate-400" />
              </button>

              <button
                type="button"
                onClick={() => setPourForm({ open: true, editing: null })}
                className="inline-flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2 text-xs font-bold text-emerald-900 transition hover:bg-emerald-100"
              >
                <Plus className="h-3.5 w-3.5" />
                Add New Pour
              </button>
            </div>
          </section>

          {/* =================================================================
              G. FULL ACTIVE POURS MANAGEMENT TABLE
              ================================================================= */}
          <div id="active-pours-full-table">
            <ActivePoursTableSection
              scopedPours={scopedPours}
              projectScope={projectScope}
              onProjectScopeChange={handleProjectScopeChange}
              onOpenAddPour={() => setPourForm({ open: true, editing: null })}
              onViewPour={(p) => setViewingPour(p)}
              onEditPour={(p) => setPourForm({ open: true, editing: p })}
              onDeletePour={(p) => setDeletingPour(p)}
              onLogActivity={(p) =>
                setActivityModal({
                  open: true,
                  initialPour: p,
                  initialTask: null,
                  editingLog: null,
                })
              }
              onOpenSchedule={(p) => setScheduleModal({ open: true, initialPour: p })}
            />
          </div>
        </>
      )}

      {activeTab === "schedules" && (
        <div className="flex flex-col gap-5">
          <ScheduleManagerSection
            scopedPours={scopedPours}
            scopedSchedules={scopedSchedules}
            scopedTasks={scopedTasks}
            onOpenScheduleGenerator={(p) => setScheduleModal({ open: true, initialPour: p })}
            onLogTask={(task) =>
              setActivityModal({
                open: true,
                initialPour: null,
                initialTask: task,
                editingLog: null,
              })
            }
          />
          <ActivePoursTableSection
            scopedPours={scopedPours}
            projectScope={projectScope}
            onProjectScopeChange={handleProjectScopeChange}
            onOpenAddPour={() => setPourForm({ open: true, editing: null })}
            onViewPour={(p) => setViewingPour(p)}
            onEditPour={(p) => setPourForm({ open: true, editing: p })}
            onDeletePour={(p) => setDeletingPour(p)}
            onLogActivity={(p) =>
              setActivityModal({
                open: true,
                initialPour: p,
                initialTask: null,
                editingLog: null,
              })
            }
            onOpenSchedule={(p) => setScheduleModal({ open: true, initialPour: p })}
          />
        </div>
      )}

      {activeTab === "logs" && (
        <ActivityLogSection
          scopedPours={scopedPours}
          scopedLogs={scopedLogs}
          onOpenNewLog={() =>
            setActivityModal({
              open: true,
              initialPour: scopedPours[0] || null,
              initialTask: null,
              editingLog: null,
            })
          }
          onEditLog={(log) =>
            setActivityModal({
              open: true,
              initialPour: null,
              initialTask: null,
              editingLog: log,
            })
          }
        />
      )}

      {activeTab === "reports" && (
        <ReportsAndAlertsSection
          metrics={metrics}
          scopedAlerts={scopedAlerts}
          scopedPours={scopedPours}
          scopedSchedules={scopedSchedules}
          scopedTasks={scopedTasks}
          scopedLogs={scopedLogs}
          onViewPourById={(id) => {
            const p = curingPours.find((item) => item.id === id);
            if (p) setViewingPour(p);
          }}
          onLogPourById={(id) => {
            const p = curingPours.find((item) => item.id === id);
            setActivityModal({
              open: true,
              initialPour: p || null,
              initialTask: null,
              editingLog: null,
            });
          }}
        />
      )}

      {/* =====================================================================
          INTERACTIVE MODALS
          ===================================================================== */}
      <PourFormModal
        open={pourForm.open}
        editing={pourForm.editing}
        defaultProjectId={projectScope}
        onClose={() => setPourForm({ open: false, editing: null })}
      />

      <PourDetailModal
        pour={viewingPour}
        onClose={() => setViewingPour(null)}
        onEdit={(p) => setPourForm({ open: true, editing: p })}
        onLogActivity={(p) =>
          setActivityModal({
            open: true,
            initialPour: p,
            initialTask: null,
            editingLog: null,
          })
        }
        onOpenSchedule={(p) => setScheduleModal({ open: true, initialPour: p })}
      />

      <ConfirmDeletePourModal
        pour={deletingPour}
        onCancel={() => setDeletingPour(null)}
        onConfirm={() => {
          if (deletingPour) {
            deleteCuringPour(deletingPour.id);
            setDeletingPour(null);
          }
        }}
      />

      <ScheduleGeneratorModal
        open={scheduleModal.open}
        initialPour={scheduleModal.initialPour}
        onClose={() => setScheduleModal({ open: false, initialPour: null })}
      />

      <ActivityLogModal
        open={activityModal.open}
        initialPour={activityModal.initialPour}
        initialTask={activityModal.initialTask}
        editingLog={activityModal.editingLog}
        onClose={() =>
          setActivityModal({
            open: false,
            initialPour: null,
            initialTask: null,
            editingLog: null,
          })
        }
      />

      <WeatherDetailsModal
        open={weatherModalOpen}
        onClose={() => setWeatherModalOpen(false)}
      />
    </div>
  );
}
