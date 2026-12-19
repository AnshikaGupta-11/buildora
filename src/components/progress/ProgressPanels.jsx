import React, { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  AlertTriangle,
  ArrowRight,
  Bell,
  Calendar,
  Camera,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Compass,
  Droplets,
  Edit3,
  Eye,
  Flag,
  GitCompare,
  HardHat,
  Info,
  ListChecks,
  Package,
  Plus,
  Trash2,
  Upload,
  Users,
} from "lucide-react";
import { formatDisplayDate, normalizeMilestoneRecord } from "../../utils/progressHelpers";

function getStatusPill(status) {
  switch (status) {
    case "Completed":
      return "bg-emerald-100 text-emerald-800 border-emerald-200/70";
    case "In Progress":
      return "bg-amber-100 text-amber-800 border-amber-200/70";
    case "Delayed":
      return "bg-rose-100 text-rose-800 border-rose-200/70";
    default:
      return "bg-slate-100 text-slate-600 border-slate-200/70";
  }
}

function StatusIcon({ status }) {
  if (status === "Completed") {
    return (
      <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-emerald-600 text-white shadow-2xs">
        <Check className="h-3 w-3 stroke-[3]" />
      </span>
    );
  }
  if (status === "Delayed") {
    return (
      <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-rose-500 text-white shadow-2xs">
        <AlertTriangle className="h-3 w-3" />
      </span>
    );
  }
  if (status === "In Progress") {
    return (
      <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 border-amber-500 bg-amber-50">
        <span className="h-2 w-2 rounded-full bg-amber-500" />
      </span>
    );
  }
  return (
    <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 border-slate-300 bg-white" />
  );
}

/* ============================================================================
   MILESTONES PANEL
   ============================================================================ */
export function MilestonesPanel({ milestones = [], onAdd, onEdit, onViewAll }) {
  const normalized = useMemo(
    () => milestones.map((m, i) => normalizeMilestoneRecord(m, i)),
    [milestones]
  );
  const visible = normalized.slice(0, 5);

  return (
    <div className="bw-glass-card flex flex-col justify-between rounded-[22px] p-5 xl:col-span-4">
      <div>
        <div className="mb-3.5 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
              <Flag className="h-4 w-4" />
            </span>
            <h2 className="font-display text-[15.5px] font-bold text-slate-900">Milestones</h2>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onAdd}
              className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 px-2 py-1 text-[11px] font-bold text-emerald-800 transition hover:bg-emerald-100"
            >
              <Plus className="h-3 w-3" />
              Add
            </button>
            <button
              type="button"
              onClick={onViewAll}
              className="inline-flex items-center gap-1 text-[12px] font-bold text-sky-700 transition hover:text-sky-900"
            >
              View All <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {visible.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-200 bg-slate-50/80 p-5 text-center">
            <p className="text-xs font-bold text-slate-700">No milestones defined for this project</p>
            <button
              type="button"
              onClick={onAdd}
              className="mt-2 inline-flex items-center gap-1 rounded-xl bg-emerald-700 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-800"
            >
              <Plus className="h-3.5 w-3.5" />
              Add First Milestone
            </button>
          </div>
        ) : (
          <div className="relative flex flex-col gap-3 pl-1">
            {visible.map((ms, idx) => (
              <div key={ms.id} className="relative flex items-center justify-between gap-2">
                {/* Vertical connector line */}
                {idx < visible.length - 1 && (
                  <span
                    aria-hidden="true"
                    className={`absolute top-6 left-[13px] h-[calc(100%-4px)] w-0.5 ${
                      ms.status === "Completed" ? "bg-emerald-400" : "bg-slate-200"
                    }`}
                  />
                )}

                <div className="flex min-w-0 items-center gap-2.5">
                  <StatusIcon status={ms.status} />
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="truncate text-[13px] font-bold text-slate-800">
                        {ms.name}
                      </span>
                      <span className="text-[11px] font-bold text-slate-400">
                        {ms.progress}%
                      </span>
                    </div>
                    <div className="truncate text-[11px] font-medium text-slate-500">
                      {ms.status === "Completed" && ms.actualCompletionDate
                        ? `Completed on ${formatDisplayDate(ms.actualCompletionDate)}`
                        : `Expected: ${formatDisplayDate(ms.expectedDate)}`}
                    </div>
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-1.5">
                  <span
                    className={`rounded-lg border px-2 py-0.5 text-[10.5px] font-bold ${getStatusPill(
                      ms.status
                    )}`}
                  >
                    {ms.status}
                  </span>
                  <button
                    type="button"
                    onClick={() => onEdit(ms)}
                    title={`Edit ${ms.name}`}
                    className="rounded-lg p-1 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
                  >
                    <Edit3 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {normalized.length > 5 && (
        <div className="mt-2 border-t border-slate-100 pt-2 text-right text-[11px] font-semibold text-slate-500">
          Showing 5 of {normalized.length} milestones
        </div>
      )}
    </div>
  );
}

/* ============================================================================
   ALERTS & NOTIFICATIONS PANEL
   ============================================================================ */
export function AlertsNotificationsPanel({
  alerts = [],
  scheduleVariance = 0,
  onViewAlert,
}) {
  const navigate = useNavigate();
  const hasCriticalOrDelay =
    scheduleVariance < 0 ||
    alerts.some((a) => a.category === "Delayed Activity" || a.category === "Overdue Milestone");

  return (
    <div className="bw-glass-card flex flex-col justify-between rounded-[22px] p-5 xl:col-span-3">
      <div>
        <div className="mb-3 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-rose-50 text-rose-600">
              <Bell className="h-4 w-4" />
            </span>
            <h2 className="font-display text-[15.5px] font-bold text-slate-900">
              Alerts &amp; Notifications
            </h2>
          </div>
          <span
            className={`flex h-6 min-w-6 items-center justify-center rounded-full px-1.5 text-[11px] font-extrabold text-white ${
              alerts.length > 0 ? "bg-rose-500" : "bg-emerald-600"
            }`}
          >
            {alerts.length}
          </span>
        </div>

        <div className="flex max-h-[168px] flex-col gap-2 overflow-y-auto pr-0.5">
          {alerts.length === 0 ? (
            <div className="rounded-2xl border border-emerald-100 bg-emerald-50/70 p-3 text-center text-xs font-semibold text-emerald-800">
              No overdue tasks, material shortages, or active project alerts.
            </div>
          ) : (
            alerts.map((al) => {
              const isCritical = al.severity === "critical";
              return (
                <div
                  key={al.id}
                  className={`flex items-center justify-between gap-2 rounded-2xl border p-2.5 ${
                    isCritical
                      ? "border-rose-200/80 bg-rose-50/80"
                      : "border-amber-200/80 bg-amber-50/80"
                  }`}
                >
                  <div className="flex min-w-0 items-start gap-2">
                    <AlertTriangle
                      className={`mt-0.5 h-4 w-4 shrink-0 ${
                        isCritical ? "text-rose-600" : "text-amber-600"
                      }`}
                    />
                    <div className="min-w-0">
                      <div className="truncate text-[12px] font-bold text-slate-900">
                        {al.title}
                      </div>
                      <div className="line-clamp-2 text-[10.5px] font-medium text-slate-600">
                        {al.detail}
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      if (al.actionType === "route" && al.targetRoute) {
                        navigate(al.targetRoute);
                      } else {
                        onViewAlert(al);
                      }
                    }}
                    className="shrink-0 rounded-lg bg-white/90 px-2 py-1 text-[11px] font-bold text-slate-700 shadow-2xs transition hover:bg-white hover:text-emerald-800"
                  >
                    View &rarr;
                  </button>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* Honest Project Status Banner */}
      <div
        className={`mt-3 flex items-center gap-3 rounded-2xl border p-3 ${
          hasCriticalOrDelay
            ? "border-amber-200 bg-gradient-to-r from-amber-50 to-orange-50/80"
            : "border-emerald-200 bg-gradient-to-r from-emerald-50 to-teal-50/80"
        }`}
      >
        <div
          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl ${
            hasCriticalOrDelay
              ? "bg-amber-100 text-amber-700"
              : "bg-emerald-100 text-emerald-700"
          }`}
        >
          {hasCriticalOrDelay ? (
            <AlertTriangle className="h-5 w-5" />
          ) : (
            <HardHat className="h-5 w-5" />
          )}
        </div>
        <div className="min-w-0 flex-1">
          <div
            className={`font-display text-xs font-extrabold ${
              hasCriticalOrDelay ? "text-amber-900" : "text-emerald-900"
            }`}
          >
            {hasCriticalOrDelay ? "Schedule Attention Needed" : "On Track!"}
          </div>
          <div
            className={`text-[11px] leading-snug font-medium ${
              hasCriticalOrDelay ? "text-amber-800" : "text-emerald-700"
            }`}
          >
            {hasCriticalOrDelay
              ? `${Math.abs(scheduleVariance)}% schedule lag or overdue items require review.`
              : "Project is progressing well against planned milestones."}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ============================================================================
   ACTIVITIES PROGRESS TABLE
   ============================================================================ */
export function ActivitiesProgressPanel({
  activities = [],
  weighted,
  onAdd,
  onEdit,
  onView,
  onDelete,
  onQuickCompletion,
}) {
  const [filterStatus, setFilterStatus] = useState("All");

  const counts = useMemo(() => {
    const map = { All: activities.length, Completed: 0, "In Progress": 0, Pending: 0, Delayed: 0 };
    activities.forEach((a) => {
      if (map[a.status] !== undefined) map[a.status] += 1;
    });
    return map;
  }, [activities]);

  const filtered = useMemo(
    () =>
      filterStatus === "All"
        ? activities
        : activities.filter((a) => a.status === filterStatus),
    [activities, filterStatus]
  );

  const tabs = ["All", "Completed", "In Progress", "Pending", "Delayed"];

  return (
    <div className="bw-glass-card rounded-[22px] p-5 xl:col-span-7">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
            <ListChecks className="h-4 w-4" />
          </span>
          <div>
            <h2 className="font-display text-[15.5px] font-bold text-slate-900">
              Activities Progress
            </h2>
            <p className="text-[11px] font-medium text-slate-500">
              {weighted.method} &bull; Total Weightage:{" "}
              <strong
                className={
                  weighted.isValidWeights ? "text-emerald-700" : "text-amber-700"
                }
              >
                {weighted.totalWeight}%
              </strong>
              {!weighted.isValidWeights && activities.length > 0 && " (target 100%)"}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onAdd}
          className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-700 px-3 py-1.5 text-xs font-bold text-white shadow-xs transition hover:bg-emerald-800"
        >
          <Plus className="h-3.5 w-3.5" />
          Add Activity
        </button>
      </div>

      {/* Filter Pills */}
      <div className="mb-3 flex flex-wrap items-center gap-1.5">
        {tabs.map((tab) => (
          <button
            key={tab}
            type="button"
            onClick={() => setFilterStatus(tab)}
            className={`rounded-xl border px-3 py-1 text-[11.5px] font-bold transition ${
              filterStatus === tab
                ? "border-emerald-600 bg-emerald-50 text-emerald-900"
                : "border-slate-200/80 bg-white/80 text-slate-600 hover:bg-slate-50"
            }`}
          >
            {tab} ({counts[tab] ?? 0})
          </button>
        ))}
      </div>

      {/* Table */}
      <div className="overflow-x-auto">
        <table className="w-full min-w-[600px] border-collapse text-left">
          <thead>
            <tr className="border-b border-slate-200/80 text-[11px] font-bold tracking-wider text-slate-400 uppercase">
              <th className="py-2 pr-3">Activity</th>
              <th className="py-2 pr-3">Weightage</th>
              <th className="py-2 pr-3">Completion</th>
              <th className="py-2 pr-3">Status</th>
              <th className="py-2 pr-3">Deadline</th>
              <th className="py-2 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 text-[12.5px]">
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={6} className="py-8 text-center text-xs font-semibold text-slate-500">
                  {activities.length === 0
                    ? "No weighted activities added for this project yet. Click 'Add Activity' to build your schedule."
                    : `No activities with status "${filterStatus}".`}
                </td>
              </tr>
            ) : (
              filtered.map((act) => (
                <tr key={act.id} className="transition hover:bg-emerald-50/35">
                  <td className="py-2.5 pr-3">
                    <div className="font-bold text-slate-800">{act.name}</div>
                    <div className="text-[10.5px] font-medium text-slate-400">
                      {act.category} &bull; {act.responsibleEngineer}
                    </div>
                  </td>
                  <td className="py-2.5 pr-3 font-bold text-slate-700">{act.weightage}%</td>
                  <td className="py-2.5 pr-3">
                    <div className="flex items-center gap-2">
                      <input
                        type="range"
                        min="0"
                        max="100"
                        value={act.completion}
                        onChange={(e) => onQuickCompletion(act, Number(e.target.value))}
                        aria-label={`Completion for ${act.name}`}
                        className="h-1.5 w-16 cursor-pointer accent-emerald-700"
                      />
                      <span className="w-9 font-extrabold text-slate-900">
                        {act.completion}%
                      </span>
                    </div>
                  </td>
                  <td className="py-2.5 pr-3">
                    <span
                      className={`inline-flex items-center gap-1 rounded-lg border px-2 py-0.5 text-[11px] font-bold ${getStatusPill(
                        act.status
                      )}`}
                    >
                      {act.status}
                    </span>
                  </td>
                  <td className="py-2.5 pr-3 text-xs font-semibold text-slate-600">
                    {formatDisplayDate(act.deadline)}
                  </td>
                  <td className="py-2.5 text-right">
                    <div className="inline-flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => onView(act)}
                        title="View details"
                        className="rounded-lg p-1.5 text-slate-500 transition hover:bg-sky-50 hover:text-sky-700"
                      >
                        <Eye className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onEdit(act)}
                        title="Edit activity"
                        className="rounded-lg p-1.5 text-slate-500 transition hover:bg-emerald-50 hover:text-emerald-700"
                      >
                        <Edit3 className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDelete(act)}
                        title="Delete activity"
                        className="rounded-lg p-1.5 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600"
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
  );
}

/* ============================================================================
   SITE PROGRESS PHOTOS PANEL
   ============================================================================ */
export function SiteProgressPhotosPanel({
  photos = [],
  onOpenUpload,
  onOpenGallery,
  onOpenCompare,
  onDeletePhoto,
}) {
  const [startIndex, setStartIndex] = useState(0);
  const safeIdx = photos.length > 0 ? Math.min(startIndex, Math.max(0, photos.length - 1)) : 0;
  const displayed = photos.slice(safeIdx, safeIdx + 2);

  return (
    <div className="bw-glass-card flex flex-col justify-between rounded-[22px] p-4">
      <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700">
            <Camera className="h-4 w-4" />
          </span>
          <h3 className="font-display text-[14.5px] font-bold text-slate-900">
            Site Progress Photos
          </h3>
        </div>
        <div className="flex items-center gap-1.5">
          {photos.length >= 2 && (
            <button
              type="button"
              onClick={onOpenCompare}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2 py-1 text-[11px] font-bold text-slate-700 hover:bg-slate-50"
            >
              <GitCompare className="h-3 w-3" />
              Compare
            </button>
          )}
          <button
            type="button"
            onClick={onOpenUpload}
            className="inline-flex items-center gap-1 rounded-lg bg-emerald-700 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-emerald-800"
          >
            <Upload className="h-3 w-3" />
            Upload
          </button>
          <button
            type="button"
            onClick={onOpenGallery}
            className="inline-flex items-center gap-1 text-[11.5px] font-bold text-sky-700 hover:text-sky-900"
          >
            View All ({photos.length}) &rarr;
          </button>
        </div>
      </div>

      {photos.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-200 bg-slate-50/80 px-4 py-6 text-center">
          <Camera className="mb-1.5 h-6 w-6 text-slate-400" />
          <p className="text-xs font-bold text-slate-700">No site progress photos uploaded yet</p>
          <p className="mt-0.5 max-w-xs text-[11px] text-slate-500">
            Upload real site photos linked to activities to build visual evidence and compare dates.
          </p>
          <button
            type="button"
            onClick={onOpenUpload}
            className="mt-2.5 inline-flex items-center gap-1.5 rounded-xl bg-emerald-700 px-3 py-1.5 text-xs font-bold text-white shadow-xs hover:bg-emerald-800"
          >
            <Upload className="h-3.5 w-3.5" />
            Upload Progress Photo
          </button>
        </div>
      ) : (
        <div className="relative">
          <div className="grid grid-cols-2 gap-2.5">
            {displayed.map((ph) => (
              <div
                key={ph.id}
                className="group relative overflow-hidden rounded-2xl border border-slate-200 bg-slate-100"
              >
                <img
                  src={ph.dataUrl}
                  alt={ph.caption || ph.activityName}
                  className="h-[118px] w-full object-cover transition group-hover:scale-105"
                />
                <div className="absolute inset-x-0 bottom-0 flex items-center justify-between bg-gradient-to-t from-slate-950/80 via-slate-900/45 to-transparent px-2.5 pt-5 pb-2 text-white">
                  <div className="min-w-0">
                    <div className="inline-flex items-center gap-1 rounded-md bg-black/45 px-1.5 py-0.5 text-[10px] font-bold">
                      <Calendar className="h-2.5 w-2.5" />
                      {formatDisplayDate(ph.uploadDate)}
                    </div>
                    <div className="mt-0.5 truncate text-[10.5px] font-semibold">
                      {ph.activityName}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onDeletePhoto(ph)}
                    title="Delete photo"
                    className="rounded-lg bg-rose-600/85 p-1 text-white opacity-90 transition hover:bg-rose-600"
                  >
                    <Trash2 className="h-3 w-3" />
                  </button>
                </div>
              </div>
            ))}
          </div>

          {photos.length > 2 && (
            <div className="mt-2 flex items-center justify-end gap-1.5">
              <button
                type="button"
                disabled={safeIdx === 0}
                onClick={() => setStartIndex((i) => Math.max(0, i - 1))}
                className="rounded-lg border border-slate-200 bg-white p-1 text-slate-600 disabled:opacity-40"
                aria-label="Previous photos"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                disabled={safeIdx + 2 >= photos.length}
                onClick={() => setStartIndex((i) => Math.min(photos.length - 2, i + 1))}
                className="rounded-lg border border-slate-200 bg-white p-1 text-slate-600 disabled:opacity-40"
                aria-label="Next photos"
              >
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

/* ============================================================================
   DELAY DETECTION CARD
   ============================================================================ */
export function DelayDetectionCard({ delays, onViewDetails }) {
  const hasDelays = delays.delayedTaskCount > 0 || delays.delayedMilestoneCount > 0;

  return (
    <div
      className={`flex flex-col justify-between rounded-[22px] border p-4 xl:col-span-3 ${
        hasDelays
          ? "border-rose-200/90 bg-gradient-to-br from-rose-50/95 to-red-50/75"
          : "border-emerald-200/90 bg-gradient-to-br from-emerald-50/90 to-teal-50/70"
      }`}
    >
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <AlertTriangle
            className={`h-4 w-4 ${hasDelays ? "text-rose-600" : "text-emerald-600"}`}
          />
          <h3 className="font-display text-[14.5px] font-bold text-slate-900">
            Delay Detection
          </h3>
        </div>
        {delays.delayedMilestoneCount > 0 && (
          <span className="rounded-lg bg-rose-100 px-2 py-0.5 text-[10px] font-bold text-rose-800">
            {delays.delayedMilestoneCount} Milestone{delays.delayedMilestoneCount === 1 ? "" : "s"}
          </span>
        )}
      </div>

      <div className="my-2.5 grid grid-cols-2 gap-2">
        <div className="rounded-xl bg-white/80 p-2.5">
          <div
            className={`font-display text-2xl font-extrabold ${
              delays.delayedTaskCount > 0 ? "text-rose-600" : "text-emerald-700"
            }`}
          >
            {delays.delayedTaskCount}
          </div>
          <div className="text-[11px] font-bold text-slate-600">
            Delayed Task{delays.delayedTaskCount === 1 ? "" : "s"}
          </div>
        </div>
        <div className="rounded-xl bg-white/80 p-2.5">
          <div
            className={`font-display text-2xl font-extrabold ${
              delays.totalOverdueDays > 0 ? "text-rose-600" : "text-emerald-700"
            }`}
          >
            {delays.totalOverdueDays} {delays.totalOverdueDays === 1 ? "Day" : "Days"}
          </div>
          <div className="text-[11px] font-bold text-slate-600">Overdue</div>
        </div>
      </div>

      <div className="flex items-center justify-between gap-2">
        <span className="text-[10.5px] font-semibold text-slate-600">
          {hasDelays ? "Past-due incomplete items" : "No overdue activities"}
        </span>
        <button
          type="button"
          onClick={onViewDetails}
          className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-bold text-slate-700 shadow-2xs transition hover:border-rose-300 hover:text-rose-700"
        >
          View Details &rarr;
        </button>
      </div>
    </div>
  );
}

/* ============================================================================
   PROJECT PROGRESS TIMELINE CARD
   ============================================================================ */
export function ProjectProgressTimelineCard({ milestones = [], expectedCompletion }) {
  const normalized = useMemo(
    () => milestones.map((m, i) => normalizeMilestoneRecord(m, i)),
    [milestones]
  );

  return (
    <div className="bw-glass-card flex flex-col justify-between rounded-[22px] p-4 xl:col-span-6">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700">
            <Calendar className="h-4 w-4" />
          </span>
          <h3 className="font-display text-[14.5px] font-bold text-slate-900">
            Project Progress Timeline
          </h3>
        </div>
        <div className="rounded-xl border border-slate-200/80 bg-slate-50 px-3 py-1 text-right">
          <div className="text-[10px] font-semibold text-slate-500">Expected Completion</div>
          <div className="text-xs font-extrabold text-slate-900">
            {formatDisplayDate(expectedCompletion)}
          </div>
        </div>
      </div>

      {normalized.length === 0 ? (
        <div className="rounded-xl bg-slate-50 p-4 text-center text-xs font-semibold text-slate-500">
          Add project milestones to display the execution timeline.
        </div>
      ) : (
        <div className="overflow-x-auto pb-1">
          <div className="relative flex min-w-[440px] items-start justify-between gap-2 pt-2">
            {/* Horizontal connecting track */}
            <div
              aria-hidden="true"
              className="absolute top-[18px] right-8 left-8 h-1 rounded-full bg-slate-200"
            />
            {normalized.map((ms) => (
              <div
                key={ms.id}
                className="relative z-10 flex flex-1 flex-col items-center text-center"
              >
                <div className="rounded-full bg-white p-0.5 shadow-2xs">
                  <StatusIcon status={ms.status} />
                </div>
                <div className="mt-1.5 text-[11.5px] leading-tight font-bold text-slate-800">
                  {ms.name}
                </div>
                <div className="text-[11px] font-extrabold text-emerald-800">
                  ({ms.progress}%)
                </div>
                <div className="mt-0.5 text-[10px] font-medium text-slate-400">
                  {formatDisplayDate(ms.actualCompletionDate || ms.expectedDate)}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

/* ============================================================================
   CROSS-MODULE SUPPORTING CONTEXT STRIP
   ============================================================================ */
export function CrossModuleContextStrip({
  projectId,
  surveyRecords = [],
  surveyAnomalies = [],
  materials = [],
  materialPlans = [],
  workers = [],
  workAllocations = [],
  curingPours = [],
  curingTasks = [],
}) {
  const navigate = useNavigate();

  const projSurveys = surveyRecords.filter((s) => s.projectId === projectId);
  const verifiedSurveys = projSurveys.filter((s) => s.status === "Verified").length;
  const projSurveyArea = Math.round(
    projSurveys.reduce(
      (sum, r) => sum + (r.unit === "ft" ? Number(r.area || 0) * 0.092903 : Number(r.area || 0)),
      0
    )
  );

  const projMaterials = materials.filter((m) => m.projectId === projectId);
  const lowMaterials = projMaterials.filter((m) => Number(m.stock) < Number(m.minThreshold)).length;
  const projPlans = materialPlans.filter((p) => p.projectId === projectId).length;

  const projWorkers = workers.filter((w) => w.projectId === projectId);
  const projTasks = workAllocations.filter((t) => t.projectId === projectId);
  const completedCrewTasks = projTasks.filter((t) => t.status === "Completed").length;

  const projPours = curingPours.filter((p) => p.projectId === projectId);
  const activePours = projPours.filter((p) => p.status === "Active" || p.status === "Delayed").length;
  const pourIds = new Set(projPours.map((p) => p.id));
  const completedCuringChecks = curingTasks.filter(
    (t) => pourIds.has(t.pourId) && t.status === "Completed"
  ).length;

  const cards = [
    {
      title: "Survey & QA Context",
      metric: `${verifiedSurveys}/${projSurveys.length} Verified`,
      sub: `${projSurveyArea.toLocaleString()} m² measured • Supporting data only`,
      icon: Compass,
      accent: "bg-orange-50 text-orange-700",
      route: "/survey",
    },
    {
      title: "Material Readiness",
      metric: `${projMaterials.length} Items (${lowMaterials} Low)`,
      sub: `${projPlans} planned material schedules`,
      icon: Package,
      accent: "bg-blue-50 text-blue-700",
      route: "/materials",
    },
    {
      title: "Workforce Execution",
      metric: `${projWorkers.length} Assigned Crew`,
      sub: `${completedCrewTasks}/${projTasks.length} crew tasks completed`,
      icon: Users,
      accent: "bg-violet-50 text-violet-700",
      route: "/workers",
    },
    {
      title: "Curing QA Status",
      metric: `${activePours} Active Pours`,
      sub: `${completedCuringChecks} curing checks logged (QA only)`,
      icon: Droplets,
      accent: "bg-emerald-50 text-emerald-700",
      route: "/curing",
    },
  ];

  return (
    <section aria-label="Cross-Module Supporting Context" className="bw-glass-card rounded-[22px] p-4">
      <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-xs font-bold text-slate-700">
          <Info className="h-4 w-4 text-emerald-700" />
          <span>Integrated Site Module Context</span>
        </div>
        <span className="text-[11px] font-medium text-slate-500">
          Supporting telemetry from Survey, Materials, Workforce &amp; Curing (kept separate from physical completion %)
        </span>
      </div>
      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map((c) => {
          const Icon = c.icon;
          return (
            <button
              key={c.title}
              type="button"
              onClick={() => navigate(c.route)}
              className="flex items-center justify-between gap-3 rounded-2xl border border-slate-100 bg-white/90 p-3 text-left transition hover:border-emerald-200 hover:shadow-xs"
            >
              <div className="flex min-w-0 items-center gap-2.5">
                <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${c.accent}`}>
                  <Icon className="h-4 w-4" />
                </span>
                <div className="min-w-0">
                  <div className="text-[11px] font-bold text-slate-500">{c.title}</div>
                  <div className="truncate text-xs font-extrabold text-slate-900">{c.metric}</div>
                  <div className="truncate text-[10.5px] font-medium text-slate-400">{c.sub}</div>
                </div>
              </div>
              <ArrowRight className="h-3.5 w-3.5 shrink-0 text-slate-400" />
            </button>
          );
        })}
      </div>
    </section>
  );
}
