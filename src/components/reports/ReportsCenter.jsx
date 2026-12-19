import React, { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Building2,
  Compass,
  Download,
  Droplets,
  FileSpreadsheet,
  Layers,
  Package,
  Printer,
  TrendingUp,
  Users,
} from "lucide-react";
import { useBuildWise } from "../../context/BuildWiseContext";
import { getMaterialStockStatus, getMaterialTotalValue } from "../../utils/materialHelpers";
import { addDaysStr, computeAttendanceSummary, getLocalDateStr } from "../../utils/workerHelpers";
import { computeCuringMetrics } from "../../utils/curingHelpers";
import { calculateWeightedProgress, computeDelayMetrics } from "../../utils/progressHelpers";

const REPORT_TABS = [
  { id: "consolidated", label: "Consolidated", icon: Layers },
  { id: "portfolio", label: "Portfolio", icon: Building2 },
  { id: "survey", label: "Survey", icon: Compass },
  { id: "materials", label: "Materials", icon: Package },
  { id: "workers", label: "Workers", icon: Users },
  { id: "curing", label: "Curing", icon: Droplets },
  { id: "progress", label: "Progress", icon: TrendingUp },
];

function escCsv(val) {
  const s = String(val ?? "");
  return `"${s.replace(/"/g, '""')}"`;
}

function triggerCsvDownload(filename, headers, rows) {
  const csv =
    "\uFEFF" +
    [headers.map(escCsv).join(","), ...rows.map((r) => r.map(escCsv).join(","))].join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

function inDateRange(dateStr, fromDate, toDate) {
  if (!dateStr) return true;
  if (fromDate && dateStr < fromDate) return false;
  if (toDate && dateStr > toDate) return false;
  return true;
}

export default function ReportsCenter() {
  const navigate = useNavigate();
  const {
    projects,
    selectedProjectId,
    surveyRecords,
    benchmarks,
    surveyAnomalies,
    materials,
    materialTransactions,
    purchaseOrders,
    materialUsageLogs,
    workers,
    machinery,
    attendanceRecords,
    workAllocations,
    curingPours,
    curingSchedules,
    curingTasks,
    curingActivityLogs,
    progressActivities,
    dailyProgressEntries,
    showToast,
  } = useBuildWise();

  const todayStr = getLocalDateStr();
  const [scopeProjectId, setScopeProjectId] = useState(selectedProjectId || "ALL");
  const [activeTab, setActiveTab] = useState("consolidated");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");

  const scopedProjects = useMemo(
    () =>
      scopeProjectId === "ALL"
        ? projects
        : projects.filter((p) => p.id === scopeProjectId),
    [projects, scopeProjectId]
  );

  const scopeLabel = useMemo(() => {
    if (scopeProjectId === "ALL") return "All Portfolio Projects";
    const p = projects.find((item) => item.id === scopeProjectId);
    return p ? `${p.name} (${p.location})` : scopeProjectId;
  }, [projects, scopeProjectId]);

  const matchProject = (itemProjectId) =>
    scopeProjectId === "ALL" || itemProjectId === scopeProjectId;

  // 1. Survey scope
  const filteredSurveys = useMemo(
    () =>
      surveyRecords.filter(
        (r) => matchProject(r.projectId) && inDateRange(r.date, fromDate, toDate)
      ),
    [surveyRecords, scopeProjectId, fromDate, toDate]
  );
  const filteredBenchmarks = useMemo(
    () => benchmarks.filter((b) => matchProject(b.projectId)),
    [benchmarks, scopeProjectId]
  );
  const filteredAnomalies = useMemo(() => {
    const ids = new Set(filteredSurveys.map((s) => s.id));
    return surveyAnomalies.filter((a) => ids.has(a.recordId));
  }, [surveyAnomalies, filteredSurveys]);

  // 2. Materials scope
  const filteredMaterials = useMemo(
    () => materials.filter((m) => matchProject(m.projectId)),
    [materials, scopeProjectId]
  );
  const filteredMaterialTxns = useMemo(
    () =>
      materialTransactions.filter(
        (t) => matchProject(t.projectId) && inDateRange(t.date, fromDate, toDate)
      ),
    [materialTransactions, scopeProjectId, fromDate, toDate]
  );
  const filteredPurchaseOrders = useMemo(
    () =>
      purchaseOrders.filter(
        (po) =>
          matchProject(po.projectId) &&
          inDateRange(po.createdDate || po.expectedDate, fromDate, toDate)
      ),
    [purchaseOrders, scopeProjectId, fromDate, toDate]
  );
  const filteredUsageLogs = useMemo(
    () =>
      materialUsageLogs.filter(
        (u) => matchProject(u.projectId) && inDateRange(u.date, fromDate, toDate)
      ),
    [materialUsageLogs, scopeProjectId, fromDate, toDate]
  );

  // 3. Workers scope
  const filteredWorkers = useMemo(
    () => workers.filter((w) => matchProject(w.projectId)),
    [workers, scopeProjectId]
  );
  const filteredAttendance = useMemo(() => {
    const wIds = new Set(filteredWorkers.map((w) => w.id));
    return attendanceRecords.filter(
      (a) => wIds.has(a.workerId) && inDateRange(a.date, fromDate, toDate)
    );
  }, [attendanceRecords, filteredWorkers, fromDate, toDate]);
  const todayAttendanceSummary = useMemo(
    () => computeAttendanceSummary(filteredWorkers, attendanceRecords, todayStr),
    [filteredWorkers, attendanceRecords, todayStr]
  );
  const filteredWorkTasks = useMemo(
    () =>
      workAllocations.filter(
        (t) =>
          matchProject(t.projectId) && inDateRange(t.startDate || t.dueDate, fromDate, toDate)
      ),
    [workAllocations, scopeProjectId, fromDate, toDate]
  );
  const filteredMachinery = useMemo(
    () => machinery.filter((m) => matchProject(m.projectId)),
    [machinery, scopeProjectId]
  );

  // 4. Curing scope
  const filteredPours = useMemo(
    () =>
      curingPours.filter(
        (p) => matchProject(p.projectId) && inDateRange(p.pourDate, fromDate, toDate)
      ),
    [curingPours, scopeProjectId, fromDate, toDate]
  );
  const filteredCuringLogs = useMemo(
    () =>
      curingActivityLogs.filter(
        (l) => matchProject(l.projectId) && inDateRange(l.date, fromDate, toDate)
      ),
    [curingActivityLogs, scopeProjectId, fromDate, toDate]
  );
  const curingMetrics = useMemo(() => {
    const pourIds = new Set(filteredPours.map((p) => p.id));
    return computeCuringMetrics({
      pours: filteredPours,
      schedules: curingSchedules.filter((s) => pourIds.has(s.pourId)),
      tasks: curingTasks.filter(
        (t) => pourIds.has(t.pourId) && inDateRange(t.plannedDate, fromDate, toDate)
      ),
      logs: filteredCuringLogs,
      projects: scopedProjects,
      dateRange: "all",
      todayStr,
    });
  }, [filteredPours, curingSchedules, curingTasks, filteredCuringLogs, scopedProjects, fromDate, toDate, todayStr]);

  // 5. Progress scope
  const filteredActivities = useMemo(
    () => progressActivities.filter((a) => matchProject(a.projectId)),
    [progressActivities, scopeProjectId]
  );
  const filteredDailyProgress = useMemo(
    () =>
      dailyProgressEntries.filter(
        (d) => matchProject(d.projectId) && inDateRange(d.date, fromDate, toDate)
      ),
    [dailyProgressEntries, scopeProjectId, fromDate, toDate]
  );

  const portfolioAggregates = useMemo(() => {
    const totalBudgetCr = scopedProjects.reduce(
      (s, p) => s + (Number(p.budgetAllocatedCr) || 0),
      0
    );
    const usedBudgetCr = scopedProjects.reduce(
      (s, p) => s + (Number(p.budgetUtilizedCr) || 0),
      0
    );
    const avgProgress = scopedProjects.length
      ? Math.round(
          scopedProjects.reduce((s, p) => s + (Number(p.progress) || 0), 0) /
            scopedProjects.length
        )
      : 0;
    const totalMatValue = filteredMaterials.reduce((s, m) => s + getMaterialTotalValue(m), 0);
    const lowStockCount = filteredMaterials.filter((m) => m.stock < m.minThreshold).length;
    const totalSurveySqM = filteredSurveys.reduce((s, r) => {
      const area = Number(r.area) || 0;
      return s + (r.unit === "ft" ? area * 0.092903 : area);
    }, 0);
    return {
      totalBudgetCr: totalBudgetCr.toFixed(1),
      usedBudgetCr: usedBudgetCr.toFixed(1),
      avgProgress,
      totalMatValue,
      lowStockCount,
      totalSurveySqM: Math.round(totalSurveySqM),
    };
  }, [scopedProjects, filteredMaterials, filteredSurveys]);

  const applyDatePreset = (days) => {
    if (!days) {
      setFromDate("");
      setToDate("");
      return;
    }
    setFromDate(addDaysStr(todayStr, -(days - 1)));
    setToDate(todayStr);
  };

  const handleExportCurrentCsv = () => {
    const stamp = todayStr;
    if (activeTab === "portfolio") {
      triggerCsvDownload(
        `buildwise-portfolio-report-${stamp}.csv`,
        [
          "Project ID",
          "Project Name",
          "Location",
          "Status",
          "Actual %",
          "Planned %",
          "Budget Allocated (Cr)",
          "Budget Utilized (Cr)",
          "Start Date",
          "Expected Completion",
          "Site Manager",
        ],
        scopedProjects.map((p) => [
          p.id,
          p.name,
          p.location,
          p.status,
          p.progress,
          p.plannedProgress,
          p.budgetAllocatedCr,
          p.budgetUtilizedCr,
          p.startDate,
          p.expectedCompletion,
          p.siteManager,
        ])
      );
    } else if (activeTab === "survey") {
      triggerCsvDownload(
        `buildwise-survey-report-${stamp}.csv`,
        [
          "Survey ID",
          "Project",
          "Type",
          "Date",
          "Location",
          "Grid Ref",
          "Length",
          "Width",
          "Height",
          "Area",
          "Volume",
          "Unit",
          "RL (m)",
          "Benchmark",
          "Accuracy %",
          "Status",
        ],
        filteredSurveys.map((r) => [
          r.id,
          r.projectName,
          r.surveyType,
          r.date,
          r.location,
          r.gridRef,
          r.length,
          r.width,
          r.height,
          r.area,
          r.volume,
          r.unit,
          r.rl,
          r.benchmarkId,
          r.accuracy,
          r.status,
        ])
      );
    } else if (activeTab === "materials") {
      triggerCsvDownload(
        `buildwise-materials-report-${stamp}.csv`,
        [
          "Material ID",
          "Material",
          "Category",
          "Project",
          "Current Stock",
          "Min Threshold",
          "Unit",
          "Unit Price (INR)",
          "Total Value (INR)",
          "Status",
          "Supplier",
          "Last Updated",
        ],
        filteredMaterials.map((m) => [
          m.id,
          m.name,
          m.category,
          m.projectName,
          m.stock,
          m.minThreshold,
          m.unit,
          m.unitPrice,
          getMaterialTotalValue(m),
          getMaterialStockStatus(m).label,
          m.supplier,
          m.lastUpdated,
        ])
      );
    } else if (activeTab === "workers") {
      triggerCsvDownload(
        `buildwise-workers-report-${stamp}.csv`,
        [
          "Worker ID",
          "Full Name",
          "Role",
          "Skill",
          "Project",
          "Availability",
          "Daily Wage (INR)",
          "Phone",
        ],
        filteredWorkers.map((w) => [
          w.id,
          w.fullName,
          w.role,
          w.skillLevel,
          w.projectName,
          w.availabilityStatus,
          w.dailyWage,
          w.mobile,
        ])
      );
    } else if (activeTab === "curing") {
      triggerCsvDownload(
        `buildwise-curing-report-${stamp}.csv`,
        [
          "Log ID",
          "Pour ID",
          "Project",
          "Element",
          "Date",
          "Shift",
          "Method",
          "Duration (hrs)",
          "Moisture Condition",
          "Status",
          "Worker",
          "Supervisor",
        ],
        filteredCuringLogs.map((l) => [
          l.id,
          l.pourId,
          l.projectName,
          l.elementName,
          l.date,
          l.shift,
          l.method,
          l.durationHours,
          l.moistureCondition,
          l.status,
          l.workerName,
          l.supervisor,
        ])
      );
    } else if (activeTab === "progress") {
      triggerCsvDownload(
        `buildwise-progress-report-${stamp}.csv`,
        [
          "Activity ID",
          "Project",
          "Activity Name",
          "Category",
          "Weightage %",
          "Completion %",
          "Status",
          "Start Date",
          "Deadline",
          "Engineer",
        ],
        filteredActivities.map((a) => {
          const projName = projects.find((p) => p.id === a.projectId)?.name || a.projectId;
          return [
            a.id,
            projName,
            a.name,
            a.category,
            a.weightage,
            a.completion,
            a.status,
            a.startDate,
            a.deadline,
            a.responsibleEngineer,
          ];
        })
      );
    } else {
      triggerCsvDownload(
        `buildwise-consolidated-report-${stamp}.csv`,
        ["Module", "Scope", "Key Metric", "Value", "Detail"],
        [
          [
            "Portfolio",
            scopeLabel,
            "Projects / Avg Progress",
            `${scopedProjects.length} projects (${portfolioAggregates.avgProgress}%)`,
            `Budget ₹${portfolioAggregates.usedBudgetCr}Cr / ₹${portfolioAggregates.totalBudgetCr}Cr`,
          ],
          [
            "Survey & Measurement",
            scopeLabel,
            "Surveys Logged",
            `${filteredSurveys.length} records (${portfolioAggregates.totalSurveySqM} m²)`,
            `${filteredBenchmarks.length} benchmarks, ${filteredAnomalies.length} RL anomalies`,
          ],
          [
            "Material Management",
            scopeLabel,
            "Inventory Valuation",
            `₹${portfolioAggregates.totalMatValue.toLocaleString("en-IN")}`,
            `${filteredMaterials.length} items, ${portfolioAggregates.lowStockCount} low/critical, ${filteredMaterialTxns.length} txns`,
          ],
          [
            "Worker Management",
            scopeLabel,
            "Workforce Attendance Today",
            `${todayAttendanceSummary.attendancePct}% (${todayAttendanceSummary.presentTotal}/${todayAttendanceSummary.totalWorkers})`,
            `${filteredWorkTasks.length} crew tasks, ${filteredMachinery.length} equipment units`,
          ],
          [
            "Curing Assistant",
            scopeLabel,
            "Curing Compliance / Progress",
            `${curingMetrics.compliancePct ?? 0}% compliance (${curingMetrics.overallCompletionPct}% cycle)`,
            `${filteredPours.length} pours, ${filteredCuringLogs.length} activity logs`,
          ],
          [
            "Progress Tracker",
            scopeLabel,
            "Weighted Activities & DPR",
            `${filteredActivities.length} tracked activities`,
            `${filteredDailyProgress.length} daily progress logs`,
          ],
        ]
      );
    }
    showToast(`Exported ${activeTab} CSV report.`);
  };

  return (
    <div className="flex flex-col gap-5">
      {/* Filter & Export Controls */}
      <section className="bw-glass-card no-print rounded-[24px] p-5">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div className="flex flex-wrap items-end gap-3">
            <div>
              <label className="block text-[11px] font-bold text-slate-500">Project Scope</label>
              <select
                value={scopeProjectId}
                onChange={(e) => setScopeProjectId(e.target.value)}
                aria-label="Report project scope"
                className="mt-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-800 outline-none focus:border-blue-500"
              >
                <option value="ALL">All Portfolio Projects ({projects.length})</option>
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-500">From Date</label>
              <input
                type="date"
                value={fromDate}
                onChange={(e) => setFromDate(e.target.value)}
                className="mt-1 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 outline-none focus:border-blue-500"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-500">To Date</label>
              <input
                type="date"
                value={toDate}
                onChange={(e) => setToDate(e.target.value)}
                className="mt-1 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 outline-none focus:border-blue-500"
              />
            </div>
            <div className="flex items-center gap-1">
              {[
                { label: "All", days: 0 },
                { label: "7D", days: 7 },
                { label: "30D", days: 30 },
              ].map((preset) => (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => applyDatePreset(preset.days)}
                  className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-bold text-slate-600 hover:bg-slate-50"
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleExportCurrentCsv}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-700 px-3.5 py-2 text-xs font-bold text-white shadow-xs hover:bg-emerald-800"
            >
              <Download className="h-3.5 w-3.5" />
              Export {activeTab.charAt(0).toUpperCase() + activeTab.slice(1)} CSV
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
            >
              <Printer className="h-3.5 w-3.5" />
              Print / Save PDF
            </button>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap gap-1.5 border-t border-slate-100 pt-3">
          {REPORT_TABS.map((t) => {
            const TabIcon = t.icon;
            const active = activeTab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setActiveTab(t.id)}
                className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold transition ${
                  active
                    ? "bg-[#1b3b6f] text-white shadow-xs"
                    : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                }`}
              >
                <TabIcon className="h-3.5 w-3.5" />
                {t.label}
              </button>
            );
          })}
        </div>
      </section>

      {/* Printable Report Header */}
      <section className="bw-glass-card rounded-[24px] p-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
          <div>
            <h2 className="font-display text-lg font-extrabold text-slate-900">
              BUILDORA {activeTab.charAt(0).toUpperCase() + activeTab.slice(1)} Report
            </h2>
            <p className="text-xs font-medium text-slate-500">
              Scope: <strong>{scopeLabel}</strong> &bull; Date Window:{" "}
              <strong>{fromDate || "Start"}</strong> to <strong>{toDate || "Present"}</strong>
            </p>
          </div>
          <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-3 py-1 text-[11px] font-bold text-slate-600">
            <FileSpreadsheet className="h-3.5 w-3.5" />
            Generated {todayStr}
          </span>
        </div>

        {/* Consolidated Tab */}
        {activeTab === "consolidated" && (
          <div className="flex flex-col gap-4">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              <div className="rounded-2xl border border-blue-100 bg-blue-50/70 p-4">
                <div className="text-[11px] font-bold text-blue-700 uppercase">Portfolio</div>
                <div className="font-display mt-1 text-xl font-extrabold text-slate-900">
                  {scopedProjects.length} Projects &bull; {portfolioAggregates.avgProgress}% Avg
                </div>
                <div className="mt-1 text-xs text-slate-600">
                  Budget Utilized: ₹{portfolioAggregates.usedBudgetCr}Cr / ₹
                  {portfolioAggregates.totalBudgetCr}Cr
                </div>
              </div>
              <div className="rounded-2xl border border-orange-100 bg-orange-50/70 p-4">
                <div className="text-[11px] font-bold text-orange-700 uppercase">
                  Survey &amp; Measurement
                </div>
                <div className="font-display mt-1 text-xl font-extrabold text-slate-900">
                  {filteredSurveys.length} Records &bull;{" "}
                  {portfolioAggregates.totalSurveySqM.toLocaleString()} m²
                </div>
                <div className="mt-1 text-xs text-slate-600">
                  {filteredBenchmarks.length} Benchmarks &bull; {filteredAnomalies.length} RL
                  Anomalies
                </div>
              </div>
              <div className="rounded-2xl border border-sky-100 bg-sky-50/70 p-4">
                <div className="text-[11px] font-bold text-sky-700 uppercase">
                  Material Inventory
                </div>
                <div className="font-display mt-1 text-xl font-extrabold text-slate-900">
                  ₹{portfolioAggregates.totalMatValue.toLocaleString("en-IN")}
                </div>
                <div className="mt-1 text-xs text-slate-600">
                  {filteredMaterials.length} Items ({portfolioAggregates.lowStockCount} Low) &bull;{" "}
                  {filteredMaterialTxns.length} Transactions
                </div>
              </div>
              <div className="rounded-2xl border border-violet-100 bg-violet-50/70 p-4">
                <div className="text-[11px] font-bold text-violet-700 uppercase">
                  Workforce &amp; Equipment
                </div>
                <div className="font-display mt-1 text-xl font-extrabold text-slate-900">
                  {todayAttendanceSummary.attendancePct}% Attendance Today
                </div>
                <div className="mt-1 text-xs text-slate-600">
                  {filteredWorkers.length} Workers &bull; {filteredWorkTasks.length} Allocations
                  &bull; {filteredMachinery.length} Machines
                </div>
              </div>
              <div className="rounded-2xl border border-emerald-100 bg-emerald-50/70 p-4">
                <div className="text-[11px] font-bold text-emerald-700 uppercase">
                  Concrete Curing QA
                </div>
                <div className="font-display mt-1 text-xl font-extrabold text-slate-900">
                  {curingMetrics.compliancePct ?? 0}% Compliance
                </div>
                <div className="mt-1 text-xs text-slate-600">
                  {filteredPours.length} Pours &bull; {filteredCuringLogs.length} Logs &bull;{" "}
                  {curingMetrics.overallCompletionPct}% Cycle Complete
                </div>
              </div>
              <div className="rounded-2xl border border-cyan-100 bg-cyan-50/70 p-4">
                <div className="text-[11px] font-bold text-cyan-700 uppercase">
                  Progress Execution
                </div>
                <div className="font-display mt-1 text-xl font-extrabold text-slate-900">
                  {filteredActivities.length} Activities Tracked
                </div>
                <div className="mt-1 text-xs text-slate-600">
                  {filteredDailyProgress.length} Daily Progress Entries in selected window
                </div>
              </div>
            </div>

            <div className="no-print flex flex-wrap gap-2">
              {[
                { label: "Survey Module", path: "/survey" },
                { label: "Materials Module", path: "/materials" },
                { label: "Workers Module", path: "/workers" },
                { label: "Curing Module", path: "/curing" },
                { label: "Progress Module", path: "/progress" },
              ].map((lnk) => (
                <button
                  key={lnk.path}
                  type="button"
                  onClick={() => navigate(lnk.path)}
                  className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-50"
                >
                  Open {lnk.label}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Portfolio Tab */}
        {activeTab === "portfolio" && (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-[11px] font-bold text-slate-500 uppercase">
                  <th className="py-2 pr-3">Project</th>
                  <th className="py-2 pr-3">Location</th>
                  <th className="py-2 pr-3">Status</th>
                  <th className="py-2 pr-3">Actual / Planned</th>
                  <th className="py-2 pr-3">Budget Used</th>
                  <th className="py-2 pr-3">Manager</th>
                  <th className="py-2">Target Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {scopedProjects.map((p) => (
                  <tr key={p.id}>
                    <td className="py-2.5 pr-3 font-bold text-slate-900">{p.name}</td>
                    <td className="py-2.5 pr-3 text-slate-600">{p.location}</td>
                    <td className="py-2.5 pr-3 font-semibold">{p.status}</td>
                    <td className="py-2.5 pr-3 font-bold">
                      {p.progress}% / {p.plannedProgress}%
                    </td>
                    <td className="py-2.5 pr-3">
                      ₹{p.budgetUtilizedCr}Cr / ₹{p.budgetAllocatedCr}Cr
                    </td>
                    <td className="py-2.5 pr-3">{p.siteManager}</td>
                    <td className="py-2.5">{p.expectedCompletion}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Survey Tab */}
        {activeTab === "survey" && (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-[11px] font-bold text-slate-500 uppercase">
                  <th className="py-2 pr-3">ID</th>
                  <th className="py-2 pr-3">Date</th>
                  <th className="py-2 pr-3">Project</th>
                  <th className="py-2 pr-3">Location / Grid</th>
                  <th className="py-2 pr-3">Area</th>
                  <th className="py-2 pr-3">Volume</th>
                  <th className="py-2 pr-3">RL (m)</th>
                  <th className="py-2">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredSurveys.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="py-6 text-center text-slate-500">
                      No survey records in selected project/date filter.
                    </td>
                  </tr>
                ) : (
                  filteredSurveys.map((r) => (
                    <tr key={r.id}>
                      <td className="py-2 pr-3 font-bold">{r.id}</td>
                      <td className="py-2 pr-3">{r.date}</td>
                      <td className="py-2 pr-3">{r.projectName}</td>
                      <td className="py-2 pr-3">
                        {r.location} ({r.gridRef})
                      </td>
                      <td className="py-2 pr-3">
                        {r.area} {r.unit === "ft" ? "sq.ft" : "m²"}
                      </td>
                      <td className="py-2 pr-3">
                        {r.volume} {r.unit === "ft" ? "cu.ft" : "m³"}
                      </td>
                      <td className="py-2 pr-3 font-mono">{r.rl}</td>
                      <td className="py-2 font-semibold">{r.status}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}

        {/* Materials Tab */}
        {activeTab === "materials" && (
          <div className="flex flex-col gap-4">
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div className="rounded-xl bg-slate-50 p-3">
                <div className="text-[11px] font-bold text-slate-500">Items</div>
                <div className="text-base font-extrabold">{filteredMaterials.length}</div>
              </div>
              <div className="rounded-xl bg-slate-50 p-3">
                <div className="text-[11px] font-bold text-slate-500">Total Value</div>
                <div className="text-base font-extrabold">
                  ₹{portfolioAggregates.totalMatValue.toLocaleString("en-IN")}
                </div>
              </div>
              <div className="rounded-xl bg-slate-50 p-3">
                <div className="text-[11px] font-bold text-slate-500">Transactions</div>
                <div className="text-base font-extrabold">{filteredMaterialTxns.length}</div>
              </div>
              <div className="rounded-xl bg-slate-50 p-3">
                <div className="text-[11px] font-bold text-slate-500">POs / Usage Logs</div>
                <div className="text-base font-extrabold">
                  {filteredPurchaseOrders.length} / {filteredUsageLogs.length}
                </div>
              </div>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 text-[11px] font-bold text-slate-500 uppercase">
                    <th className="py-2 pr-3">ID</th>
                    <th className="py-2 pr-3">Material</th>
                    <th className="py-2 pr-3">Project</th>
                    <th className="py-2 pr-3">Stock / Min</th>
                    <th className="py-2 pr-3">Valuation</th>
                    <th className="py-2">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredMaterials.map((m) => (
                    <tr key={m.id}>
                      <td className="py-2 pr-3 font-bold">{m.id}</td>
                      <td className="py-2 pr-3 font-semibold">{m.name}</td>
                      <td className="py-2 pr-3">{m.projectName}</td>
                      <td className="py-2 pr-3">
                        {m.stock} / {m.minThreshold} {m.unit}
                      </td>
                      <td className="py-2 pr-3">
                        ₹{getMaterialTotalValue(m).toLocaleString("en-IN")}
                      </td>
                      <td className="py-2 font-semibold">{getMaterialStockStatus(m).label}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Workers Tab */}
        {activeTab === "workers" && (
          <div className="flex flex-col gap-4">
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div className="rounded-xl bg-slate-50 p-3">
                <div className="text-[11px] font-bold text-slate-500">Workers</div>
                <div className="text-base font-extrabold">{filteredWorkers.length}</div>
              </div>
              <div className="rounded-xl bg-slate-50 p-3">
                <div className="text-[11px] font-bold text-slate-500">Today Attendance</div>
                <div className="text-base font-extrabold">
                  {todayAttendanceSummary.attendancePct}%
                </div>
              </div>
              <div className="rounded-xl bg-slate-50 p-3">
                <div className="text-[11px] font-bold text-slate-500">Logs in Window</div>
                <div className="text-base font-extrabold">{filteredAttendance.length}</div>
              </div>
              <div className="rounded-xl bg-slate-50 p-3">
                <div className="text-[11px] font-bold text-slate-500">Crew Tasks / Machines</div>
                <div className="text-base font-extrabold">
                  {filteredWorkTasks.length} / {filteredMachinery.length}
                </div>
              </div>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 text-[11px] font-bold text-slate-500 uppercase">
                    <th className="py-2 pr-3">ID</th>
                    <th className="py-2 pr-3">Name</th>
                    <th className="py-2 pr-3">Role</th>
                    <th className="py-2 pr-3">Project</th>
                    <th className="py-2 pr-3">Availability</th>
                    <th className="py-2">Daily Wage</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredWorkers.map((w) => (
                    <tr key={w.id}>
                      <td className="py-2 pr-3 font-bold">{w.id}</td>
                      <td className="py-2 pr-3 font-semibold">{w.fullName}</td>
                      <td className="py-2 pr-3">{w.role}</td>
                      <td className="py-2 pr-3">{w.projectName}</td>
                      <td className="py-2 pr-3">{w.availabilityStatus}</td>
                      <td className="py-2">₹{w.dailyWage}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Curing Tab */}
        {activeTab === "curing" && (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-[11px] font-bold text-slate-500 uppercase">
                  <th className="py-2 pr-3">Log ID</th>
                  <th className="py-2 pr-3">Date / Shift</th>
                  <th className="py-2 pr-3">Element</th>
                  <th className="py-2 pr-3">Method</th>
                  <th className="py-2 pr-3">Duration</th>
                  <th className="py-2 pr-3">Worker</th>
                  <th className="py-2">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredCuringLogs.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-6 text-center text-slate-500">
                      No curing activity logs match the selected project/date filter.
                    </td>
                  </tr>
                ) : (
                  filteredCuringLogs.map((l) => (
                    <tr key={l.id}>
                      <td className="py-2 pr-3 font-bold">{l.id}</td>
                      <td className="py-2 pr-3">
                        {l.date} ({l.shift})
                      </td>
                      <td className="py-2 pr-3 font-semibold">{l.elementName}</td>
                      <td className="py-2 pr-3">{l.method}</td>
                      <td className="py-2 pr-3">{l.durationHours}h</td>
                      <td className="py-2 pr-3">{l.workerName}</td>
                      <td className="py-2 font-semibold">{l.status}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}

        {/* Progress Tab */}
        {activeTab === "progress" && (
          <div className="flex flex-col gap-4">
            {scopedProjects.map((proj) => {
              const pActs = filteredActivities.filter((a) => a.projectId === proj.id);
              const w = calculateWeightedProgress(pActs, proj.progress);
              const d = computeDelayMetrics(pActs, proj.milestones || [], [], todayStr);
              return (
                <div key={proj.id} className="rounded-2xl border border-slate-100 bg-slate-50/70 p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="text-sm font-extrabold text-slate-900">{proj.name}</div>
                    <div className="text-xs font-bold text-[#1b3b6f]">
                      Weighted Progress: {w.progress}% ({w.method}) &bull; Delays: {d.delayedTaskCount}
                    </div>
                  </div>
                  <div className="mt-2 overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead>
                        <tr className="border-b border-slate-200 text-[10.5px] font-bold text-slate-500 uppercase">
                          <th className="py-1.5 pr-3">Activity</th>
                          <th className="py-1.5 pr-3">Weight %</th>
                          <th className="py-1.5 pr-3">Completion %</th>
                          <th className="py-1.5 pr-3">Deadline</th>
                          <th className="py-1.5">Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {pActs.map((a) => (
                          <tr key={a.id}>
                            <td className="py-1.5 pr-3 font-semibold">{a.name}</td>
                            <td className="py-1.5 pr-3">{a.weightage}%</td>
                            <td className="py-1.5 pr-3 font-bold">{a.completion}%</td>
                            <td className="py-1.5 pr-3">{a.deadline}</td>
                            <td className="py-1.5">{a.status}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
