import React, { useMemo, useState } from "react";
import {
  AlertTriangle,
  ArrowDownRight,
  ArrowRight,
  ArrowUpDown,
  ArrowUpRight,
  Calculator,
  CheckCircle2,
  ClipboardList,
  Clock,
  Cpu,
  Download,
  Edit3,
  Eye,
  FileSpreadsheet,
  GitCompareArrows,
  Layers,
  MapPin,
  Plus,
  Printer,
  Ruler,
  Scale,
  Search,
  Target,
  Trash2,
  TriangleAlert,
  Zap,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { useBuildWise } from "../context/BuildWiseContext";
import {
  BenchmarkPillarIllustration,
  ContourAnomalyBackdrop,
  ElevationTerrainIllustration,
  KpiAccuracyGaugeGraphic,
  KpiLayersGraphic,
  KpiSiteMapGraphic,
  KpiTrendSparkGraphic,
  SurveySitePlotThumbnail,
  SurveySmartSkylineGraphic,
  TotalStationHeroIcon,
} from "../components/survey/SurveyArtwork";
import {
  BenchmarkModal,
  SurveyEntryModal,
  SurveyViewModal,
} from "../components/survey/SurveyModals";

export default function SurveyManagementPage() {
  const {
    projects,
    selectedProjectId,
    setSelectedProjectId,
    surveyRecords,
    benchmarks,
    elevationCalculations,
    surveyActivities,
    surveyAnomalies,
    anomalyToleranceRL,
    setAnomalyToleranceRL,
    deleteSurveyRecord,
    deleteBenchmark,
    saveElevationCalculation,
    deleteElevationCalculation,
    logSurveyActivity,
    showToast,
  } = useBuildWise();

  // Project scope filter ("ALL" or project ID)
  const [projectScope, setProjectScope] = useState("ALL");

  // Scoped records, benchmarks, anomalies & KPIs
  const scopedRecords = useMemo(
    () =>
      projectScope === "ALL"
        ? surveyRecords
        : surveyRecords.filter((r) => r.projectId === projectScope),
    [surveyRecords, projectScope]
  );

  const scopedBenchmarks = useMemo(() => {
    if (projectScope === "ALL") return benchmarks;
    return benchmarks.filter((b) => b.projectId === projectScope);
  }, [benchmarks, projectScope]);

  const scopedElevationCalcs = useMemo(() => {
    if (projectScope === "ALL") return elevationCalculations;
    return elevationCalculations.filter((c) => c.projectId === projectScope);
  }, [elevationCalculations, projectScope]);

  const scopedAnomalies = useMemo(() => {
    if (projectScope === "ALL") return surveyAnomalies;
    const ids = new Set(scopedRecords.map((r) => r.id));
    return surveyAnomalies.filter((a) => ids.has(a.recordId));
  }, [surveyAnomalies, scopedRecords, projectScope]);

  const scopedKpis = useMemo(() => {
    const siteSet = new Set(
      projectScope === "ALL" ? projects.map((p) => p.id) : [projectScope]
    );
    scopedRecords.forEach((r) => {
      if (r.projectId) siteSet.add(r.projectId);
    });

    const totalAreaSqM = scopedRecords.reduce((sum, r) => {
      const areaM2 = r.unit === "ft" ? Number(r.area || 0) * 0.092903 : Number(r.area || 0);
      return sum + areaM2;
    }, 0);

    const totalVolumeCuM = scopedRecords.reduce((sum, r) => {
      const volM3 = r.unit === "ft" ? Number(r.volume || 0) * 0.0283168 : Number(r.volume || 0);
      return sum + volM3;
    }, 0);

    const avgAccuracy = scopedRecords.length
      ? (
          scopedRecords.reduce((sum, r) => sum + Number(r.accuracy || 98), 0) /
          scopedRecords.length
        ).toFixed(1)
      : "0.0";

    const bmList =
      projectScope === "ALL"
        ? benchmarks
        : benchmarks.filter((b) => b.projectId === projectScope);
    const verifiedBenchmarks = bmList.filter((b) => b.status === "Verified").length;

    return {
      totalSites: siteSet.size,
      totalSurveys: scopedRecords.length,
      totalAreaSqM: Math.round(totalAreaSqM),
      totalVolumeCuM: Math.round(totalVolumeCuM),
      avgAccuracy,
      verifiedBenchmarks,
      totalBenchmarks: bmList.length,
      anomalyCount: scopedAnomalies.length,
    };
  }, [projects, projectScope, scopedRecords, benchmarks, scopedAnomalies]);

  // Elevation Difference Calculator state
  const [pointALabel, setPointALabel] = useState("Point A (Datum)");
  const [pointARl, setPointARl] = useState("100.50");
  const [pointBLabel, setPointBLabel] = useState("Point B (Target)");
  const [pointBRl, setPointBRl] = useState("112.75");
  const [elevRemarks, setElevRemarks] = useState("");

  // Benchmark card selection
  const [activeBmId, setActiveBmId] = useState(benchmarks[0]?.id || "");
  const activeBenchmark =
    scopedBenchmarks.find((b) => b.id === activeBmId) || scopedBenchmarks[0] || null;

  // Comparison selectors
  const [prevSurveyId, setPrevSurveyId] = useState(
    surveyRecords.find((r) => r.id === "SRV-101")?.id || surveyRecords[1]?.id || surveyRecords[0]?.id || ""
  );
  const [latestSurveyId, setLatestSurveyId] = useState(
    surveyRecords.find((r) => r.id === "SRV-103")?.id || surveyRecords[0]?.id || ""
  );

  // Records Table Search, Filter & Sort
  const [tableSearch, setTableSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState("All");
  const [statusFilter, setStatusFilter] = useState("All");
  const [sortBy, setSortBy] = useState({ key: "date", dir: "desc" });
  const [tablePage, setTablePage] = useState(1);
  const ROWS_PER_PAGE = 6;

  // Modals
  const [entryModalOpen, setEntryModalOpen] = useState(false);
  const [defaultSurveyType, setDefaultSurveyType] = useState("Topographic");
  const [editingRecord, setEditingRecord] = useState(null);
  const [viewingRecord, setViewingRecord] = useState(null);
  const [bmModalOpen, setBmModalOpen] = useState(false);
  const [editingBenchmark, setEditingBenchmark] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null); // { type: 'survey'|'benchmark', id, label }

  const scrollTo = (id) => {
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  // Live Elevation Calculator math
  const rlA = Number(pointARl);
  const rlB = Number(pointBRl);
  const elevValid = Number.isFinite(rlA) && Number.isFinite(rlB) && pointARl !== "" && pointBRl !== "";
  const elevDiff = elevValid ? Number((rlB - rlA).toFixed(3)) : 0;
  const elevTrend = elevDiff > 0 ? "Rise" : elevDiff < 0 ? "Fall" : "Level";

  const handleSaveElevation = (e) => {
    e.preventDefault();
    if (!elevValid) {
      showToast("Enter valid numeric RL values for Point A and Point B.", "warning");
      return;
    }
    saveElevationCalculation({
      projectId: projectScope === "ALL" ? selectedProjectId : projectScope,
      pointALabel,
      pointARl: rlA,
      pointBLabel,
      pointBRl: rlB,
      remarks: elevRemarks,
    });
    setElevRemarks("");
  };

  // Filtered & sorted survey records
  const filteredRecords = useMemo(() => {
    const q = tableSearch.trim().toLowerCase();
    return surveyRecords
      .filter((r) => {
        const matchesProject = projectScope === "ALL" || r.projectId === projectScope;
        const matchesType = typeFilter === "All" || r.surveyType === typeFilter;
        const matchesStatus = statusFilter === "All" || r.status === statusFilter;
        const matchesQuery =
          !q ||
          r.id.toLowerCase().includes(q) ||
          r.projectName.toLowerCase().includes(q) ||
          r.location.toLowerCase().includes(q) ||
          r.gridRef.toLowerCase().includes(q) ||
          r.engineer.toLowerCase().includes(q);
        return matchesProject && matchesType && matchesStatus && matchesQuery;
      })
      .sort((a, b) => {
        const dir = sortBy.dir === "asc" ? 1 : -1;
        if (sortBy.key === "date") return a.date.localeCompare(b.date) * dir;
        if (sortBy.key === "id") return a.id.localeCompare(b.id) * dir;
        if (sortBy.key === "area") return (a.area - b.area) * dir;
        if (sortBy.key === "rl") return (a.rl - b.rl) * dir;
        return 0;
      });
  }, [surveyRecords, projectScope, typeFilter, statusFilter, tableSearch, sortBy]);

  const toggleSort = (key) => {
    setSortBy((prev) =>
      prev.key === key
        ? { key, dir: prev.dir === "asc" ? "desc" : "asc" }
        : { key, dir: "desc" }
    );
  };

  // Survey Comparison calculations (normalized to m² / m³)
  const comparisonPool = scopedRecords;
  const prevSurvey =
    comparisonPool.find((r) => r.id === prevSurveyId) ||
    comparisonPool[1] ||
    comparisonPool[0] ||
    null;
  const latestSurvey =
    comparisonPool.find((r) => r.id === latestSurveyId) || comparisonPool[0] || null;

  const comparison = useMemo(() => {
    if (!prevSurvey || !latestSurvey) {
      return {
        areaDiff: 0,
        areaPct: 0,
        volDiff: 0,
        volPct: 0,
        rlDiff: 0,
        prevAreaM2: 0,
        latestAreaM2: 0,
        prevVolM3: 0,
        latestVolM3: 0,
        chartData: [],
      };
    }
    const prevAreaM2 = Number(
      (prevSurvey.unit === "ft" ? prevSurvey.area * 0.092903 : prevSurvey.area).toFixed(2)
    );
    const latestAreaM2 = Number(
      (latestSurvey.unit === "ft" ? latestSurvey.area * 0.092903 : latestSurvey.area).toFixed(2)
    );
    const prevVolM3 = Number(
      (prevSurvey.unit === "ft" ? prevSurvey.volume * 0.0283168 : prevSurvey.volume).toFixed(2)
    );
    const latestVolM3 = Number(
      (latestSurvey.unit === "ft" ? latestSurvey.volume * 0.0283168 : latestSurvey.volume).toFixed(2)
    );

    const areaDiff = Number((latestAreaM2 - prevAreaM2).toFixed(2));
    const areaPct = prevAreaM2
      ? Number(((areaDiff / prevAreaM2) * 100).toFixed(1))
      : 0;
    const volDiff = Number((latestVolM3 - prevVolM3).toFixed(2));
    const volPct = prevVolM3
      ? Number(((volDiff / prevVolM3) * 100).toFixed(1))
      : 0;
    const rlDiff = Number(
      ((Number(latestSurvey.rl) || 0) - (Number(prevSurvey.rl) || 0)).toFixed(2)
    );

    return {
      areaDiff,
      areaPct,
      volDiff,
      volPct,
      rlDiff,
      prevAreaM2,
      latestAreaM2,
      prevVolM3,
      latestVolM3,
      chartData: [
        {
          metric: "Area (m²)",
          Previous: prevAreaM2,
          Latest: latestAreaM2,
        },
        {
          metric: "Volume (m³)",
          Previous: prevVolM3,
          Latest: latestVolM3,
        },
      ],
    };
  }, [prevSurvey, latestSurvey]);

  // Project-wise summary for Survey Reports (normalized to m² / m³)
  const projectSummaries = useMemo(() => {
    return projects.map((proj) => {
      const list = surveyRecords.filter((r) => r.projectId === proj.id);
      const totalArea = list.reduce((sum, r) => {
        const areaM2 = r.unit === "ft" ? Number(r.area || 0) * 0.092903 : Number(r.area || 0);
        return sum + areaM2;
      }, 0);
      const totalVol = list.reduce((sum, r) => {
        const volM3 = r.unit === "ft" ? Number(r.volume || 0) * 0.0283168 : Number(r.volume || 0);
        return sum + volM3;
      }, 0);
      const avgAcc = list.length
        ? (list.reduce((sum, r) => sum + (Number(r.accuracy) || 98), 0) / list.length).toFixed(1)
        : "—";
      return {
        id: proj.id,
        name: proj.name,
        location: proj.location,
        count: list.length,
        totalArea: Number(totalArea.toFixed(2)),
        totalVol: Number(totalVol.toFixed(2)),
        avgAcc,
      };
    });
  }, [projects, surveyRecords]);

  const portfolioReportTotals = useMemo(() => {
    const count = projectSummaries.reduce((s, r) => s + r.count, 0);
    const totalArea = projectSummaries.reduce((s, r) => s + r.totalArea, 0);
    const totalVol = projectSummaries.reduce((s, r) => s + r.totalVol, 0);
    const avgAcc = surveyRecords.length
      ? (
          surveyRecords.reduce((s, r) => s + (Number(r.accuracy) || 98), 0) /
          surveyRecords.length
        ).toFixed(1)
      : "—";
    return {
      count,
      totalArea: Number(totalArea.toFixed(2)),
      totalVol: Number(totalVol.toFixed(2)),
      avgAcc,
    };
  }, [projectSummaries, surveyRecords]);

  // Real CSV Export
  const handleExportCSV = () => {
    if (!filteredRecords.length) {
      showToast("No survey records match the current filter to export.", "warning");
      return;
    }
    const headers = [
      "Survey ID",
      "Project",
      "Survey Type",
      "Date",
      "Location",
      "Grid Reference",
      "Engineer",
      "Length",
      "Width",
      "Height",
      "Area",
      "Volume",
      "RL (m)",
      "Benchmark",
      "Unit",
      "Accuracy (%)",
      "Status",
      "Remarks",
    ];
    const escapeCsv = (val) => `"${String(val ?? "").replace(/"/g, '""')}"`;
    const rows = filteredRecords.map((r) =>
      [
        r.id,
        r.projectName,
        r.surveyType,
        r.date,
        r.location,
        r.gridRef,
        r.engineer,
        r.length,
        r.width,
        r.height,
        r.area,
        r.volume,
        r.rl,
        r.benchmarkId,
        r.unit,
        r.accuracy,
        r.status,
        r.remarks,
      ]
        .map(escapeCsv)
        .join(",")
    );
    const csvContent = "\uFEFF" + [headers.map(escapeCsv).join(","), ...rows].join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    const now = new Date();
    const todayLocal = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(
      2,
      "0"
    )}-${String(now.getDate()).padStart(2, "0")}`;
    a.download = `buildwise-survey-report-${todayLocal}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    logSurveyActivity(`Exported CSV report (${filteredRecords.length} survey records)`);
    showToast(`Exported ${filteredRecords.length} survey records to CSV.`);
  };

  const handlePrintReport = () => {
    logSurveyActivity("Generated print-friendly survey report");
    window.print();
  };

  return (
    <div className="mt-4 flex flex-col gap-5 pb-10">
      {/* HERO BANNER (matches reference header + construction skyline) */}
      <section className="bw-glass-card relative overflow-hidden rounded-[24px] bg-white/95">
        <div className="grid grid-cols-1 items-center lg:grid-cols-12">
          <div className="relative z-10 flex flex-col gap-3 p-5 sm:p-6 lg:col-span-6">
            <div className="flex items-center gap-3.5">
              <TotalStationHeroIcon />
              <div>
                <h1 className="font-display text-2xl font-extrabold tracking-tight text-slate-900 sm:text-[28px]">
                  Survey Management
                </h1>
                <p className="text-xs font-semibold text-slate-500 sm:text-[13px]">
                  Plan. Measure. Analyze. Manage.
                </p>
              </div>
            </div>

            <div className="no-print flex flex-wrap items-center gap-2.5">
              <select
                value={projectScope}
                onChange={(e) => {
                  setProjectScope(e.target.value);
                  if (e.target.value !== "ALL") setSelectedProjectId(e.target.value);
                }}
                aria-label="Filter survey workspace by project"
                className="rounded-xl border border-emerald-200 bg-emerald-50/80 px-3 py-1.5 text-xs font-bold text-emerald-900 outline-none focus:border-emerald-600"
              >
                <option value="ALL">All Construction Sites ({projects.length})</option>
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>

              <button
                type="button"
                onClick={() => {
                  setDefaultSurveyType("Topographic");
                  setEditingRecord(null);
                  setEntryModalOpen(true);
                }}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#0d3b2e] px-3.5 py-1.5 text-xs font-bold text-white shadow-sm transition hover:bg-emerald-900"
              >
                <Plus className="h-3.5 w-3.5" />
                Add Survey Record
              </button>
            </div>
          </div>

          <div className="relative hidden h-[140px] lg:col-span-6 lg:block">
            <img
              src="/assets/survey-banner.jpg"
              alt="Construction site surveying skyline"
              className="h-full w-full object-cover object-center"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-0 left-0 w-36 bg-gradient-to-r from-white via-white/75 to-transparent"
            />
          </div>
        </div>
      </section>

      {/* ROW 1: 4 GRADIENT SUMMARY KPI CARDS */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {/* Card 1: Total Sites */}
        <div className="relative flex items-center justify-between overflow-hidden rounded-[22px] border border-emerald-100 bg-gradient-to-br from-emerald-50/95 via-white to-teal-50/80 p-4 shadow-sm">
          <div className="flex items-center gap-3">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-emerald-500 text-white shadow-xs">
              <MapPin className="h-5 w-5" />
            </span>
            <div>
              <div className="text-xs font-bold text-slate-500">Total Sites</div>
              <div className="font-display text-2xl font-extrabold text-slate-900">
                {scopedKpis.totalSites}
              </div>
              <div className="text-[11px] font-bold text-emerald-600">
                {projectScope === "ALL" ? "Active survey coverage ↑" : "Filtered site scope"}
              </div>
            </div>
          </div>
          <KpiSiteMapGraphic />
        </div>

        {/* Card 2: Total Surveys */}
        <div className="relative flex items-center justify-between overflow-hidden rounded-[22px] border border-sky-100 bg-gradient-to-br from-sky-50/95 via-white to-blue-50/80 p-4 shadow-sm">
          <div className="flex items-center gap-3">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-blue-600 text-white shadow-xs">
              <ClipboardList className="h-5 w-5" />
            </span>
            <div>
              <div className="text-xs font-bold text-slate-500">Total Surveys</div>
              <div className="font-display text-2xl font-extrabold text-slate-900">
                {scopedKpis.totalSurveys}
              </div>
              <div className="text-[11px] font-bold text-blue-600">
                {scopedKpis.verifiedBenchmarks}/{scopedKpis.totalBenchmarks} BMs verified
              </div>
            </div>
          </div>
          <KpiTrendSparkGraphic />
        </div>

        {/* Card 3: Total Area Measured */}
        <div className="relative flex items-center justify-between overflow-hidden rounded-[22px] border border-amber-100 bg-gradient-to-br from-amber-50/95 via-white to-orange-50/75 p-4 shadow-sm">
          <div className="flex items-center gap-3">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-amber-500 text-white shadow-xs">
              <Ruler className="h-5 w-5" />
            </span>
            <div>
              <div className="text-xs font-bold text-slate-500">Total Area Measured</div>
              <div className="font-display text-2xl font-extrabold text-slate-900">
                {scopedKpis.totalAreaSqM.toLocaleString()} m&sup2;
              </div>
              <div className="text-[11px] font-bold text-amber-700">
                Vol: {scopedKpis.totalVolumeCuM.toLocaleString()} m&sup3;
              </div>
            </div>
          </div>
          <KpiLayersGraphic />
        </div>

        {/* Card 4: Avg Accuracy */}
        <div className="relative flex items-center justify-between overflow-hidden rounded-[22px] border border-purple-100 bg-gradient-to-br from-purple-50/95 via-white to-indigo-50/80 p-4 shadow-sm">
          <div className="flex items-center gap-3">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-violet-600 text-white shadow-xs">
              <Target className="h-5 w-5" />
            </span>
            <div>
              <div className="text-xs font-bold text-slate-500">Avg Accuracy</div>
              <div className="font-display text-2xl font-extrabold text-slate-900">
                {scopedKpis.avgAccuracy}%
              </div>
              <div className="text-[11px] font-bold text-violet-700">
                &#8599; {Number(scopedKpis.avgAccuracy) >= 98 ? "Excellent" : "Within Tolerance"}
              </div>
            </div>
          </div>
          <KpiAccuracyGaugeGraphic />
        </div>
      </section>

      {/* ROW 2: 4 FEATURE CARDS (Elevation Calc, Benchmark Mgmt, Rule-Based Error Detection, Comparison) */}
      <section className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
        {/* Card 1: Elevation Difference Calculator */}
        <div
          id="elevation-calculator"
          className="bw-glass-card flex flex-col justify-between rounded-[24px] p-4"
        >
          <div>
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700">
                  <Calculator className="h-4.5 w-4.5" />
                </span>
                <h2 className="font-display text-[14.5px] leading-tight font-bold text-slate-900">
                  Elevation Difference Calculator
                </h2>
              </div>
              <button
                type="button"
                onClick={() => scrollTo("elevation-history")}
                className="no-print flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-emerald-600 text-white transition hover:bg-emerald-700"
                title="View saved calculations"
              >
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
            <p className="mt-1.5 text-[11.5px] font-medium text-slate-500">
              Find height difference between any two points.
            </p>

            <div className="mt-2.5">
              <ElevationTerrainIllustration rlA={pointARl} rlB={pointBRl} />
            </div>

            <form onSubmit={handleSaveElevation} className="mt-3 flex flex-col gap-2">
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 uppercase">
                    Point A Label
                  </label>
                  <input
                    type="text"
                    value={pointALabel}
                    onChange={(e) => setPointALabel(e.target.value)}
                    className="mt-0.5 w-full rounded-xl border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700 outline-none focus:border-emerald-600"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 uppercase">
                    Point B Label
                  </label>
                  <input
                    type="text"
                    value={pointBLabel}
                    onChange={(e) => setPointBLabel(e.target.value)}
                    className="mt-0.5 w-full rounded-xl border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700 outline-none focus:border-emerald-600"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 uppercase">
                    Point A RL (m)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    value={pointARl}
                    onChange={(e) => setPointARl(e.target.value)}
                    className="mt-0.5 w-full rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-bold text-slate-800 outline-none focus:border-emerald-600"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 uppercase">
                    Point B RL (m)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    value={pointBRl}
                    onChange={(e) => setPointBRl(e.target.value)}
                    className="mt-0.5 w-full rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-bold text-slate-800 outline-none focus:border-emerald-600"
                  />
                </div>
              </div>

              <div className="rounded-2xl bg-emerald-50/90 px-3 py-2 text-center">
                <div className="text-[10.5px] font-bold text-emerald-700">
                  Elevation Difference ({elevTrend})
                </div>
                <div className="font-display flex items-center justify-center gap-1 text-xl font-extrabold text-slate-900">
                  <span>
                    {elevDiff > 0 ? "+" : ""}
                    {elevDiff.toFixed(2)} m
                  </span>
                  {elevDiff >= 0 ? (
                    <ArrowUpRight className="h-5 w-5 text-emerald-600" />
                  ) : (
                    <ArrowDownRight className="h-5 w-5 text-rose-600" />
                  )}
                </div>
              </div>

              <button
                type="submit"
                className="no-print w-full rounded-xl bg-emerald-700 py-1.5 text-xs font-bold text-white shadow-2xs transition hover:bg-emerald-800"
              >
                Save Calculation
              </button>
            </form>
          </div>
        </div>

        {/* Card 2: Benchmark Management */}
        <div
          id="benchmark-card"
          className="bw-glass-card flex flex-col justify-between rounded-[24px] p-4"
        >
          <div>
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700">
                  <MapPin className="h-4.5 w-4.5" />
                </span>
                <h2 className="font-display text-[14.5px] leading-tight font-bold text-slate-900">
                  Benchmark Management
                </h2>
              </div>
              <button
                type="button"
                onClick={() => scrollTo("benchmark-registry")}
                className="no-print flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-emerald-600 text-white transition hover:bg-emerald-700"
                title="Open benchmark table"
              >
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
            <p className="mt-1.5 text-[11.5px] font-medium text-slate-500">
              Manage and track all survey benchmarks.
            </p>

            <div className="mt-2.5">
              <BenchmarkPillarIllustration
                bmId={activeBenchmark?.id || "BM-001"}
                verified={activeBenchmark?.status === "Verified"}
              />
            </div>

            <div className="mt-2.5 flex items-center gap-1.5">
              <select
                value={activeBenchmark?.id || ""}
                onChange={(e) => setActiveBmId(e.target.value)}
                aria-label="Select active benchmark"
                className="min-w-0 flex-1 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-bold text-slate-800 outline-none focus:border-emerald-600"
              >
                {scopedBenchmarks.map((bm) => (
                  <option key={bm.id} value={bm.id}>
                    {bm.id} &mdash; {bm.location}
                  </option>
                ))}
              </select>
              {activeBenchmark && (
                <button
                  type="button"
                  onClick={() => {
                    setEditingBenchmark(activeBenchmark);
                    setBmModalOpen(true);
                  }}
                  title="Edit selected benchmark"
                  className="no-print shrink-0 rounded-xl border border-slate-200 bg-white p-1.5 text-emerald-700 hover:bg-emerald-50"
                >
                  <Edit3 className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            {activeBenchmark ? (
              <div className="mt-2.5 flex flex-col gap-1.5 rounded-2xl bg-slate-50/90 p-2.5 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-slate-500">BM ID</span>
                  <span className="font-bold text-slate-900">{activeBenchmark.id}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-slate-500">Elevation (RL)</span>
                  <span className="font-bold text-slate-900">
                    {Number.isFinite(Number(activeBenchmark.rl))
                      ? `${Number(activeBenchmark.rl).toFixed(3)} m`
                      : "—"}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-slate-500">Last Verified</span>
                  <span className="font-bold text-slate-800">{activeBenchmark.lastVerified}</span>
                </div>
                <div className="flex justify-end">
                  <span
                    className={`rounded-lg px-2 py-0.5 text-[10.5px] font-bold ${
                      activeBenchmark.status === "Verified"
                        ? "bg-emerald-100 text-emerald-700"
                        : "bg-amber-100 text-amber-700"
                    }`}
                  >
                    {activeBenchmark.status}
                  </span>
                </div>
              </div>
            ) : (
              <div className="mt-2.5 rounded-2xl bg-slate-50/90 p-3 text-center text-[11px] font-semibold text-slate-500">
                No benchmarks registered for this project yet.
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={() => {
              setEditingBenchmark(null);
              setBmModalOpen(true);
            }}
            className="no-print mt-2.5 w-full rounded-xl border border-emerald-200 bg-emerald-50 py-1.5 text-xs font-bold text-emerald-800 transition hover:bg-emerald-100"
          >
            + Add / Manage Benchmarks
          </button>
        </div>

        {/* Card 3: Rule-Based Survey Error Detection */}
        <div className="bw-glass-card flex flex-col justify-between rounded-[24px] p-4">
          <div>
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700">
                  <Cpu className="h-4.5 w-4.5" />
                </span>
                <div>
                  <h2 className="font-display text-[14.5px] leading-tight font-bold text-slate-900">
                    AI Error Detection
                  </h2>
                  <span
                    title="Deterministic rule-based checks only (no external AI model)"
                    className="text-[9.5px] font-bold tracking-wide text-emerald-700 uppercase"
                  >
                    Rule-Based Engine &bull; No External AI
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => scrollTo("anomaly-inspector")}
                className="no-print flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-emerald-600 text-white transition hover:bg-emerald-700"
                title="Inspect anomalies"
              >
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
            <p className="mt-1.5 text-[11.5px] font-medium text-slate-500">
              Detect anomalies &amp; tolerance breaches transparently.
            </p>

            {/* Anomaly Callout Box */}
            {scopedAnomalies.length > 0 ? (
              <div className="mt-3 rounded-2xl border border-rose-200 bg-rose-50/90 p-3">
                <div className="flex items-start gap-2.5">
                  <TriangleAlert className="mt-0.5 h-6 w-6 shrink-0 text-rose-500" />
                  <div className="min-w-0">
                    <div className="text-xs font-extrabold text-rose-700">
                      Unusual Value Detected!
                    </div>
                    <div className="mt-0.5 text-[11px] font-semibold text-slate-700">
                      {scopedAnomalies[0].recordId}: {scopedAnomalies[0].issues[0]}
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => scrollTo("anomaly-inspector")}
                  className="no-print mt-2.5 inline-flex items-center gap-1 rounded-xl border border-rose-200 bg-white px-3 py-1 text-[11px] font-bold text-slate-800 shadow-2xs hover:bg-rose-50"
                >
                  View {scopedAnomalies.length} Flagged &rarr;
                </button>
              </div>
            ) : (
              <div className="mt-3 rounded-2xl border border-emerald-200 bg-emerald-50/90 p-3">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" />
                  <div>
                    <div className="text-xs font-extrabold text-emerald-800">
                      All Survey Data Validated
                    </div>
                    <div className="text-[11px] font-medium text-emerald-700">
                      0 anomalies within &plusmn;{anomalyToleranceRL} m RL tolerance
                    </div>
                  </div>
                </div>
              </div>
            )}

            <div className="mt-2.5">
              <ContourAnomalyBackdrop hasAnomaly={scopedAnomalies.length > 0} />
            </div>
          </div>

          <div className="mt-2.5 flex items-center justify-between gap-2 rounded-xl bg-slate-50 px-3 py-1.5 text-[11px]">
            <label htmlFor="rl-tolerance" className="font-bold text-slate-600">
              RL Tolerance (&plusmn;m):
            </label>
            <input
              id="rl-tolerance"
              type="number"
              min="0.1"
              max="100"
              step="0.5"
              value={anomalyToleranceRL}
              onChange={(e) => {
                const v = Number(e.target.value);
                setAnomalyToleranceRL(Number.isFinite(v) && v >= 0.1 ? v : 0.1);
              }}
              className="w-16 rounded-lg border border-slate-200 bg-white px-2 py-0.5 text-right font-bold text-slate-800 outline-none focus:border-emerald-600"
            />
          </div>
        </div>

        {/* Card 4: Survey Comparison */}
        <div className="bw-glass-card flex flex-col justify-between rounded-[24px] p-4">
          <div>
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700">
                  <Scale className="h-4.5 w-4.5" />
                </span>
                <h2 className="font-display text-[14.5px] leading-tight font-bold text-slate-900">
                  Survey Comparison
                </h2>
              </div>
              <button
                type="button"
                onClick={() => scrollTo("survey-comparison-section")}
                className="no-print flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-emerald-600 text-white transition hover:bg-emerald-700"
                title="Open comparison analytics"
              >
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
            <p className="mt-1.5 text-[11.5px] font-medium text-slate-500">
              Compare old and new survey data.
            </p>

            <div className="mt-2.5 grid grid-cols-2 gap-2">
              <div>
                <div className="mb-1 rounded-t-lg bg-slate-700 py-0.5 text-center text-[10px] font-bold text-white">
                  Previous Survey
                </div>
                <SurveySitePlotThumbnail
                  variant="previous"
                  label={prevSurvey ? `${comparison.prevAreaM2} m²` : "—"}
                />
                <select
                  value={prevSurvey?.id || ""}
                  onChange={(e) => setPrevSurveyId(e.target.value)}
                  aria-label="Select previous survey"
                  className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-2 py-1 text-[11px] font-bold text-slate-700 outline-none"
                >
                  {comparisonPool.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.id} ({r.date})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <div className="mb-1 rounded-t-lg bg-emerald-700 py-0.5 text-center text-[10px] font-bold text-white">
                  Latest Survey
                </div>
                <SurveySitePlotThumbnail
                  variant="latest"
                  label={latestSurvey ? `${comparison.latestAreaM2} m²` : "—"}
                />
                <select
                  value={latestSurvey?.id || ""}
                  onChange={(e) => setLatestSurveyId(e.target.value)}
                  aria-label="Select latest survey"
                  className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-2 py-1 text-[11px] font-bold text-slate-700 outline-none"
                >
                  {comparisonPool.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.id} ({r.date})
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="mt-3 flex items-center justify-between rounded-2xl bg-emerald-50/90 px-3 py-2.5">
              <div>
                <div className="text-[10.5px] font-bold text-slate-500">Area Change</div>
                <div className="font-display text-lg font-extrabold text-emerald-700">
                  {comparison.areaPct >= 0 ? "+" : ""}
                  {comparison.areaPct}% {comparison.areaPct >= 0 ? "↗" : "↘"}
                </div>
              </div>
              <div className="text-right text-[11px]">
                <div className="font-bold text-slate-700">
                  &Delta;RL: {comparison.rlDiff >= 0 ? "+" : ""}
                  {comparison.rlDiff} m
                </div>
                <div className="font-semibold text-slate-500">
                  &Delta;Vol: {comparison.volDiff >= 0 ? "+" : ""}
                  {comparison.volDiff} m&sup3;
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ROW 3: RECENT ACTIVITIES + QUICK ACTIONS + SURVEY SMART BANNER */}
      <section className="no-print grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* Recent Survey Activities */}
        <div className="bw-glass-card rounded-[22px] p-4 lg:col-span-4">
          <div className="mb-3 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Clock className="h-4 w-4 text-slate-700" />
              <h3 className="font-display text-[15px] font-bold text-slate-800">
                Recent Activities
              </h3>
            </div>
            <button
              type="button"
              onClick={() => scrollTo("survey-records-table")}
              className="text-xs font-bold text-emerald-700 hover:text-emerald-900"
            >
              View All &rarr;
            </button>
          </div>
          <div className="flex flex-col gap-2">
            {surveyActivities.slice(0, 4).map((act) => (
              <div key={act.id} className="flex items-start gap-2.5 text-xs">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" />
                <div className="min-w-0 flex-1">
                  <span className="font-semibold text-slate-800">{act.title}</span>
                  <span className="ml-1.5 text-[11px] font-medium text-slate-400">
                    &ndash; {act.time}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* 6 Quick Actions */}
        <div className="bw-glass-card rounded-[22px] p-4 lg:col-span-5">
          <div className="mb-3 flex items-center gap-2">
            <Zap className="h-4 w-4 text-amber-500" fill="#f59e0b" />
            <h3 className="font-display text-[15px] font-bold text-slate-800">Quick Actions</h3>
          </div>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            <button
              type="button"
              onClick={() => {
                setDefaultSurveyType("Topographic");
                setEditingRecord(null);
                setEntryModalOpen(true);
              }}
              className="flex flex-col items-center gap-1.5 rounded-2xl bg-emerald-50/90 p-2.5 text-center transition hover:bg-emerald-100"
            >
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-emerald-600 text-white">
                <Plus className="h-4 w-4" />
              </span>
              <span className="text-[11px] font-bold text-slate-800">Add Survey</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setDefaultSurveyType("Layout / Setting Out");
                setEditingRecord(null);
                setEntryModalOpen(true);
              }}
              className="flex flex-col items-center gap-1.5 rounded-2xl bg-sky-50/90 p-2.5 text-center transition hover:bg-sky-100"
            >
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-blue-600 text-white">
                <Ruler className="h-4 w-4" />
              </span>
              <span className="text-[11px] font-bold text-slate-800">New Measurement</span>
            </button>

            <button
              type="button"
              onClick={() => scrollTo("elevation-calculator")}
              className="flex flex-col items-center gap-1.5 rounded-2xl bg-teal-50/90 p-2.5 text-center transition hover:bg-teal-100"
            >
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-teal-600 text-white">
                <Calculator className="h-4 w-4" />
              </span>
              <span className="text-[11px] font-bold text-slate-800">Elevation Calc</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setEditingBenchmark(null);
                setBmModalOpen(true);
              }}
              className="flex flex-col items-center gap-1.5 rounded-2xl bg-indigo-50/90 p-2.5 text-center transition hover:bg-indigo-100"
            >
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-indigo-600 text-white">
                <MapPin className="h-4 w-4" />
              </span>
              <span className="text-[11px] font-bold text-slate-800">Manage BMs</span>
            </button>

            <button
              type="button"
              onClick={() => scrollTo("survey-comparison-section")}
              className="flex flex-col items-center gap-1.5 rounded-2xl bg-purple-50/90 p-2.5 text-center transition hover:bg-purple-100"
            >
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-violet-600 text-white">
                <GitCompareArrows className="h-4 w-4" />
              </span>
              <span className="text-[11px] font-bold text-slate-800">Compare Surveys</span>
            </button>

            <button
              type="button"
              onClick={handleExportCSV}
              className="flex flex-col items-center gap-1.5 rounded-2xl bg-amber-50/90 p-2.5 text-center transition hover:bg-amber-100"
            >
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-amber-500 text-white">
                <Download className="h-4 w-4" />
              </span>
              <span className="text-[11px] font-bold text-slate-800">Export Report</span>
            </button>
          </div>
        </div>

        {/* Survey Smart... Build Better... Inspiration Card */}
        <div className="relative flex flex-col items-center justify-between overflow-hidden rounded-[22px] border border-sky-100 bg-gradient-to-br from-sky-100/90 via-blue-50 to-emerald-50/80 px-5 pt-5 pb-2 text-center shadow-sm lg:col-span-3">
          <div className="mt-1">
            <div className="font-hand text-2xl leading-tight font-bold text-slate-800">
              Survey Smart...
              <br />
              <span className="text-emerald-800">Build Better...</span>
            </div>
            <p className="mt-1.5 text-[11px] font-semibold text-slate-500">
              Accurate levels prevent costly structural rework.
            </p>
          </div>
          <SurveySmartSkylineGraphic />
        </div>
      </section>

      {/* SECTION 4: SURVEY RECORDS TABLE (Full CRUD, Search, Filters, Sorting) */}
      <section id="survey-records-table" className="bw-glass-card rounded-[24px] p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="font-display text-base font-bold text-slate-900">
              Survey &amp; Measurement Records
            </h3>
            <p className="text-xs font-medium text-slate-500">
              Complete field register with live area/volume calculations and CRUD controls
            </p>
          </div>

          <div className="no-print flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-1.5">
              <Search className="h-3.5 w-3.5 text-slate-400" />
              <input
                type="text"
                value={tableSearch}
                onChange={(e) => setTableSearch(e.target.value)}
                placeholder="Search ID, location, engineer..."
                className="w-44 bg-transparent text-xs font-medium text-slate-700 outline-none"
              />
            </div>

            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              aria-label="Filter by survey type"
              className="rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-bold text-slate-700 outline-none"
            >
              <option value="All">All Types</option>
              <option>Topographic</option>
              <option>Layout / Setting Out</option>
              <option>Leveling</option>
              <option>Volume / Earthwork</option>
              <option>As-Built</option>
            </select>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              aria-label="Filter by status"
              className="rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-bold text-slate-700 outline-none"
            >
              <option value="All">All Statuses</option>
              <option>Verified</option>
              <option>Pending Review</option>
              <option>Flagged</option>
            </select>

            <button
              type="button"
              onClick={() => {
                setEditingRecord(null);
                setEntryModalOpen(true);
              }}
              className="inline-flex items-center gap-1 rounded-xl bg-emerald-700 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-800"
            >
              <Plus className="h-3.5 w-3.5" />
              New Record
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[920px] border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-[10.5px] font-bold tracking-wider text-slate-400 uppercase">
                <th className="py-2.5 pr-3">
                  <button
                    type="button"
                    onClick={() => toggleSort("id")}
                    className="inline-flex items-center gap-1 hover:text-slate-700"
                  >
                    Survey ID <ArrowUpDown className="h-3 w-3" />
                  </button>
                </th>
                <th className="py-2.5 pr-3">Project</th>
                <th className="py-2.5 pr-3">Survey Type</th>
                <th className="py-2.5 pr-3">
                  <button
                    type="button"
                    onClick={() => toggleSort("date")}
                    className="inline-flex items-center gap-1 hover:text-slate-700"
                  >
                    Date <ArrowUpDown className="h-3 w-3" />
                  </button>
                </th>
                <th className="py-2.5 pr-3">Location / Grid</th>
                <th className="py-2.5 pr-3">Engineer</th>
                <th className="py-2.5 pr-3">
                  <button
                    type="button"
                    onClick={() => toggleSort("area")}
                    className="inline-flex items-center gap-1 hover:text-slate-700"
                  >
                    Measurement <ArrowUpDown className="h-3 w-3" />
                  </button>
                </th>
                <th className="py-2.5 pr-3">
                  <button
                    type="button"
                    onClick={() => toggleSort("rl")}
                    className="inline-flex items-center gap-1 hover:text-slate-700"
                  >
                    RL <ArrowUpDown className="h-3 w-3" />
                  </button>
                </th>
                <th className="py-2.5 pr-3">Status</th>
                <th className="no-print py-2.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredRecords.length === 0 ? (
                <tr>
                  <td colSpan={10} className="py-8 text-center font-semibold text-slate-500">
                    No survey records match the current filters.
                  </td>
                </tr>
              ) : (
                filteredRecords
                  .slice(
                    (Math.min(tablePage, Math.max(1, Math.ceil(filteredRecords.length / ROWS_PER_PAGE))) - 1) *
                      ROWS_PER_PAGE,
                    Math.min(tablePage, Math.max(1, Math.ceil(filteredRecords.length / ROWS_PER_PAGE))) *
                      ROWS_PER_PAGE
                  )
                  .map((rec) => {
                  const statusClass =
                    rec.status === "Verified"
                      ? "bg-emerald-100 text-emerald-700"
                      : rec.status === "Flagged"
                      ? "bg-rose-100 text-rose-700"
                      : "bg-amber-100 text-amber-700";

                  const areaUnit = rec.unit === "ft" ? "sq.ft" : "m²";
                  const volUnit = rec.unit === "ft" ? "cu.ft" : "m³";

                  return (
                    <tr key={rec.id} className="hover:bg-emerald-50/35">
                      <td className="py-3 pr-3 font-extrabold text-slate-900">{rec.id}</td>
                      <td className="py-3 pr-3 font-semibold text-slate-700">{rec.projectName}</td>
                      <td className="py-3 pr-3 text-slate-600">{rec.surveyType}</td>
                      <td className="py-3 pr-3 text-slate-600">{rec.date}</td>
                      <td className="py-3 pr-3">
                        <div className="font-bold text-slate-800">{rec.location}</div>
                        <div className="text-[10.5px] text-slate-400">{rec.gridRef}</div>
                      </td>
                      <td className="py-3 pr-3 text-slate-700">{rec.engineer}</td>
                      <td className="py-3 pr-3">
                        <div className="font-bold text-slate-900">
                          {rec.area.toLocaleString()} {areaUnit}
                        </div>
                        <div className="text-[10.5px] text-slate-400">
                          Vol: {rec.volume.toLocaleString()} {volUnit}
                        </div>
                      </td>
                      <td className="py-3 pr-3 font-bold text-slate-800">
                        {Number.isFinite(Number(rec.rl)) ? `${Number(rec.rl).toFixed(2)} m` : "—"}
                      </td>
                      <td className="py-3 pr-3">
                        <span className={`rounded-lg px-2 py-0.5 text-[10.5px] font-bold ${statusClass}`}>
                          {rec.status}
                        </span>
                      </td>
                      <td className="no-print py-3 text-right">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => setViewingRecord(rec)}
                            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-800"
                            title="View record"
                          >
                            <Eye className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setEditingRecord(rec);
                              setEntryModalOpen(true);
                            }}
                            className="rounded-lg p-1.5 text-emerald-700 hover:bg-emerald-50"
                            title="Edit record"
                          >
                            <Edit3 className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setDeleteTarget({
                                type: "survey",
                                id: rec.id,
                                label: `${rec.id} (${rec.location})`,
                              })
                            }
                            className="rounded-lg p-1.5 text-rose-600 hover:bg-rose-50"
                            title="Delete record"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {filteredRecords.length > ROWS_PER_PAGE && (() => {
          const totalPages = Math.max(1, Math.ceil(filteredRecords.length / ROWS_PER_PAGE));
          const safePage = Math.min(tablePage, totalPages);
          return (
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 text-xs">
              <span className="font-medium text-slate-500">
                Showing {(safePage - 1) * ROWS_PER_PAGE + 1}–
                {Math.min(safePage * ROWS_PER_PAGE, filteredRecords.length)} of {filteredRecords.length}{" "}
                survey records
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={safePage <= 1}
                  onClick={() => setTablePage((p) => Math.max(1, p - 1))}
                  className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 font-bold text-slate-700 hover:bg-slate-50 disabled:opacity-40"
                >
                  Prev
                </button>
                <span className="px-2 font-bold text-slate-700">
                  Page {safePage} / {totalPages}
                </span>
                <button
                  type="button"
                  disabled={safePage >= totalPages}
                  onClick={() => setTablePage((p) => Math.min(totalPages, p + 1))}
                  className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 font-bold text-slate-700 hover:bg-slate-50 disabled:opacity-40"
                >
                  Next
                </button>
              </div>
            </div>
          );
        })()}
      </section>

      {/* SECTION 5: SURVEY COMPARISON CHART & ANOMALY INSPECTOR */}
      <section className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Survey Comparison Analytics */}
        <div
          id="survey-comparison-section"
          className="bw-glass-card rounded-[24px] p-5 lg:col-span-6"
        >
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="font-display text-base font-bold text-slate-900">
                Survey Comparison Analytics
              </h3>
              <p className="text-xs font-medium text-slate-500">
                Comparing {prevSurvey?.id || "—"} vs {latestSurvey?.id || "—"}
              </p>
            </div>
            <div className="flex items-center gap-2 text-xs font-bold">
              <span className="rounded-lg bg-emerald-100 px-2.5 py-1 text-emerald-800">
                Area: {comparison.areaPct >= 0 ? "+" : ""}
                {comparison.areaPct}%
              </span>
              <span className="rounded-lg bg-sky-100 px-2.5 py-1 text-sky-800">
                Vol: {comparison.volPct >= 0 ? "+" : ""}
                {comparison.volPct}%
              </span>
            </div>
          </div>

          <div className="h-[195px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={comparison.chartData}
                margin={{ top: 10, right: 16, left: -12, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="metric" tick={{ fontSize: 12, fill: "#475569" }} />
                <YAxis tick={{ fontSize: 11, fill: "#64748b" }} />
                <Tooltip
                  contentStyle={{
                    borderRadius: "12px",
                    border: "1px solid #e2e8f0",
                    fontSize: "12px",
                  }}
                />
                <Legend wrapperStyle={{ fontSize: "12px" }} />
                <Bar dataKey="Previous" fill="#94a3b8" radius={[6, 6, 0, 0]} />
                <Bar dataKey="Latest" fill="#0d9488" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>

          {comparisonPool.length < 2 && (
            <div className="mb-2 rounded-xl bg-amber-50/80 px-3 py-1.5 text-[11px] font-semibold text-amber-800">
              {comparisonPool.length === 0
                ? "No surveys available in current project scope to compare."
                : "Only 1 survey in current project scope — add another survey to compare changes across records."}
            </div>
          )}

          {prevSurvey && latestSurvey && (
            <div className="mt-3 grid grid-cols-3 gap-2 rounded-2xl bg-slate-50/90 p-2.5 text-center text-[11px]">
              <div>
                <div className="font-semibold text-slate-500">Prev RL ({prevSurvey.id})</div>
                <div className="font-bold text-slate-800">
                  {Number.isFinite(Number(prevSurvey.rl)) ? `${Number(prevSurvey.rl).toFixed(2)} m` : "—"}
                </div>
              </div>
              <div>
                <div className="font-semibold text-slate-500">Latest RL ({latestSurvey.id})</div>
                <div className="font-bold text-emerald-800">
                  {Number.isFinite(Number(latestSurvey.rl)) ? `${Number(latestSurvey.rl).toFixed(2)} m` : "—"}
                </div>
              </div>
              <div>
                <div className="font-semibold text-slate-500">&Delta;RL Elevation</div>
                <div
                  className={`font-extrabold ${
                    comparison.rlDiff >= 0 ? "text-emerald-700" : "text-rose-600"
                  }`}
                >
                  {comparison.rlDiff >= 0 ? "+" : ""}
                  {comparison.rlDiff.toFixed(2)} m
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Anomaly Detection Inspector */}
        <div
          id="anomaly-inspector"
          className="bw-glass-card rounded-[24px] p-5 lg:col-span-6"
        >
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="font-display text-base font-bold text-slate-900">
                Rule-Based Anomaly Inspector
              </h3>
              <p className="text-xs font-medium text-slate-500">
                Checks missing values, invalid dimensions, duplicate IDs &amp; &Delta;RL &gt; &plusmn;
                {anomalyToleranceRL} m
              </p>
            </div>
            <span
              className={`rounded-full px-3 py-1 text-xs font-bold ${
                scopedAnomalies.length
                  ? "bg-rose-100 text-rose-700"
                  : "bg-emerald-100 text-emerald-700"
              }`}
            >
              {scopedAnomalies.length} Detected
            </span>
          </div>

          <div className="flex max-h-[245px] flex-col gap-2.5 overflow-y-auto">
            {scopedAnomalies.length === 0 ? (
              <div className="flex flex-col items-center justify-center rounded-2xl bg-emerald-50/70 py-10 text-center">
                <CheckCircle2 className="mb-2 h-7 w-7 text-emerald-600" />
                <div className="text-xs font-bold text-emerald-800">
                  No survey anomalies detected at current tolerance (&plusmn;{anomalyToleranceRL} m).
                </div>
              </div>
            ) : (
              scopedAnomalies.map((an, idx) => (
                <div
                  key={`${an.recordId}-${idx}`}
                  className="flex items-start justify-between gap-3 rounded-2xl border border-rose-200 bg-rose-50/70 p-3 text-xs"
                >
                  <div className="flex items-start gap-2.5">
                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
                    <div>
                      <div className="font-bold text-slate-900">
                        {an.recordId} &bull; {an.location}
                      </div>
                      <ul className="mt-1 list-disc pl-4 text-[11px] font-medium text-rose-800">
                        {an.issues.map((iss, i) => (
                          <li key={i}>{iss}</li>
                        ))}
                      </ul>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      const rec = surveyRecords.find((r) => r.id === an.recordId);
                      if (rec) {
                        setEditingRecord(rec);
                        setEntryModalOpen(true);
                      }
                    }}
                    className="no-print shrink-0 rounded-xl border border-rose-200 bg-white px-2.5 py-1 text-[11px] font-bold text-rose-700 hover:bg-rose-100"
                  >
                    Fix Record
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      </section>

      {/* SECTION 6: BENCHMARK REGISTRY & ELEVATION HISTORY */}
      <section className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Benchmark Registry */}
        <div
          id="benchmark-registry"
          className="bw-glass-card rounded-[24px] p-5 lg:col-span-7"
        >
          <div className="mb-3 flex items-center justify-between">
            <div>
              <h3 className="font-display text-base font-bold text-slate-900">
                Benchmark Registry
              </h3>
              <p className="text-xs font-medium text-slate-500">
                Manage reference GTS / TBM benchmarks across sites
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setEditingBenchmark(null);
                setBmModalOpen(true);
              }}
              className="no-print inline-flex items-center gap-1 rounded-xl bg-emerald-700 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-800"
            >
              <Plus className="h-3.5 w-3.5" />
              Add Benchmark
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[520px] border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-[10.5px] font-bold text-slate-400 uppercase">
                  <th className="py-2 pr-3">BM ID</th>
                  <th className="py-2 pr-3">Location</th>
                  <th className="py-2 pr-3">RL (m)</th>
                  <th className="py-2 pr-3">Last Verified</th>
                  <th className="py-2 pr-3">Status</th>
                  <th className="no-print py-2 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {scopedBenchmarks.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-6 text-center font-semibold text-slate-500">
                      No benchmarks found for this project scope.
                    </td>
                  </tr>
                ) : (
                  scopedBenchmarks.map((bm) => (
                  <tr key={bm.id} className="hover:bg-emerald-50/35">
                    <td className="py-2.5 pr-3 font-extrabold text-slate-900">{bm.id}</td>
                    <td className="py-2.5 pr-3 font-semibold text-slate-700">{bm.location}</td>
                    <td className="py-2.5 pr-3 font-bold text-emerald-800">
                      {Number.isFinite(Number(bm.rl)) ? `${Number(bm.rl).toFixed(3)} m` : "—"}
                    </td>
                    <td className="py-2.5 pr-3 text-slate-500">{bm.lastVerified}</td>
                    <td className="py-2.5 pr-3">
                      <span
                        className={`rounded-lg px-2 py-0.5 text-[10.5px] font-bold ${
                          bm.status === "Verified"
                            ? "bg-emerald-100 text-emerald-700"
                            : "bg-amber-100 text-amber-700"
                        }`}
                      >
                        {bm.status}
                      </span>
                    </td>
                    <td className="no-print py-2.5 text-right">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingBenchmark(bm);
                            setBmModalOpen(true);
                          }}
                          className="rounded-lg p-1.5 text-emerald-700 hover:bg-emerald-50"
                          title="Edit benchmark"
                        >
                          <Edit3 className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setDeleteTarget({
                              type: "benchmark",
                              id: bm.id,
                              label: `${bm.id} (${bm.location})`,
                            })
                          }
                          className="rounded-lg p-1.5 text-rose-600 hover:bg-rose-50"
                          title="Delete benchmark"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Saved Elevation Calculations */}
        <div
          id="elevation-history"
          className="bw-glass-card rounded-[24px] p-5 lg:col-span-5"
        >
          <div className="mb-3 flex items-center justify-between">
            <div>
              <h3 className="font-display text-base font-bold text-slate-900">
                Saved Elevation Calculations
              </h3>
              <p className="text-xs font-medium text-slate-500">
                Rise &amp; fall logs saved from the calculator
              </p>
            </div>
            <span className="rounded-xl bg-emerald-50 px-2.5 py-1 text-xs font-bold text-emerald-800">
              {scopedElevationCalcs.length} Logs
            </span>
          </div>

          <div className="flex max-h-[240px] flex-col gap-2 overflow-y-auto">
            {scopedElevationCalcs.length === 0 ? (
              <div className="rounded-2xl bg-slate-50 py-8 text-center text-xs font-semibold text-slate-500">
                No elevation calculations saved yet for this scope. Use the calculator above to log a rise/fall check.
              </div>
            ) : (
              scopedElevationCalcs.map((calc) => (
                <div
                  key={calc.id}
                  className="flex items-center justify-between gap-2 rounded-2xl border border-slate-100 bg-white/85 p-3 text-xs"
                >
                  <div className="min-w-0">
                    <div className="font-bold text-slate-800">
                      {Number(calc.pointARl).toFixed(2)} m &rarr; {Number(calc.pointBRl).toFixed(2)} m
                    </div>
                    <div className="truncate text-[11px] text-slate-400">
                      {calc.pointALabel} to {calc.pointBLabel} &bull; {calc.savedAt}
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-1.5">
                    <span
                      className={`rounded-xl px-2.5 py-1 font-display text-xs font-extrabold ${
                        calc.difference >= 0
                          ? "bg-emerald-100 text-emerald-800"
                          : "bg-rose-100 text-rose-800"
                      }`}
                    >
                      {calc.difference > 0 ? "+" : ""}
                      {calc.difference.toFixed(2)} m ({calc.trend})
                    </span>
                    <button
                      type="button"
                      onClick={() => deleteElevationCalculation(calc.id)}
                      className="no-print rounded-lg p-1 text-rose-500 hover:bg-rose-50"
                      title="Delete saved calculation"
                      aria-label="Delete saved calculation"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </section>

      {/* SECTION 7: PROJECT-WISE MEASUREMENT SUMMARY & REPORTS (CSV + PRINT) */}
      <section className="bw-glass-card rounded-[24px] p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-100 text-amber-700">
              <FileSpreadsheet className="h-4.5 w-4.5" />
            </span>
            <div>
              <h3 className="font-display text-base font-bold text-slate-900">
                Survey Reports &amp; Project-Wise Summary
              </h3>
              <p className="text-xs font-medium text-slate-500">
                Consolidated area, volume &amp; accuracy breakdown across all sites
              </p>
            </div>
          </div>

          <div className="no-print flex items-center gap-2">
            <button
              type="button"
              onClick={handleExportCSV}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-700 px-3.5 py-2 text-xs font-bold text-white shadow-xs transition hover:bg-emerald-800"
            >
              <Download className="h-3.5 w-3.5" />
              Export CSV
            </button>
            <button
              type="button"
              onClick={handlePrintReport}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 shadow-2xs transition hover:bg-slate-50"
            >
              <Printer className="h-3.5 w-3.5" />
              Print Report
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[600px] border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-[10.5px] font-bold text-slate-400 uppercase">
                <th className="py-2 pr-3">Project</th>
                <th className="py-2 pr-3">Location</th>
                <th className="py-2 pr-3">Surveys</th>
                <th className="py-2 pr-3">Total Area</th>
                <th className="py-2 pr-3">Total Volume</th>
                <th className="py-2 text-right">Avg Accuracy</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {projectSummaries.map((row) => (
                <tr
                  key={row.id}
                  className={`hover:bg-slate-50/70 ${
                    projectScope === row.id ? "bg-emerald-50/50" : ""
                  }`}
                >
                  <td className="py-2.5 pr-3 font-bold text-slate-800">{row.name}</td>
                  <td className="py-2.5 pr-3 text-slate-500">{row.location}</td>
                  <td className="py-2.5 pr-3 font-bold text-slate-800">{row.count}</td>
                  <td className="py-2.5 pr-3 font-bold text-emerald-800">
                    {row.totalArea.toLocaleString()} m&sup2;
                  </td>
                  <td className="py-2.5 pr-3 font-bold text-sky-800">
                    {row.totalVol.toLocaleString()} m&sup3;
                  </td>
                  <td className="py-2.5 text-right font-extrabold text-violet-700">
                    {row.avgAcc === "—" ? "—" : `${row.avgAcc}%`}
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr className="border-t-2 border-slate-200 bg-slate-50/80 font-extrabold text-slate-900">
                <td className="py-2.5 pr-3">Portfolio Total</td>
                <td className="py-2.5 pr-3 text-slate-500">{projects.length} Sites</td>
                <td className="py-2.5 pr-3">{portfolioReportTotals.count}</td>
                <td className="py-2.5 pr-3 text-emerald-800">
                  {portfolioReportTotals.totalArea.toLocaleString()} m&sup2;
                </td>
                <td className="py-2.5 pr-3 text-sky-800">
                  {portfolioReportTotals.totalVol.toLocaleString()} m&sup3;
                </td>
                <td className="py-2.5 text-right text-violet-700">
                  {portfolioReportTotals.avgAcc === "—" ? "—" : `${portfolioReportTotals.avgAcc}%`}
                </td>
              </tr>
            </tfoot>
          </table>
        </div>
      </section>

      {/* Modals */}
      <SurveyEntryModal
        open={entryModalOpen}
        initialRecord={editingRecord}
        defaultSurveyType={defaultSurveyType}
        defaultProjectId={projectScope === "ALL" ? undefined : projectScope}
        onClose={() => {
          setEntryModalOpen(false);
          setEditingRecord(null);
        }}
      />
      <SurveyViewModal
        record={viewingRecord}
        onClose={() => setViewingRecord(null)}
        onEdit={(rec) => {
          setEditingRecord(rec);
          setEntryModalOpen(true);
        }}
      />
      <BenchmarkModal
        open={bmModalOpen}
        initialBenchmark={editingBenchmark}
        defaultProjectId={projectScope === "ALL" ? undefined : projectScope}
        onClose={() => {
          setBmModalOpen(false);
          setEditingBenchmark(null);
        }}
      />

      {deleteTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
        >
          <div className="bw-glass-card w-full max-w-md rounded-[24px] bg-white p-5 shadow-2xl">
            <h3 className="font-display text-base font-bold text-slate-900">
              Confirm Delete {deleteTarget.type === "survey" ? "Survey Record" : "Benchmark"}
            </h3>
            <p className="mt-2 text-xs font-medium text-slate-600">
              Are you sure you want to delete <strong>{deleteTarget.label}</strong>?
              {deleteTarget.type === "benchmark"
                ? " Referenced benchmarks cannot be deleted while linked to survey records."
                : " This action cannot be undone."}
            </p>
            <div className="mt-4 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="rounded-xl border border-slate-200 px-4 py-1.5 text-xs font-bold text-slate-600 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  if (deleteTarget.type === "survey") {
                    deleteSurveyRecord(deleteTarget.id);
                  } else {
                    deleteBenchmark(deleteTarget.id);
                  }
                  setDeleteTarget(null);
                }}
                className="rounded-xl bg-rose-600 px-4 py-1.5 text-xs font-bold text-white hover:bg-rose-700"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
