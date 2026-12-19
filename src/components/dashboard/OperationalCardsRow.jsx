import React from "react";
import { useNavigate } from "react-router-dom";
import {
  AlertTriangle,
  ArrowRight,
  Calendar,
  Droplets,
  Package,
  Plus,
  Ruler,
  Users,
  Zap,
} from "lucide-react";
import { useBuildWise } from "../../context/BuildWiseContext";

function getStatusPillStyle(status) {
  switch (status) {
    case "In Progress":
      return "bg-sky-100 text-sky-700 border-sky-200/70";
    case "Pending":
      return "bg-amber-100 text-amber-700 border-amber-200/70";
    case "Completed":
      return "bg-emerald-100 text-emerald-700 border-emerald-200/70";
    default:
      return "bg-slate-100 text-slate-600 border-slate-200/70";
  }
}

function getDotStyle(dotColor) {
  switch (dotColor) {
    case "blue":
      return "bg-blue-500 ring-blue-100";
    case "amber":
      return "bg-amber-500 ring-amber-100";
    case "green":
      return "bg-emerald-500 ring-emerald-100";
    default:
      return "bg-slate-400 ring-slate-100";
  }
}

export default function OperationalCardsRow({
  onOpenModal,
  onScrollToSection,
}) {
  const navigate = useNavigate();
  const { todayActivities, unresolvedAlerts, resolveAlert } = useBuildWise();

  const quickActions = [
    {
      id: "measurement",
      label: "Add Measurement",
      icon: Ruler,
      iconColor: "text-blue-600",
      bgTint: "bg-blue-50",
      modal: "recordMeasurement",
    },
    {
      id: "material",
      label: "Update Stock",
      icon: Package,
      iconColor: "text-amber-600",
      bgTint: "bg-amber-50",
      modal: "addMaterial",
    },
    {
      id: "attendance",
      label: "Mark Attendance",
      icon: Users,
      iconColor: "text-indigo-600",
      bgTint: "bg-indigo-50",
      modal: "markAttendance",
    },
    {
      id: "curing",
      label: "Log Curing",
      icon: Droplets,
      iconColor: "text-sky-600",
      bgTint: "bg-sky-50",
      modal: "logCuring",
    },
  ];

  const topAlerts = unresolvedAlerts.slice(0, 2);

  return (
    <section className="relative mt-4 grid grid-cols-1 gap-4 lg:grid-cols-12">
      {/* Left: Quick Actions + Handwritten Caption */}
      <div className="relative flex items-stretch gap-2 lg:col-span-4">
        {/* Handwritten side note + curved arrow (matches reference image on desktop viewports) */}
        <div className="hidden shrink-0 flex-col items-center justify-center select-none xl:flex">
          <svg
            width="36"
            height="28"
            viewBox="0 0 44 34"
            fill="none"
            className="mb-1 text-slate-600"
            aria-hidden="true"
          >
            <path
              d="M7 29C7 17 17 9 37 11"
              stroke="currentColor"
              strokeWidth="1.6"
              strokeLinecap="round"
            />
            <path
              d="M32 6L38 11L31.5 16"
              stroke="currentColor"
              strokeWidth="1.6"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
          <span className="font-hand text-center text-[15px] leading-tight font-bold text-slate-700">
            Get things
            <br />
            done faster!
          </span>
        </div>

        <div className="bw-glass-card flex min-w-0 flex-1 flex-col justify-between rounded-[22px] p-3.5">
          <div className="mb-2.5 flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              <Zap className="h-4 w-4 text-amber-500" fill="#f59e0b" />
              <h3 className="font-display text-[14.5px] font-bold text-slate-800">
                Quick Actions
              </h3>
            </div>
            <button
              type="button"
              onClick={() => onOpenModal("addProject")}
              className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-[#1b3b6f] px-2.5 py-1 text-[11px] font-bold text-white shadow-xs transition hover:bg-[#234b8e]"
            >
              <Plus className="h-3 w-3" />
              New Project
            </button>
          </div>

          <div className="grid grid-cols-2 gap-2">
            {quickActions.map((qa) => {
              const Icon = qa.icon;
              return (
                <button
                  key={qa.id}
                  type="button"
                  onClick={() => onOpenModal(qa.modal)}
                  className="flex min-w-0 items-center gap-2 rounded-[14px] border border-slate-200/70 bg-white/95 px-2.5 py-2 text-left shadow-xs transition hover:-translate-y-0.5 hover:border-blue-200 hover:shadow-md"
                >
                  <span
                    className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-xl ${qa.bgTint}`}
                  >
                    <Icon className={`h-3.5 w-3.5 ${qa.iconColor}`} />
                  </span>
                  <span className="min-w-0 text-[11px] leading-tight font-bold text-slate-700">
                    {qa.label}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Center: Today's Site Activities */}
      <div className="bw-glass-card flex flex-col justify-between rounded-[22px] p-4 lg:col-span-4">
        <div className="mb-3 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Calendar className="h-4 w-4 text-slate-700" />
            <h3 className="font-display text-[15px] font-bold text-slate-800">
              Today&apos;s Site Activities
            </h3>
          </div>
          <button
            type="button"
            onClick={() => onScrollToSection("recent-activities")}
            className="inline-flex items-center gap-1 text-[12px] font-bold text-blue-600 transition hover:text-blue-800"
          >
            View All <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="flex flex-col divide-y divide-slate-100">
          {todayActivities.length === 0 ? (
            <div className="rounded-xl bg-slate-50/80 p-4 text-center text-xs font-semibold text-slate-500">
              No site activities logged yet for today.
            </div>
          ) : (
            todayActivities.slice(0, 3).map((act) => (
            <div key={act.id} className="flex items-center justify-between gap-2 py-2 first:pt-0 last:pb-0">
              <div className="flex min-w-0 items-center gap-2.5">
                <span
                  className={`h-2.5 w-2.5 shrink-0 rounded-full ring-4 ${getDotStyle(act.dotColor)}`}
                />
                <div className="min-w-0">
                  <div className="truncate text-[13px] font-bold text-slate-800">
                    {act.title}
                  </div>
                  <div className="truncate text-[11px] font-medium text-slate-500">
                    {act.meta}
                  </div>
                </div>
              </div>
              <span
                className={`shrink-0 rounded-lg border px-2.5 py-1 text-[11px] font-bold ${getStatusPillStyle(
                  act.status
                )}`}
              >
                {act.status}
              </span>
            </div>
          ))
          )}
        </div>
      </div>

      {/* Right: Attention Required */}
      <div className="bw-alert-card flex flex-col justify-between rounded-[22px] p-4 lg:col-span-4">
        <div className="mb-3 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="flex h-5 w-5 items-center justify-center rounded-full bg-rose-500 text-white shadow-xs">
              <AlertTriangle className="h-3 w-3" />
            </span>
            <h3 className="font-display text-[15px] font-bold text-slate-800">
              Attention Required
            </h3>
          </div>
          <button
            type="button"
            onClick={() => onScrollToSection("alerts-panel")}
            className="inline-flex items-center gap-1 text-[12px] font-bold text-rose-600 transition hover:text-rose-800"
          >
            View All <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="flex flex-col gap-2.5">
          {topAlerts.length === 0 ? (
            <div className="rounded-xl bg-white/80 p-4 text-center text-xs font-semibold text-emerald-700">
              All critical site alerts have been resolved.
            </div>
          ) : (
            topAlerts.map((alert) => (
              <div
                key={alert.id}
                className="flex items-center justify-between gap-2.5 rounded-2xl bg-white/75 px-3 py-2.5 shadow-2xs"
              >
                <div className="flex min-w-0 items-center gap-2.5">
                  <AlertTriangle
                    className={`h-4 w-4 shrink-0 ${
                      alert.severity === "critical" ? "text-rose-500" : "text-amber-500"
                    }`}
                  />
                  <div className="min-w-0">
                    <div className="truncate text-[13px] font-bold text-slate-800">
                      {alert.title}
                    </div>
                    <div className="truncate text-[11px] font-medium text-slate-500">
                      {alert.description}
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    if (alert.actionType === "material") {
                      onOpenModal("addMaterial");
                    } else if (alert.actionType === "curing") {
                      onOpenModal("logCuring");
                    } else if (alert.actionType === "progress") {
                      onScrollToSection("progress-overview");
                    } else if (alert.actionType === "workers") {
                      navigate("/workers");
                    } else {
                      resolveAlert(alert.id);
                    }
                  }}
                  className="shrink-0 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-[11.5px] font-bold text-slate-700 shadow-2xs transition hover:border-blue-300 hover:text-[#1b3b6f]"
                >
                  {alert.actionLabel}
                </button>
              </div>
            ))
          )}
        </div>
      </div>
    </section>
  );
}
