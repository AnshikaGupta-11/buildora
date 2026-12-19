import React from "react";
import { useNavigate } from "react-router-dom";
import {
  AlertTriangle,
  ArrowLeft,
  Droplets,
  Layers,
  Package,
  TrendingUp,
  Users,
} from "lucide-react";
import { SIDEBAR_NAV_ITEMS } from "../constants/navigation";
import { useBuildWise } from "../context/BuildWiseContext";
import ReportsCenter from "../components/reports/ReportsCenter";
import SettingsCenter from "../components/settings/SettingsCenter";

export default function ModulePlaceholderPage({ moduleId, onOpenModal }) {
  const navigate = useNavigate();
  const {
    projects,
    selectedProject,
    setSelectedProjectId,
    materials,
    workforce,
    todayActivities,
    curingSummary,
    kpis,
  } = useBuildWise();

  const mod = SIDEBAR_NAV_ITEMS.find((item) => item.id === moduleId);
  const Icon = mod?.icon || Layers;

  const modalMap = {
    materials: { key: "addMaterial", label: "Restock Material" },
    workers: { key: "markAttendance", label: "Mark Attendance" },
    curing: { key: "logCuring", label: "Log Curing Activity" },
    progress: { key: "addProject", label: "Add New Project" },
  };

  const quickAction = modalMap[moduleId];

  return (
    <div className="mt-5 flex flex-col gap-5 pb-8">
      <div className="bw-glass-card rounded-[24px] p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <span className="flex h-13 w-13 items-center justify-center rounded-2xl bg-gradient-to-br from-[#1b3b6f] to-sky-500 text-white shadow-md">
              <Icon className="h-6 w-6" />
            </span>
            <div>
              <span className="inline-flex items-center gap-1 rounded-full bg-blue-50 px-2.5 py-0.5 text-[10.5px] font-bold text-[#1b3b6f]">
                BUILDORA LIVE TELEMETRY
              </span>
              <h1 className="font-display mt-1 text-2xl font-extrabold text-slate-900">
                {mod?.label}
              </h1>
              <p className="text-xs font-medium text-slate-500">
                {mod?.tagline} &bull; Active Site: {selectedProject?.name}
              </p>
            </div>
          </div>

          <div className="no-print flex items-center gap-2.5">
            {quickAction && (
              <button
                type="button"
                onClick={() => onOpenModal(quickAction.key)}
                className="rounded-xl bg-[#1b3b6f] px-4 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-[#234b8e]"
              >
                {quickAction.label}
              </button>
            )}
            <button
              type="button"
              onClick={() => navigate("/")}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Back to Dashboard
            </button>
          </div>
        </div>
      </div>

      {moduleId === "settings" && <SettingsCenter />}

      {moduleId === "materials" && (
        <div className="bw-glass-card rounded-[24px] p-6">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="font-display text-base font-bold text-slate-800">
                Site Material Inventory ({materials.length} Items)
              </h2>
              <p className="text-xs text-slate-500">
                Overall Material Availability: <strong>{kpis.materialAvailability}%</strong>
              </p>
            </div>
            <Package className="h-5 w-5 text-blue-600" />
          </div>
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {materials.map((mat) => {
              const pct = Math.min(100, Math.round((mat.stock / mat.maxCapacity) * 100));
              const isLow = mat.stock < mat.minThreshold;
              return (
                <div
                  key={mat.id}
                  className={`rounded-2xl border p-4 ${
                    isLow ? "border-rose-200 bg-rose-50/70" : "border-slate-100 bg-white/90"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-bold text-slate-800">{mat.name}</span>
                    {isLow ? (
                      <span className="inline-flex items-center gap-1 rounded-md bg-rose-100 px-2 py-0.5 text-[10.5px] font-bold text-rose-700">
                        <AlertTriangle className="h-3 w-3" /> Low Stock
                      </span>
                    ) : (
                      <span className="rounded-md bg-emerald-100 px-2 py-0.5 text-[10.5px] font-bold text-emerald-700">
                        Healthy
                      </span>
                    )}
                  </div>
                  <div className="mt-1 text-xs text-slate-500">Supplier: {mat.supplier}</div>
                  <div className="mt-2 flex items-center justify-between text-xs font-bold">
                    <span>
                      {mat.stock.toLocaleString()} / {mat.maxCapacity.toLocaleString()} {mat.unit}
                    </span>
                    <span>{pct}%</span>
                  </div>
                  <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-slate-200/80">
                    <div
                      className={`h-full rounded-full ${isLow ? "bg-rose-500" : "bg-blue-600"}`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {moduleId === "workers" && (
        <div className="bw-glass-card rounded-[24px] p-6">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="font-display text-base font-bold text-slate-800">
                Workforce Trade Allocation
              </h2>
              <p className="text-xs text-slate-500">
                {workforce.presentWorkers} / {workforce.totalWorkers} present today ({kpis.attendancePct}% attendance)
              </p>
            </div>
            <Users className="h-5 w-5 text-violet-600" />
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {workforce.distribution.map((trade) => (
              <div key={trade.role} className="rounded-2xl border border-slate-100 bg-white/90 p-4">
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-2 text-sm font-bold text-slate-800">
                    <span className="h-3 w-3 rounded-full" style={{ backgroundColor: trade.color }} />
                    {trade.role}
                  </span>
                  <span className="text-xs font-extrabold text-slate-900">
                    {trade.present}/{trade.count}
                  </span>
                </div>
                <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-100">
                  <div
                    className="h-full rounded-full"
                    style={{
                      width: `${trade.count ? Math.round((trade.present / trade.count) * 100) : 0}%`,
                      backgroundColor: trade.color,
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {moduleId === "curing" && (
        <div className="bw-glass-card rounded-[24px] p-6">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="font-display text-base font-bold text-slate-800">
                Concrete Curing &amp; Daily Site Schedule
              </h2>
              <p className="text-xs text-slate-500">
                Active curing logs and scheduled concrete QA checks
              </p>
            </div>
            <Droplets className="h-5 w-5 text-emerald-600" />
          </div>
          <div className="flex flex-col gap-2.5">
            {todayActivities.map((act) => (
              <div
                key={act.id}
                className="flex items-center justify-between rounded-2xl border border-slate-100 bg-white/90 p-3.5 text-xs"
              >
                <div>
                  <div className="font-bold text-slate-800">{act.title}</div>
                  <div className="text-[11px] text-slate-500">
                    {act.module} &bull; {act.meta}
                  </div>
                </div>
                <span className="rounded-lg bg-emerald-100 px-2.5 py-1 font-bold text-emerald-700">
                  {act.status}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {moduleId === "progress" && (
        <div className="flex flex-col gap-5">
          <div className="bw-glass-card rounded-[24px] p-6">
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h2 className="font-display text-base font-bold text-slate-800">
                  Portfolio Progress &amp; Structural Milestones
                </h2>
                <p className="text-xs text-slate-500">
                  Overall portfolio completion: <strong>{kpis.overallProgress}%</strong> across {projects.length} sites
                </p>
              </div>
              <TrendingUp className="h-5 w-5 text-sky-600" />
            </div>
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              {projects.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setSelectedProjectId(p.id)}
                  className={`rounded-2xl border p-4 text-left transition ${
                    p.id === selectedProject?.id
                      ? "border-blue-300 bg-blue-50/70"
                      : "border-slate-100 bg-white/90 hover:border-slate-200"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-bold text-slate-900">{p.name}</span>
                    <span className="text-xs font-extrabold text-[#1b3b6f]">{p.progress}%</span>
                  </div>
                  <div className="mt-1 text-xs text-slate-500">
                    {p.location} &bull; {p.status} &bull; Target: {p.expectedCompletion}
                  </div>
                  <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="h-full rounded-full bg-blue-600"
                      style={{ width: `${p.progress}%` }}
                    />
                  </div>
                </button>
              ))}
            </div>
          </div>

          <div className="bw-glass-card rounded-[24px] p-6">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-base font-bold text-slate-800">
                  Concrete Curing Quality Progress (Separate QA Metric)
                </h2>
                <p className="text-xs text-slate-500">
                  Tracked independently from overall construction progress: <strong>{curingSummary?.overallCompletionPct ?? 0}%</strong> overall curing cycle completion ({curingSummary?.activePoursCount ?? 0} active pours)
                </p>
              </div>
              <button
                type="button"
                onClick={() => navigate("/curing")}
                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-700 px-3.5 py-2 text-xs font-bold text-white hover:bg-emerald-800"
              >
                <Droplets className="h-3.5 w-3.5" />
                Open Curing Assistant
              </button>
            </div>
            <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
              {(curingSummary?.projectProgressList || []).map((cp) => (
                <div
                  key={cp.projectId}
                  className="rounded-2xl border border-emerald-100 bg-emerald-50/50 p-4"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-900">{cp.projectName}</span>
                    <span className="text-xs font-extrabold text-emerald-800">{cp.progressPct}%</span>
                  </div>
                  <div className="mt-1 text-[11px] text-slate-500">
                    {cp.pourCount} pours ({cp.activeCount} active) &bull; Compliance:{" "}
                    {cp.compliancePct !== null ? `${cp.compliancePct}%` : "—"}
                  </div>
                  <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-white">
                    <div
                      className="h-full rounded-full bg-emerald-600"
                      style={{ width: `${cp.progressPct}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {moduleId === "reports" && <ReportsCenter />}
    </div>
  );
}
