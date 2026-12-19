import React, { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import {
  AlertTriangle,
  ArrowRight,
  BarChart3,
  Bell,
  Box,
  CalendarClock,
  CheckCircle2,
  Clock,
  Download,
  History,
  LayoutGrid,
  Plus,
  XCircle,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { useBuildWise } from "../context/BuildWiseContext";
import {
  InventoryFeatureIcon,
  InwardOutwardFeatureIcon,
  MaterialBoxesHeroIcon,
  MaterialCategoryThumbnail,
  MaterialPlannerFeatureIcon,
  PurchaseSupplierFeatureIcon,
  StockAlertsFeatureIcon,
  UsageWastageFeatureIcon,
} from "../components/materials/MaterialArtwork";
import {
  ConfirmDeleteModal,
  MaterialDetailModal,
  MaterialFormModal,
  MaterialPlanModal,
  PurchaseOrderModal,
  ReceivePOModal,
  StockMovementModal,
  SupplierDetailModal,
  SupplierFormModal,
  UsageWastageModal,
} from "../components/materials/MaterialModals";
import {
  InventorySection,
  InwardOutwardSection,
  MaterialPlannerSection,
  PurchaseSupplierSection,
  StockAlertsSection,
  UsageWastageSection,
} from "../components/materials/MaterialSubModules";
import {
  formatCompactINR,
  formatRelativeTime,
  getMaterialStockStatus,
  getMaterialTotalValue,
  getPlanAvailability,
  getRecommendedReorderQty,
} from "../utils/materialHelpers";
import { getLocalDateStr } from "../utils/workerHelpers";

const MODULE_TABS = [
  { id: "overview", label: "Overview", icon: LayoutGrid },
  { id: "inventory", label: "Inventory" },
  { id: "movements", label: "Inward / Outward" },
  { id: "alerts", label: "Stock Alerts" },
  { id: "procurement", label: "Purchase & Supplier" },
  { id: "usage", label: "Usage & Wastage" },
  { id: "planner", label: "Material Planner" },
];

const FEATURE_CARDS = [
  {
    id: "inventory",
    title: "Inventory",
    description: "View & manage material stock.",
    Icon: InventoryFeatureIcon,
    tint: "from-sky-50/90 via-blue-50/80 to-blue-100/70 border-blue-200/70",
    btn: "bg-blue-600 hover:bg-blue-700",
  },
  {
    id: "movements",
    title: "Inward / Outward",
    description: "Record material received or issued.",
    Icon: InwardOutwardFeatureIcon,
    tint: "from-indigo-50/90 via-violet-50/75 to-indigo-100/70 border-indigo-200/70",
    btn: "bg-indigo-600 hover:bg-indigo-700",
  },
  {
    id: "alerts",
    title: "Stock Alerts",
    description: "Get low stock notifications.",
    Icon: StockAlertsFeatureIcon,
    tint: "from-amber-50/90 via-orange-50/75 to-amber-100/70 border-amber-200/70",
    btn: "bg-orange-500 hover:bg-orange-600",
  },
  {
    id: "procurement",
    title: "Purchase & Supplier",
    description: "Manage suppliers and create purchase orders.",
    Icon: PurchaseSupplierFeatureIcon,
    tint: "from-blue-50/90 via-indigo-50/75 to-violet-100/70 border-indigo-200/70",
    btn: "bg-violet-600 hover:bg-violet-700",
  },
  {
    id: "usage",
    title: "Usage & Wastage",
    description: "Track material consumption & waste.",
    Icon: UsageWastageFeatureIcon,
    tint: "from-emerald-50/90 via-teal-50/75 to-emerald-100/70 border-emerald-200/70",
    btn: "bg-emerald-600 hover:bg-emerald-700",
  },
  {
    id: "planner",
    title: "Material Planner",
    description: "Check material for upcoming activities.",
    Icon: MaterialPlannerFeatureIcon,
    tint: "from-sky-50/90 via-cyan-50/75 to-sky-100/70 border-sky-200/70",
    btn: "bg-sky-600 hover:bg-sky-700",
  },
];

export default function MaterialManagementPage() {
  const {
    projects,
    materials,
    materialTransactions,
    purchaseOrders,
    materialUsageLogs,
    materialPlans,
    deleteMaterialItem,
    deleteSupplier,
    deleteMaterialPlan,
    showToast,
  } = useBuildWise();

  const [searchParams, setSearchParams] = useSearchParams();
  const initialTab = searchParams.get("tab") || "overview";
  const [activeTab, setActiveTab] = useState(
    MODULE_TABS.some((t) => t.id === initialTab) ? initialTab : "overview"
  );
  const [projectScope, setProjectScope] = useState("ALL");
  const [overviewTrendRange, setOverviewTrendRange] = useState("30d");

  // Sync URL ?tab= when navigating via Header search, Sidebar, or Browser Back/Forward
  useEffect(() => {
    const paramTab = searchParams.get("tab");
    const nextTab =
      paramTab && MODULE_TABS.some((t) => t.id === paramTab) ? paramTab : "overview";
    setActiveTab(nextTab);
  }, [searchParams]);

  const switchTab = (tabId) => {
    setActiveTab(tabId);
    if (tabId === "overview") setSearchParams({});
    else setSearchParams({ tab: tabId });
  };

  // Modals state
  const [matFormState, setMatFormState] = useState({ open: false, editing: null });
  const [viewingMaterial, setViewingMaterial] = useState(null);
  const [movementModal, setMovementModal] = useState({ open: false, mode: "Inward", material: null });
  const [poModal, setPoModal] = useState({ open: false, editing: null, prefill: null });
  const [receivingPO, setReceivingPO] = useState(null);
  const [supplierForm, setSupplierForm] = useState({ open: false, editing: null });
  const [viewingSupplier, setViewingSupplier] = useState(null);
  const [usageModal, setUsageModal] = useState({ open: false, defaultType: "Consumed" });
  const [planModal, setPlanModal] = useState({ open: false, editing: null });
  const [deleteTarget, setDeleteTarget] = useState(null);

  // Scoped datasets by project selector
  const scopedMaterials = useMemo(
    () =>
      projectScope === "ALL"
        ? materials
        : materials.filter((m) => m.projectId === projectScope),
    [materials, projectScope]
  );

  const scopedTransactions = useMemo(
    () =>
      projectScope === "ALL"
        ? materialTransactions
        : materialTransactions.filter((t) => t.projectId === projectScope),
    [materialTransactions, projectScope]
  );

  const scopedPOs = useMemo(
    () =>
      projectScope === "ALL"
        ? purchaseOrders
        : purchaseOrders.filter((p) => p.projectId === projectScope),
    [purchaseOrders, projectScope]
  );

  const scopedUsageLogs = useMemo(
    () =>
      projectScope === "ALL"
        ? materialUsageLogs
        : materialUsageLogs.filter((u) => u.projectId === projectScope),
    [materialUsageLogs, projectScope]
  );

  const scopedPlans = useMemo(
    () =>
      projectScope === "ALL"
        ? materialPlans
        : materialPlans.filter((p) => p.projectId === projectScope),
    [materialPlans, projectScope]
  );

  // Dynamic KPIs for the 4 Hero KPI cards
  const scopedKpis = useMemo(() => {
    let inStock = 0;
    let lowStock = 0;
    let outOfStock = 0;
    let totalValue = 0;

    scopedMaterials.forEach((m) => {
      const st = getMaterialStockStatus(m);
      if (st.level === 0) inStock += 1;
      else if (st.level === 3) outOfStock += 1;
      else lowStock += 1;
      totalValue += getMaterialTotalValue(m);
    });

    return {
      total: scopedMaterials.length,
      inStock,
      lowStock,
      outOfStock,
      totalValue,
    };
  }, [scopedMaterials]);

  // Overview: Alert materials sorted by severity
  const urgentAlerts = useMemo(() => {
    return scopedMaterials
      .map((m) => ({
        material: m,
        status: getMaterialStockStatus(m),
        reorderQty: getRecommendedReorderQty(m),
      }))
      .filter((x) => x.status.level > 0)
      .sort((a, b) => b.status.level - a.status.level);
  }, [scopedMaterials]);

  const primaryAlert = urgentAlerts[0] || null;

  // Overview: Upcoming Requirement (grouped by nearest planned activity + date + project)
  const upcomingGroup = useMemo(() => {
    const sorted = [...scopedPlans].sort((a, b) => a.plannedDate.localeCompare(b.plannedDate));
    if (!sorted.length) return { activityName: "No Upcoming Plan", rows: [] };
    const first = sorted[0];
    const rows = sorted
      .filter(
        (p) =>
          p.activityName === first.activityName &&
          p.plannedDate === first.plannedDate &&
          p.projectId === first.projectId
      )
      .slice(0, 4)
      .map((pl) => {
        const mat = materials.find((m) => m.id === pl.materialId);
        const availableQty = mat?.stock ?? 0;
        const avail = getPlanAvailability(pl, availableQty);
        return { ...pl, availableQty, ...avail };
      });
    return { activityName: first.activityName, plannedDate: first.plannedDate, rows };
  }, [scopedPlans, materials]);

  // Overview: Material Usage Trend Chart (Used vs Wasted from actual logs)
  const overviewChartData = useMemo(() => {
    const refDate = new Date(`${getLocalDateStr()}T23:59:59`);
    const daysMap = { "7d": 7, "30d": 30, "90d": 90 };
    const maxDays = daysMap[overviewTrendRange] || 30;
    const logs = scopedUsageLogs.filter((l) => {
      if (!l.date) return true;
      const diffMs = refDate - new Date(`${l.date}T12:00:00`);
      return diffMs >= 0 && diffMs <= maxDays * 86400000;
    });

    const grouped = {};
    logs.forEach((l) => {
      const shortName = (l.materialName || "").split("(")[0].trim().slice(0, 10);
      if (!grouped[l.materialId]) {
        grouped[l.materialId] = { name: shortName, Used: 0, Wasted: 0 };
      }
      if (l.type === "Consumed") grouped[l.materialId].Used += Number(l.quantity || 0);
      else grouped[l.materialId].Wasted += Number(l.quantity || 0);
    });
    return Object.values(grouped).slice(0, 5);
  }, [scopedUsageLogs, overviewTrendRange]);

  // Overview: Recent Transactions feed (merges Inward/Outward/Return + Wastage logs)
  const recentFeed = useMemo(() => {
    const txnEvents = scopedTransactions.map((t) => ({
      id: t.id,
      title:
        t.type === "Inward"
          ? `Material Received – ${t.materialName.split("(")[0].trim()} (${t.quantity} ${t.unit})`
          : t.type === "Outward"
          ? `Material Issued – ${t.materialName.split("(")[0].trim()} (${t.quantity} ${t.unit})`
          : `Material Returned – ${t.materialName.split("(")[0].trim()} (${t.quantity} ${t.unit})`,
      dot: t.type === "Inward" ? "emerald" : t.type === "Outward" ? "blue" : "sky",
      time: formatRelativeTime(t.timestamp || t.date),
      sortKey: t.timestamp || `${t.date}T12:00:00`,
    }));

    const wasteEvents = scopedUsageLogs
      .filter((u) => u.type === "Wasted")
      .map((u) => ({
        id: u.id,
        title: `Waste Recorded – ${u.materialName.split("(")[0].trim()} (${u.quantity} ${u.unit})`,
        dot: "amber",
        time: formatRelativeTime(`${u.date}T10:00:00`),
        sortKey: `${u.date}T10:00:00`,
      }));

    return [...txnEvents, ...wasteEvents]
      .sort((a, b) => b.sortKey.localeCompare(a.sortKey))
      .slice(0, 4);
  }, [scopedTransactions, scopedUsageLogs]);

  const handleExportMasterSummary = () => {
    if (!scopedMaterials.length) {
      showToast("No materials in current scope to export.", "warning");
      return;
    }
    const headers = ["Material ID", "Name", "Category", "Stock", "Min", "Unit", "Value (INR)", "Status", "Project"];
    const esc = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;
    const rows = scopedMaterials.map((m) =>
      [
        m.id,
        m.name,
        m.category,
        m.stock,
        m.minThreshold,
        m.unit,
        getMaterialTotalValue(m),
        getMaterialStockStatus(m).label,
        m.projectName,
      ]
        .map(esc)
        .join(",")
    );
    const csv = "\uFEFF" + [headers.map(esc).join(","), ...rows].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    const d = new Date();
    const todayLocal = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(
      d.getDate()
    ).padStart(2, "0")}`;
    a.download = `buildwise-materials-summary-${todayLocal}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    showToast("Material summary CSV downloaded.");
  };

  return (
    <div className="mt-3 flex flex-col gap-4 pb-8">
      {/* =====================================================================
          HERO BANNER (Matches Reference Image)
          ===================================================================== */}
      <section className="bw-glass-card relative overflow-hidden rounded-[26px] px-5 py-5 sm:px-6 sm:py-6">
        {/* Blended construction-site background on the right */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 right-0 hidden w-[56%] overflow-hidden md:block"
        >
          <img
            src="/assets/survey-banner.jpg"
            alt=""
            className="h-full w-full object-cover object-right opacity-85"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#eef5ff] via-[#eef5ff]/75 to-transparent" />
        </div>

        <div className="relative z-10 flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
          <div className="flex items-start gap-4 sm:items-center">
            <MaterialBoxesHeroIcon />
            <div>
              <h1 className="font-display text-2xl font-extrabold tracking-tight text-[#0f172a] sm:text-[28px]">
                Material Management
              </h1>
              <p className="mt-0.5 text-xs font-medium text-slate-600 sm:text-[13.5px]">
                Manage inventory, purchase, usage and material planning in one place.
              </p>

              <div className="no-print mt-3 flex flex-wrap items-center gap-2">
                <select
                  value={projectScope}
                  onChange={(e) => setProjectScope(e.target.value)}
                  className="rounded-xl border border-blue-200/80 bg-white/95 px-3 py-1.5 text-xs font-bold text-[#1b3b6f] shadow-2xs outline-none"
                  aria-label="Filter Material Management by Project"
                >
                  <option value="ALL">All Projects ({projects.length} Sites)</option>
                  {projects.map((p) => (
                    <option key={p.id} value={p.id}>{p.name}</option>
                  ))}
                </select>

                <button
                  type="button"
                  onClick={() => setMatFormState({ open: true, editing: null })}
                  className="inline-flex items-center gap-1 rounded-xl bg-[#1b3b6f] px-3 py-1.5 text-xs font-bold text-white shadow-xs transition hover:bg-[#234b8e]"
                >
                  <Plus className="h-3.5 w-3.5" /> Add Material
                </button>

                <button
                  type="button"
                  onClick={() => setMovementModal({ open: true, mode: "Inward", material: null })}
                  className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white/95 px-3 py-1.5 text-xs font-bold text-slate-700 shadow-2xs transition hover:bg-blue-50"
                >
                  Stock Inward / Outward
                </button>

                <button
                  type="button"
                  onClick={handleExportMasterSummary}
                  className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white/95 px-3 py-1.5 text-xs font-bold text-slate-700 shadow-2xs transition hover:bg-slate-50"
                >
                  <Download className="h-3.5 w-3.5" /> Export
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* =====================================================================
          4 KPI CARDS (Total Materials, In Stock, Low Stock, Out of Stock)
          ===================================================================== */}
      <section aria-label="Material Inventory KPIs" className="grid grid-cols-2 gap-3.5 xl:grid-cols-4">
        <button
          type="button"
          onClick={() => switchTab("inventory")}
          className="flex items-center gap-3.5 rounded-[20px] border border-blue-100 bg-gradient-to-r from-white/95 to-blue-50/90 p-4 text-left shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
        >
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-blue-600 text-white shadow-sm">
            <Box className="h-5 w-5" />
          </span>
          <div>
            <div className="font-display text-2xl font-extrabold text-slate-900">
              {scopedKpis.total}
            </div>
            <div className="text-xs font-bold text-slate-700">Total Materials</div>
            <div className="text-[10.5px] font-semibold text-blue-700">
              Value: {formatCompactINR(scopedKpis.totalValue)}
            </div>
          </div>
        </button>

        <button
          type="button"
          onClick={() => switchTab("inventory")}
          className="flex items-center gap-3.5 rounded-[20px] border border-emerald-100 bg-gradient-to-r from-white/95 to-emerald-50/90 p-4 text-left shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
        >
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-emerald-500 text-white shadow-sm">
            <CheckCircle2 className="h-5 w-5" />
          </span>
          <div>
            <div className="font-display text-2xl font-extrabold text-slate-900">
              {scopedKpis.inStock}
            </div>
            <div className="text-xs font-bold text-slate-700">In Stock</div>
            <div className="text-[10.5px] font-semibold text-emerald-700">Above min threshold</div>
          </div>
        </button>

        <button
          type="button"
          onClick={() => switchTab("alerts")}
          className="flex items-center gap-3.5 rounded-[20px] border border-amber-100 bg-gradient-to-r from-white/95 to-amber-50/90 p-4 text-left shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
        >
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-amber-500 text-white shadow-sm">
            <AlertTriangle className="h-5 w-5" />
          </span>
          <div>
            <div className="font-display text-2xl font-extrabold text-slate-900">
              {scopedKpis.lowStock}
            </div>
            <div className="text-xs font-bold text-slate-700">Low Stock</div>
            <div className="text-[10.5px] font-semibold text-amber-700">Reorder recommended</div>
          </div>
        </button>

        <button
          type="button"
          onClick={() => switchTab("alerts")}
          className="flex items-center gap-3.5 rounded-[20px] border border-rose-100 bg-gradient-to-r from-white/95 to-rose-50/90 p-4 text-left shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
        >
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-rose-500 text-white shadow-sm">
            <XCircle className="h-5 w-5" />
          </span>
          <div>
            <div className="font-display text-2xl font-extrabold text-slate-900">
              {scopedKpis.outOfStock}
            </div>
            <div className="text-xs font-bold text-slate-700">Out of Stock</div>
            <div className="text-[10.5px] font-semibold text-rose-700">Immediate action needed</div>
          </div>
        </button>
      </section>

      {/* =====================================================================
          6 FUNCTIONAL NAVIGATION CARDS (Matching Reference Image Dock)
          ===================================================================== */}
      <section aria-label="Material Management Functional Modules" className="bw-module-tray rounded-[26px] p-3.5 sm:p-4">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-6">
          {FEATURE_CARDS.map((card) => {
            const CardIcon = card.Icon;
            const isSelected = activeTab === card.id;
            return (
              <button
                key={card.id}
                type="button"
                onClick={() => switchTab(card.id)}
                className={`group flex flex-col items-center justify-between rounded-[20px] border bg-gradient-to-b px-3 py-3.5 text-center transition-all duration-200 hover:-translate-y-1 hover:shadow-lg ${
                  card.tint
                } ${isSelected ? "ring-2 ring-blue-500 shadow-md" : "shadow-xs"}`}
              >
                <div className="mb-1.5 transition-transform duration-200 group-hover:scale-105">
                  <CardIcon />
                </div>
                <div>
                  <h2 className="font-display text-[13.5px] font-bold text-slate-900">
                    {card.title}
                  </h2>
                  <p className="mt-0.5 text-[10.5px] leading-tight font-medium text-slate-600">
                    {card.description}
                  </p>
                </div>
                <span
                  className={`${card.btn} mt-2.5 inline-flex h-6 w-11 items-center justify-center rounded-full text-white shadow-xs transition-transform group-hover:translate-x-0.5`}
                >
                  <ArrowRight className="h-3.5 w-3.5" />
                </span>
              </button>
            );
          })}
        </div>

        {/* Clean Module Switcher Strip */}
        <div className="no-print mt-3 flex flex-wrap items-center justify-center gap-1.5 border-t border-slate-200/60 pt-2.5">
          {MODULE_TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => switchTab(t.id)}
              className={`rounded-xl px-3 py-1 text-[11.5px] font-bold transition ${
                activeTab === t.id
                  ? "bg-[#1b3b6f] text-white shadow-xs"
                  : "text-slate-600 hover:bg-blue-50 hover:text-[#1b3b6f]"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </section>

      {/* =====================================================================
          MAIN OVERVIEW BENTO LAYOUT (Matches Reference Image)
          ===================================================================== */}
      {activeTab === "overview" && (
        <section className="grid grid-cols-1 gap-4 xl:grid-cols-[1.15fr_1fr_0.95fr]">
          {/* Left: Material Inventory Preview */}
          <div className="bw-glass-card flex flex-col justify-between rounded-[24px] p-4 sm:p-5">
            <div>
              <div className="mb-3 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-blue-100 text-blue-700">
                    <Box className="h-4 w-4" />
                  </span>
                  <h3 className="font-display text-[15.5px] font-bold text-slate-900">
                    Material Inventory
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => switchTab("inventory")}
                  className="inline-flex items-center gap-1 text-xs font-bold text-blue-600 hover:text-blue-800"
                >
                  View All <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full min-w-[410px] border-collapse text-left">
                  <thead>
                    <tr className="border-b border-slate-200/80 text-[11px] font-bold text-slate-400">
                      <th className="py-2 pr-2">Material</th>
                      <th className="py-2 pr-2">Category</th>
                      <th className="py-2 pr-2">Available</th>
                      <th className="py-2 pr-2">Unit</th>
                      <th className="py-2 text-right">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-xs">
                    {scopedMaterials.slice(0, 6).map((mat) => {
                      const st = getMaterialStockStatus(mat);
                      const pillCls =
                        st.tone === "rose"
                          ? "bg-rose-100 text-rose-700"
                          : st.tone === "amber"
                          ? "bg-amber-100 text-amber-800"
                          : "bg-emerald-100 text-emerald-700";
                      return (
                        <tr
                          key={mat.id}
                          onClick={() => setViewingMaterial(mat)}
                          className="cursor-pointer transition hover:bg-blue-50/50"
                        >
                          <td className="py-2.5 pr-2">
                            <div className="flex items-center gap-2">
                              <MaterialCategoryThumbnail category={mat.category} />
                              <span className="font-bold text-slate-800">
                                {mat.name.split("(")[0].trim()}
                              </span>
                            </div>
                          </td>
                          <td className="py-2.5 pr-2 font-medium text-slate-500">{mat.category}</td>
                          <td className="py-2.5 pr-2 font-extrabold text-slate-900">
                            {mat.stock.toLocaleString()}
                          </td>
                          <td className="py-2.5 pr-2 font-medium text-slate-500">{mat.unit}</td>
                          <td className="py-2.5 text-right">
                            <span className={`inline-flex rounded-full px-2 py-0.5 text-[10.5px] font-bold ${pillCls}`}>
                              {st.shortLabel}
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          {/* Middle Column: Stock Alerts + Upcoming Requirement */}
          <div className="flex flex-col gap-4">
            {/* Stock Alerts Card */}
            <div className="bw-glass-card rounded-[24px] p-4 sm:p-5">
              <div className="mb-3 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-amber-100 text-amber-600">
                    <Bell className="h-4 w-4" />
                  </span>
                  <h3 className="font-display text-[15.5px] font-bold text-slate-900">
                    Stock Alerts
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => switchTab("alerts")}
                  className="inline-flex items-center gap-1 text-xs font-bold text-blue-600 hover:text-blue-800"
                >
                  View All <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>

              {primaryAlert ? (
                <div className="rounded-2xl border border-amber-200/80 bg-amber-50/75 p-3.5">
                  <div className="flex items-start gap-2.5">
                    <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-500" />
                    <div className="text-xs">
                      <div className="font-bold text-slate-900">
                        {primaryAlert.material.name} is{" "}
                        {primaryAlert.status.level === 3 ? "out of stock!" : "below minimum level."}
                      </div>
                      <div className="mt-1 font-medium text-slate-600">
                        Current: <strong>{primaryAlert.material.stock} {primaryAlert.material.unit}</strong>{" "}
                        | Minimum: <strong>{primaryAlert.material.minThreshold} {primaryAlert.material.unit}</strong>
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      setPoModal({
                        open: true,
                        editing: null,
                        prefill: {
                          material: primaryAlert.material,
                          qty: primaryAlert.reorderQty,
                          notes: `Reorder triggered from Stock Alert (${primaryAlert.status.label})`,
                        },
                      })
                    }
                    className="mt-3 flex w-full items-center justify-center gap-1.5 rounded-full bg-gradient-to-r from-orange-500 to-amber-500 py-2 text-xs font-bold text-white shadow-sm transition hover:brightness-105"
                  >
                    Create Reorder Request <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              ) : (
                <div className="rounded-2xl bg-emerald-50/80 p-4 text-center text-xs font-bold text-emerald-700">
                  All materials are sufficiently stocked.
                </div>
              )}
            </div>

            {/* Upcoming Requirement Card */}
            <div className="bw-glass-card flex-1 rounded-[24px] p-4 sm:p-5">
              <div className="mb-2.5 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-sky-100 text-sky-600">
                    <CalendarClock className="h-4 w-4" />
                  </span>
                  <h3 className="font-display text-[15.5px] font-bold text-slate-900">
                    Upcoming Requirement
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => switchTab("planner")}
                  className="inline-flex items-center gap-1 text-xs font-bold text-blue-600 hover:text-blue-800"
                >
                  View Plan <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>

              <div className="mb-2.5 flex items-center justify-between rounded-xl bg-amber-50/85 px-3 py-1.5 text-xs">
                <span className="font-bold text-slate-800">
                  Next Activity: <span className="text-[#1b3b6f]">{upcomingGroup.activityName}</span>
                </span>
                {upcomingGroup.plannedDate && (
                  <span className="text-[11px] font-semibold text-slate-500">
                    {upcomingGroup.plannedDate}
                  </span>
                )}
              </div>

              <table className="w-full border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200/80 text-[11px] font-bold text-slate-400">
                    <th className="py-1.5 pr-2">Material</th>
                    <th className="py-1.5 pr-2">Required</th>
                    <th className="py-1.5 pr-2">Available</th>
                    <th className="py-1.5 text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {upcomingGroup.rows.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="py-4 text-center text-slate-500">
                        No planned activities yet.
                      </td>
                    </tr>
                  ) : (
                    upcomingGroup.rows.map((row) => (
                      <tr key={row.id}>
                        <td className="py-2 pr-2 font-bold text-slate-800">
                          {row.materialName.split("(")[0].trim()}
                        </td>
                        <td className="py-2 pr-2 font-semibold text-slate-600">
                          {row.requiredQty} {row.unit}
                        </td>
                        <td className="py-2 pr-2 font-semibold text-slate-700">
                          {row.availableQty} {row.unit}
                        </td>
                        <td className="py-2 text-right">
                          <span
                            className={`inline-flex rounded-full px-2 py-0.5 text-[10.5px] font-bold ${
                              row.tone === "rose"
                                ? "bg-rose-100 text-rose-700"
                                : row.tone === "amber"
                                ? "bg-amber-100 text-amber-800"
                                : "bg-emerald-100 text-emerald-700"
                            }`}
                          >
                            {row.shortLabel}
                          </span>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Right Column: Material Usage Trend + Recent Transactions */}
          <div className="flex flex-col gap-4">
            {/* Material Usage Trend Chart */}
            <div className="bw-glass-card rounded-[24px] p-4 sm:p-5">
              <div className="mb-2 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-blue-100 text-blue-700">
                    <BarChart3 className="h-4 w-4" />
                  </span>
                  <h3 className="font-display text-[15.5px] font-bold text-slate-900">
                    Material Usage Trend
                  </h3>
                </div>
                <select
                  value={overviewTrendRange}
                  onChange={(e) => setOverviewTrendRange(e.target.value)}
                  className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-[11px] font-bold text-slate-700 outline-none"
                  aria-label="Material usage trend date range"
                >
                  <option value="7d">Last 7 Days</option>
                  <option value="30d">Last 30 Days</option>
                  <option value="90d">Last 3 Months</option>
                </select>
              </div>

              <div className="mb-1 flex items-center justify-end gap-3 text-[11px] font-bold text-slate-600">
                <span className="inline-flex items-center gap-1">
                  <span className="h-2.5 w-2.5 rounded-full bg-blue-500" /> Used
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="h-2.5 w-2.5 rounded-full bg-amber-500" /> Wasted
                </span>
              </div>

              <div className="h-[155px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={overviewChartData} margin={{ top: 4, right: 6, left: -20, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="name" tick={{ fontSize: 10, fill: "#64748b" }} />
                    <YAxis tick={{ fontSize: 10, fill: "#64748b" }} />
                    <Tooltip contentStyle={{ borderRadius: "10px", fontSize: "11px" }} />
                    <Bar dataKey="Used" fill="#3b82f6" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="Wasted" fill="#f59e0b" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Recent Transactions */}
            <div className="bw-glass-card flex-1 rounded-[24px] p-4 sm:p-5">
              <div className="mb-3 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-slate-100 text-slate-700">
                    <History className="h-4 w-4" />
                  </span>
                  <h3 className="font-display text-[15.5px] font-bold text-slate-900">
                    Recent Transactions
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => switchTab("movements")}
                  className="inline-flex items-center gap-1 text-xs font-bold text-blue-600 hover:text-blue-800"
                >
                  View All <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>

              <div className="flex flex-col divide-y divide-slate-100 text-xs">
                {recentFeed.map((item) => {
                  const dotCls =
                    item.dot === "emerald"
                      ? "bg-emerald-500 ring-emerald-100"
                      : item.dot === "amber"
                      ? "bg-amber-500 ring-amber-100"
                      : "bg-blue-500 ring-blue-100";
                  return (
                    <div key={item.id} className="flex items-center justify-between gap-2 py-2.5 first:pt-0 last:pb-0">
                      <div className="flex min-w-0 items-center gap-2.5">
                        <span className={`h-2.5 w-2.5 shrink-0 rounded-full ring-4 ${dotCls}`} />
                        <span className="truncate font-semibold text-slate-800">{item.title}</span>
                      </div>
                      <span className="flex shrink-0 items-center gap-1 text-[10.5px] font-medium text-slate-400">
                        <Clock className="h-3 w-3" /> {item.time}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </section>
      )}

      {/* =====================================================================
          DEDICATED SUB-MODULE VIEWS (All 6 Functional Sections)
          ===================================================================== */}
      {activeTab === "inventory" && (
        <InventorySection
          scopedMaterials={scopedMaterials}
          onAddMaterial={() => setMatFormState({ open: true, editing: null })}
          onEditMaterial={(m) => setMatFormState({ open: true, editing: m })}
          onViewMaterial={(m) => setViewingMaterial(m)}
          onDeleteMaterial={(m) =>
            setDeleteTarget({
              type: "material",
              item: m,
              title: `Delete ${m.name}?`,
              message: `Are you sure you want to remove ${m.name} (${m.id}) from active inventory?`,
            })
          }
          onInward={(m) => setMovementModal({ open: true, mode: "Inward", material: m })}
          onOutward={(m) => setMovementModal({ open: true, mode: "Outward", material: m })}
        />
      )}

      {activeTab === "movements" && (
        <InwardOutwardSection
          scopedTransactions={scopedTransactions}
          onOpenMovement={(mode) => setMovementModal({ open: true, mode, material: null })}
        />
      )}

      {activeTab === "alerts" && (
        <StockAlertsSection
          scopedMaterials={scopedMaterials}
          onQuickInward={(m) => setMovementModal({ open: true, mode: "Inward", material: m })}
          onCreateReorder={(m, qty) =>
            setPoModal({
              open: true,
              editing: null,
              prefill: {
                material: m,
                qty,
                notes: `Reorder generated from Stock Alerts (${getMaterialStockStatus(m).label})`,
              },
            })
          }
        />
      )}

      {activeTab === "procurement" && (
        <PurchaseSupplierSection
          scopedPOs={scopedPOs}
          onCreatePO={() => setPoModal({ open: true, editing: null, prefill: null })}
          onEditPO={(po) => setPoModal({ open: true, editing: po, prefill: null })}
          onReceivePO={(po) => setReceivingPO(po)}
          onAddSupplier={() => setSupplierForm({ open: true, editing: null })}
          onEditSupplier={(s) => setSupplierForm({ open: true, editing: s })}
          onViewSupplier={(s) => setViewingSupplier(s)}
          onDeleteSupplier={(s) =>
            setDeleteTarget({
              type: "supplier",
              item: s,
              title: `Delete ${s.companyName}?`,
              message: `Remove supplier ${s.companyName} (${s.id}) from the directory?`,
            })
          }
        />
      )}

      {activeTab === "usage" && (
        <UsageWastageSection
          scopedMaterials={scopedMaterials}
          scopedTransactions={scopedTransactions}
          scopedUsageLogs={scopedUsageLogs}
          onRecordUsage={() => setUsageModal({ open: true, defaultType: "Consumed" })}
          onRecordWastage={() => setUsageModal({ open: true, defaultType: "Wasted" })}
        />
      )}

      {activeTab === "planner" && (
        <MaterialPlannerSection
          scopedPlans={scopedPlans}
          onAddPlan={() => setPlanModal({ open: true, editing: null })}
          onEditPlan={(pl) => setPlanModal({ open: true, editing: pl })}
          onDeletePlan={(pl) =>
            setDeleteTarget({
              type: "plan",
              item: pl,
              title: `Delete ${pl.activityName} plan?`,
              message: `Remove planned requirement for ${pl.requiredQty} ${pl.unit} of ${pl.materialName}?`,
            })
          }
          onCreatePOForShortage={(mat, shortageQty, pl) =>
            setPoModal({
              open: true,
              editing: null,
              prefill: {
                material: mat,
                qty: shortageQty,
                projectId: pl.projectId,
                notes: `Planned requirement for ${pl.activityName} (${pl.plannedDate})`,
              },
            })
          }
        />
      )}

      {/* =====================================================================
          INTERACTIVE MODALS
          ===================================================================== */}
      <MaterialFormModal
        open={matFormState.open}
        editingMaterial={matFormState.editing}
        defaultProjectId={projectScope}
        onClose={() => setMatFormState({ open: false, editing: null })}
      />

      <MaterialDetailModal
        material={viewingMaterial}
        onClose={() => setViewingMaterial(null)}
        onEdit={(m) => setMatFormState({ open: true, editing: m })}
        onInward={(m) => setMovementModal({ open: true, mode: "Inward", material: m })}
        onOutward={(m) => setMovementModal({ open: true, mode: "Outward", material: m })}
        onReorder={(m, qty) =>
          setPoModal({
            open: true,
            editing: null,
            prefill: { material: m, qty, notes: `Reorder from ${m.id} detail view` },
          })
        }
      />

      <StockMovementModal
        open={movementModal.open}
        mode={movementModal.mode}
        preselectedMaterial={movementModal.material}
        defaultProjectId={projectScope}
        onClose={() => setMovementModal({ open: false, mode: "Inward", material: null })}
      />

      <PurchaseOrderModal
        open={poModal.open}
        editingPO={poModal.editing}
        prefill={poModal.prefill}
        onClose={() => setPoModal({ open: false, editing: null, prefill: null })}
      />

      <ReceivePOModal po={receivingPO} onClose={() => setReceivingPO(null)} />

      <SupplierFormModal
        open={supplierForm.open}
        editingSupplier={supplierForm.editing}
        onClose={() => setSupplierForm({ open: false, editing: null })}
      />

      <SupplierDetailModal
        supplier={viewingSupplier}
        onClose={() => setViewingSupplier(null)}
        onEdit={(s) => setSupplierForm({ open: true, editing: s })}
      />

      <UsageWastageModal
        open={usageModal.open}
        defaultType={usageModal.defaultType}
        defaultProjectId={projectScope}
        onClose={() => setUsageModal({ open: false, defaultType: "Consumed" })}
      />

      <MaterialPlanModal
        open={planModal.open}
        editingPlan={planModal.editing}
        defaultProjectId={projectScope}
        onClose={() => setPlanModal({ open: false, editing: null })}
      />

      <ConfirmDeleteModal
        target={deleteTarget}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (!deleteTarget) return;
          if (deleteTarget.type === "material") deleteMaterialItem(deleteTarget.item.id);
          else if (deleteTarget.type === "supplier") deleteSupplier(deleteTarget.item.id);
          else if (deleteTarget.type === "plan") deleteMaterialPlan(deleteTarget.item.id);
          setDeleteTarget(null);
        }}
      />
    </div>
  );
}
