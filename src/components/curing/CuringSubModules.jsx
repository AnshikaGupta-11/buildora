import React, { useMemo, useState } from "react";
import {
  AlertTriangle,
  ArrowUpDown,
  CalendarCheck,
  CheckCircle2,
  ClipboardList,
  Download,
  Droplets,
  Edit3,
  Eye,
  FileSpreadsheet,
  Filter,
  Plus,
  Printer,
  RefreshCw,
  RotateCcw,
  Search,
  ShieldCheck,
  Sparkles,
  Trash2,
} from "lucide-react";
import { useBuildWise } from "../../context/BuildWiseContext";
import {
  ACTIVITY_STATUSES,
  POUR_STATUSES,
  computePourProgress,
  exportRowsToCsv,
  formatShortDate,
  getDaysRemaining,
} from "../../utils/curingHelpers";
import { getLocalDateStr } from "../../utils/workerHelpers";

function getStatusPill(status) {
  switch (status) {
    case "Completed":
      return "bg-emerald-100 text-emerald-800 border-emerald-200";
    case "Active":
      return "bg-sky-100 text-sky-800 border-sky-200";
    case "Delayed":
    case "Overdue":
    case "Missed":
      return "bg-rose-100 text-rose-800 border-rose-200";
    case "Pending":
    case "Scheduled":
    case "Draft":
      return "bg-amber-100 text-amber-800 border-amber-200";
    default:
      return "bg-slate-100 text-slate-700 border-slate-200";
  }
}

/* ============================================================================
   1. ACTIVE POURS TABLE SECTION (SEARCH, FILTER, SORT, CRUD, CSV EXPORT)
   ============================================================================ */
export function ActivePoursTableSection({
  scopedPours,
  projectScope,
  onProjectScopeChange,
  onOpenAddPour,
  onViewPour,
  onEditPour,
  onDeletePour,
  onLogActivity,
  onOpenSchedule,
}) {
  const { projects, curingTasks, curingActivityLogs, curingSchedules, showToast } = useBuildWise();
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [sortBy, setSortBy] = useState({ key: "castingDate", dir: "desc" });

  const enrichedRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return scopedPours
      .map((pour) => {
        const progress = computePourProgress(pour, curingTasks, curingActivityLogs);
        const schedule = curingSchedules.find((s) => s.pourId === pour.id);
        return { pour, progress, schedule };
      })
      .filter(({ pour }) => {
        const matchQ =
          !q ||
          pour.elementName.toLowerCase().includes(q) ||
          pour.id.toLowerCase().includes(q) ||
          pour.location.toLowerCase().includes(q) ||
          pour.concreteGrade.toLowerCase().includes(q) ||
          pour.curingMethod.toLowerCase().includes(q) ||
          pour.projectName.toLowerCase().includes(q);
        const matchStatus = statusFilter === "All" || pour.status === statusFilter;
        return matchQ && matchStatus;
      })
      .sort((a, b) => {
        const dir = sortBy.dir === "asc" ? 1 : -1;
        if (sortBy.key === "elementName") {
          return a.pour.elementName.localeCompare(b.pour.elementName) * dir;
        }
        if (sortBy.key === "progress") {
          return (a.progress.pct - b.progress.pct) * dir;
        }
        if (sortBy.key === "status") {
          return a.pour.status.localeCompare(b.pour.status) * dir;
        }
        return a.pour.castingDate.localeCompare(b.pour.castingDate) * dir;
      });
  }, [scopedPours, curingTasks, curingActivityLogs, curingSchedules, search, statusFilter, sortBy]);

  const toggleSort = (key) => {
    setSortBy((prev) =>
      prev.key === key ? { key, dir: prev.dir === "asc" ? "desc" : "asc" } : { key, dir: "desc" }
    );
  };

  const handleExportCsv = () => {
    if (enrichedRows.length === 0) {
      showToast("No concrete pours match the selected filters to export.", "warning");
      return;
    }
    const headers = [
      "Pour ID",
      "Project",
      "Element",
      "Type",
      "Location",
      "Grade",
      "Casting Date",
      "Curing Method",
      "Planned Days",
      "Overall Progress (%)",
      "Due Compliance (%)",
      "Completed Cycles",
      "Total Cycles",
      "Status",
      "Supervisor",
      "Assigned Worker",
      "Specification",
    ];
    const rows = enrichedRows.map(({ pour, progress }) => [
      pour.id,
      pour.projectName,
      pour.elementName,
      pour.elementType,
      pour.location,
      pour.concreteGrade,
      pour.castingDate,
      pour.curingMethod,
      pour.plannedDurationDays,
      progress.pct,
      progress.dueCompliancePct !== null ? progress.dueCompliancePct : "N/A",
      progress.completedCount,
      progress.totalCount,
      pour.status,
      pour.supervisor,
      pour.assignedWorkerName || "Unassigned",
      pour.specificationRef,
    ]);
    exportRowsToCsv(`buildwise-curing-pours-${getLocalDateStr()}.csv`, headers, rows);
    showToast(`Exported ${rows.length} concrete pour record(s) to CSV.`);
  };

  return (
    <section className="bw-glass-card rounded-[24px] p-5">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-base font-bold text-slate-900 sm:text-lg">
            Concrete Pours &amp; Active Curing Register ({enrichedRows.length})
          </h2>
          <p className="text-xs font-medium text-slate-500">
            Track cast structural elements, curing progress, schedules, and field logs
          </p>
        </div>

        <div className="no-print flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-1.5">
            <Search className="h-3.5 w-3.5 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search element, location, grade..."
              className="w-40 bg-transparent text-xs font-medium text-slate-800 placeholder-slate-400 outline-none sm:w-48"
            />
          </div>

          <select
            value={projectScope}
            onChange={(e) => onProjectScopeChange(e.target.value)}
            aria-label="Filter pours by project"
            className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 outline-none"
          >
            <option value="ALL">All Projects</option>
            {projects.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            aria-label="Filter pours by status"
            className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 outline-none"
          >
            <option value="All">All Statuses</option>
            {POUR_STATUSES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 transition hover:bg-slate-50"
          >
            <Download className="h-3.5 w-3.5" />
            Export CSV
          </button>

          <button
            type="button"
            onClick={onOpenAddPour}
            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-700 px-3.5 py-1.5 text-xs font-bold text-white shadow-xs transition hover:bg-emerald-800"
          >
            <Plus className="h-3.5 w-3.5" />
            Add New Pour
          </button>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full min-w-[820px] border-collapse text-left">
          <thead>
            <tr className="border-b border-slate-200/80 text-[11px] font-bold tracking-wider text-slate-400 uppercase">
              <th className="py-2.5 pr-3">
                <button
                  type="button"
                  onClick={() => toggleSort("elementName")}
                  className="inline-flex items-center gap-1 hover:text-slate-700"
                >
                  Element <ArrowUpDown className="h-3 w-3" />
                </button>
              </th>
              <th className="py-2.5 pr-3">Location</th>
              <th className="py-2.5 pr-3">Concrete Grade</th>
              <th className="py-2.5 pr-3">
                <button
                  type="button"
                  onClick={() => toggleSort("castingDate")}
                  className="inline-flex items-center gap-1 hover:text-slate-700"
                >
                  Casting Date <ArrowUpDown className="h-3 w-3" />
                </button>
              </th>
              <th className="py-2.5 pr-3">Curing Method</th>
              <th className="py-2.5 pr-3">
                <button
                  type="button"
                  onClick={() => toggleSort("progress")}
                  className="inline-flex items-center gap-1 hover:text-slate-700"
                >
                  Progress <ArrowUpDown className="h-3 w-3" />
                </button>
              </th>
              <th className="py-2.5 pr-3">
                <button
                  type="button"
                  onClick={() => toggleSort("status")}
                  className="inline-flex items-center gap-1 hover:text-slate-700"
                >
                  Status <ArrowUpDown className="h-3 w-3" />
                </button>
              </th>
              <th className="no-print py-2.5 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 text-xs">
            {enrichedRows.length === 0 ? (
              <tr>
                <td colSpan={8} className="py-10 text-center text-xs font-semibold text-slate-500">
                  No concrete pours match your filter. Click <strong>Add New Pour</strong> to
                  register a casting element.
                </td>
              </tr>
            ) : (
              enrichedRows.map(({ pour, progress, schedule }) => {
                const daysLeft = getDaysRemaining(pour.expectedCompletionDate);
                return (
                  <tr key={pour.id} className="transition hover:bg-emerald-50/35">
                    <td className="py-3 pr-3">
                      <div className="font-bold text-slate-900">{pour.elementName}</div>
                      <div className="text-[10.5px] font-medium text-slate-500">
                        {pour.id} &bull; {pour.elementType} &bull; {pour.projectName}
                      </div>
                    </td>
                    <td className="py-3 pr-3 font-medium text-slate-700">{pour.location}</td>
                    <td className="py-3 pr-3">
                      <span className="rounded-lg bg-slate-100 px-2 py-0.5 font-bold text-slate-800">
                        {pour.concreteGrade}
                      </span>
                    </td>
                    <td className="py-3 pr-3">
                      <div className="font-semibold text-slate-800">
                        {formatShortDate(pour.castingDate)}
                      </div>
                      <div className="text-[10.5px] text-slate-400">
                        {pour.status === "Completed"
                          ? "Curing done"
                          : daysLeft !== null && daysLeft >= 0
                          ? `${daysLeft}d left`
                          : daysLeft !== null
                          ? `${Math.abs(daysLeft)}d past due`
                          : ""}
                      </div>
                    </td>
                    <td className="py-3 pr-3">
                      <div className="font-semibold text-slate-700">{pour.curingMethod}</div>
                      <div className="text-[10.5px] text-slate-400">
                        {schedule ? `${schedule.id} (${schedule.approved ? "Approved" : "Draft"})` : "No schedule"}
                      </div>
                    </td>
                    <td className="py-3 pr-3">
                      <div className="flex items-center gap-2">
                        <div className="h-2 w-24 overflow-hidden rounded-full bg-slate-100">
                          <div
                            className={`h-full rounded-full ${
                              pour.status === "Delayed"
                                ? "bg-rose-500"
                                : progress.pct >= 85
                                ? "bg-emerald-600"
                                : "bg-sky-600"
                            }`}
                            style={{ width: `${progress.pct}%` }}
                          />
                        </div>
                        <span className="font-extrabold text-slate-800">{progress.pct}%</span>
                      </div>
                      <div className="mt-0.5 text-[10px] text-slate-400">
                        {progress.completedCount}/{progress.totalCount} overall
                        {progress.dueCompliancePct !== null
                          ? ` • ${progress.dueCompliancePct}% due`
                          : ""}
                      </div>
                    </td>
                    <td className="py-3 pr-3">
                      <span
                        className={`inline-block rounded-lg border px-2 py-0.5 text-[11px] font-bold ${getStatusPill(
                          pour.status
                        )}`}
                      >
                        {pour.status}
                      </span>
                    </td>
                    <td className="no-print py-3 text-right">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => onViewPour(pour)}
                          title="View Details"
                          className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-600 hover:border-emerald-300 hover:text-emerald-700"
                        >
                          <Eye className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onLogActivity(pour)}
                          title="Log Curing Activity"
                          className="rounded-lg border border-emerald-200 bg-emerald-50 p-1.5 text-emerald-700 hover:bg-emerald-100"
                        >
                          <Droplets className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onOpenSchedule(pour)}
                          title="Curing Schedule"
                          className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-600 hover:border-sky-300 hover:text-sky-700"
                        >
                          <CalendarCheck className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onEditPour(pour)}
                          title="Edit Pour"
                          className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-600 hover:border-amber-300 hover:text-amber-700"
                        >
                          <Edit3 className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeletePour(pour)}
                          title="Delete Pour"
                          className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-500 hover:border-rose-300 hover:bg-rose-50 hover:text-rose-600"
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
    </section>
  );
}

/* ============================================================================
   2. SCHEDULE MANAGER & DAILY TASK CHECKLIST SECTION
   ============================================================================ */
export function ScheduleManagerSection({
  scopedPours,
  scopedSchedules,
  scopedTasks,
  onOpenScheduleGenerator,
  onLogTask,
}) {
  const { approveCuringSchedule, updateCuringSchedule } = useBuildWise();
  const [selectedScheduleId, setSelectedScheduleId] = useState(scopedSchedules[0]?.id || "");
  const [rescheduleForm, setRescheduleForm] = useState(null);
  const [rescheduleError, setRescheduleError] = useState("");

  const activeSchedule =
    scopedSchedules.find((s) => s.id === selectedScheduleId) || scopedSchedules[0] || null;

  const scheduleTasks = useMemo(() => {
    if (!activeSchedule) return [];
    return scopedTasks
      .filter((t) => t.scheduleId === activeSchedule.id || t.pourId === activeSchedule.pourId)
      .sort((a, b) => a.plannedDate.localeCompare(b.plannedDate));
  }, [activeSchedule, scopedTasks]);

  const unscheduledPours = scopedPours.filter(
    (p) => !scopedSchedules.some((s) => s.pourId === p.id)
  );

  return (
    <div className="flex flex-col gap-5">
      {unscheduledPours.length > 0 && (
        <div className="rounded-2xl border border-amber-200 bg-amber-50/90 p-4 text-xs text-amber-950">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 font-bold">
              <AlertTriangle className="h-4 w-4 text-amber-600" />
              {unscheduledPours.length} pour(s) do not have a generated curing schedule yet:{" "}
              {unscheduledPours.map((p) => p.elementName).join(", ")}
            </div>
            <button
              type="button"
              onClick={() => onOpenScheduleGenerator(unscheduledPours[0])}
              className="rounded-xl bg-amber-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-amber-700"
            >
              Generate Schedule Now
            </button>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        {/* Schedule List */}
        <div className="bw-glass-card rounded-[24px] p-5 xl:col-span-5">
          <div className="mb-3.5 flex items-center justify-between gap-2">
            <div>
              <h3 className="font-display text-base font-bold text-slate-900">
                Curing Schedules ({scopedSchedules.length})
              </h3>
              <p className="text-xs text-slate-500">
                Approve, reschedule, activate, or regenerate plans
              </p>
            </div>
            <button
              type="button"
              onClick={() => onOpenScheduleGenerator(scopedPours[0] || null)}
              className="inline-flex items-center gap-1 rounded-xl bg-emerald-700 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-800"
            >
              <Sparkles className="h-3.5 w-3.5" />
              Generate
            </button>
          </div>

          <div className="flex flex-col gap-2.5">
            {scopedSchedules.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-200 p-6 text-center text-xs text-slate-500">
                No curing schedules in scope. Click <strong>Generate</strong> to create one.
              </div>
            ) : (
              scopedSchedules.map((sch) => {
                const isSelected = activeSchedule?.id === sch.id;
                const schTasks = scopedTasks.filter((t) => t.pourId === sch.pourId);
                const doneCount = schTasks.filter((t) => t.status === "Completed").length;
                const pct = schTasks.length ? Math.round((doneCount / schTasks.length) * 100) : 0;
                const todayStr = getLocalDateStr();
                const dueTasks = schTasks.filter(
                  (t) =>
                    t.plannedDate <= todayStr ||
                    t.status === "Completed" ||
                    t.status === "Missed" ||
                    t.status === "Overdue"
                );
                const duePct = dueTasks.length
                  ? Math.round(
                      (dueTasks.filter((t) => t.status === "Completed").length / dueTasks.length) *
                        100
                    )
                  : null;

                return (
                  <div
                    key={sch.id}
                    onClick={() => setSelectedScheduleId(sch.id)}
                    className={`cursor-pointer rounded-2xl border p-3.5 transition ${
                      isSelected
                        ? "border-emerald-400 bg-emerald-50/60 shadow-xs"
                        : "border-slate-100 bg-white/90 hover:border-emerald-200"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="text-xs font-extrabold text-slate-900">
                          {sch.elementName}{" "}
                          <span className="font-semibold text-slate-500">({sch.id})</span>
                        </div>
                        <div className="mt-0.5 text-[11px] text-slate-600">
                          {sch.method} &bull; {sch.durationDays} days ({formatShortDate(sch.startDate)}{" "}
                          &rarr; {formatShortDate(sch.endDate)})
                        </div>
                      </div>
                      <span
                        className={`rounded-lg border px-2 py-0.5 text-[10.5px] font-bold ${getStatusPill(
                          sch.status
                        )}`}
                      >
                        {sch.status}
                      </span>
                    </div>

                    <div className="mt-2 flex items-center justify-between text-[11px] text-slate-500">
                      <span>
                        {sch.approved ? `Approved by ${sch.approvedBy}` : "Draft — Awaiting approval"}
                      </span>
                      <span className="font-bold text-slate-800">
                        {doneCount}/{schTasks.length} overall ({pct}%)
                        {duePct !== null ? ` • ${duePct}% due` : ""}
                      </span>
                    </div>

                    <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                      <div
                        className="h-full rounded-full bg-emerald-600"
                        style={{ width: `${pct}%` }}
                      />
                    </div>

                    <div className="mt-2.5 flex flex-wrap gap-1.5">
                      {!sch.approved && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            approveCuringSchedule(sch.id);
                          }}
                          className="rounded-lg bg-emerald-700 px-2.5 py-1 text-[10.5px] font-bold text-white hover:bg-emerald-800"
                        >
                          Approve &amp; Activate
                        </button>
                      )}
                      {sch.status !== "Active" && sch.approved && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            updateCuringSchedule(sch.id, { status: "Active" });
                          }}
                          className="rounded-lg border border-sky-200 bg-sky-50 px-2.5 py-1 text-[10.5px] font-bold text-sky-700 hover:bg-sky-100"
                        >
                          Mark Active
                        </button>
                      )}
                      {sch.status !== "Completed" && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            updateCuringSchedule(sch.id, { status: "Completed" });
                          }}
                          className="rounded-lg border border-emerald-200 bg-white px-2.5 py-1 text-[10.5px] font-bold text-emerald-700 hover:bg-emerald-50"
                        >
                          Mark Completed
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setRescheduleError("");
                          setRescheduleForm({
                            scheduleId: sch.id,
                            startDate: sch.startDate,
                            durationDays: String(sch.durationDays),
                          });
                        }}
                        className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[10.5px] font-bold text-slate-600 hover:bg-slate-50"
                      >
                        Reschedule
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {rescheduleForm && (
            <div className="mt-4 rounded-2xl border border-emerald-200 bg-emerald-50/70 p-3.5 text-xs">
              <div className="mb-2 font-bold text-emerald-950">
                Reschedule {rescheduleForm.scheduleId}
              </div>
              {rescheduleError && (
                <div className="mb-2 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-[11px] font-semibold text-rose-700">
                  {rescheduleError}
                </div>
              )}
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-[10.5px] font-bold text-slate-600">New Start Date</label>
                  <input
                    type="date"
                    value={rescheduleForm.startDate}
                    onChange={(e) =>
                      setRescheduleForm({ ...rescheduleForm, startDate: e.target.value })
                    }
                    className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs"
                  />
                </div>
                <div>
                  <label className="text-[10.5px] font-bold text-slate-600">Duration (Days)</label>
                  <input
                    type="number"
                    min="1"
                    max="30"
                    value={rescheduleForm.durationDays}
                    onChange={(e) =>
                      setRescheduleForm({ ...rescheduleForm, durationDays: e.target.value })
                    }
                    className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs"
                  />
                </div>
              </div>
              <div className="mt-2.5 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setRescheduleError("");
                    setRescheduleForm(null);
                  }}
                  className="rounded-lg border border-slate-200 bg-white px-3 py-1 text-[11px] font-bold text-slate-600"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (!rescheduleForm.startDate) {
                      return setRescheduleError("Start date is required.");
                    }
                    const d = Number(rescheduleForm.durationDays);
                    if (!Number.isFinite(d) || d < 1 || d > 30) {
                      return setRescheduleError("Duration must be between 1 and 30 days.");
                    }
                    const res = updateCuringSchedule(rescheduleForm.scheduleId, {
                      startDate: rescheduleForm.startDate,
                      durationDays: Math.round(d),
                    });
                    if (res && !res.ok) {
                      return setRescheduleError(res.error || "Could not reschedule.");
                    }
                    setRescheduleError("");
                    setRescheduleForm(null);
                  }}
                  className="rounded-lg bg-emerald-700 px-3 py-1 text-[11px] font-bold text-white"
                >
                  Apply Reschedule
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Daily Task Checklist for Selected Schedule */}
        <div className="bw-glass-card rounded-[24px] p-5 xl:col-span-7">
          {activeSchedule ? (
            <>
              <div className="mb-3.5 flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                <div>
                  <h3 className="font-display text-base font-bold text-slate-900">
                    Daily Curing Tasks &mdash; {activeSchedule.elementName}
                  </h3>
                  <p className="text-xs text-slate-500">
                    Spec: {activeSchedule.specificationRef} &bull; Basis: {activeSchedule.basisNote}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    const p = scopedPours.find((item) => item.id === activeSchedule.pourId);
                    if (p) onOpenScheduleGenerator(p);
                  }}
                  className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-50"
                >
                  <Edit3 className="h-3.5 w-3.5" />
                  Edit / Regenerate
                </button>
              </div>

              <div className="flex max-h-[460px] flex-col gap-2 overflow-y-auto pr-1">
                {scheduleTasks.map((task) => {
                  const todayStr = getLocalDateStr();
                  const effectiveStatus =
                    task.status === "Pending" && task.plannedDate < todayStr
                      ? "Overdue"
                      : task.status;
                  return (
                    <div
                      key={task.id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-slate-100 bg-white/90 px-3.5 py-2.5 text-xs"
                    >
                      <div className="flex items-center gap-3">
                        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-emerald-50 font-display text-[11px] font-extrabold text-emerald-800">
                          D{task.dayNumber}
                        </span>
                        <div>
                          <div className="font-bold text-slate-800">
                            {formatShortDate(task.plannedDate)} &bull; {task.shift} Shift (
                            {task.plannedTime})
                          </div>
                          <div className="text-[11px] text-slate-500">
                            {task.method}
                            {task.completedAt ? ` • Logged ${task.completedAt}` : ""}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        <span
                          className={`rounded-lg border px-2 py-0.5 text-[10.5px] font-bold ${getStatusPill(
                            effectiveStatus
                          )}`}
                        >
                          {effectiveStatus}
                        </span>
                        {effectiveStatus !== "Completed" && (
                          <button
                            type="button"
                            onClick={() => onLogTask(task)}
                            className="rounded-lg bg-emerald-700 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-emerald-800"
                          >
                            Log Check
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </>
          ) : (
            <div className="flex h-full items-center justify-center py-12 text-xs font-semibold text-slate-500">
              Select or generate a curing schedule to view its daily tasks.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

/* ============================================================================
   3. DAILY CURING ACTIVITY LOG SECTION
   ============================================================================ */
export function ActivityLogSection({
  scopedPours,
  scopedLogs,
  onOpenNewLog,
  onEditLog,
}) {
  const { deleteCuringActivityLog, showToast } = useBuildWise();
  const [search, setSearch] = useState("");
  const [pourFilter, setPourFilter] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState("All");
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);

  const filteredLogs = useMemo(() => {
    const q = search.trim().toLowerCase();
    return scopedLogs.filter((l) => {
      const matchPour = pourFilter === "ALL" || l.pourId === pourFilter;
      const matchStatus = statusFilter === "All" || l.status === statusFilter;
      const matchQ =
        !q ||
        l.elementName.toLowerCase().includes(q) ||
        l.workerName.toLowerCase().includes(q) ||
        l.moistureCondition.toLowerCase().includes(q) ||
        l.remarks.toLowerCase().includes(q);
      return matchPour && matchStatus && matchQ;
    });
  }, [scopedLogs, pourFilter, statusFilter, search]);

  const handleExportLogsCsv = () => {
    if (filteredLogs.length === 0) {
      showToast("No curing activity logs match the current filter to export.", "warning");
      return;
    }
    const headers = [
      "Log ID",
      "Pour ID",
      "Project",
      "Element",
      "Date",
      "Time",
      "Shift",
      "Method",
      "Duration (hrs)",
      "Status",
      "Moisture Condition",
      "Worker",
      "Supervisor",
      "Remarks",
    ];
    const rows = filteredLogs.map((l) => [
      l.id,
      l.pourId,
      l.projectName,
      l.elementName,
      l.date,
      l.time,
      l.shift,
      l.method,
      l.durationHours,
      l.status,
      l.moistureCondition,
      l.workerName,
      l.supervisor,
      l.remarks,
    ]);
    exportRowsToCsv(`buildwise-curing-logs-${getLocalDateStr()}.csv`, headers, rows);
    showToast(`Exported ${rows.length} curing activity log(s) to CSV.`);
  };

  return (
    <section className="bw-glass-card rounded-[24px] p-5">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-base font-bold text-slate-900 sm:text-lg">
            Daily Curing Activity Log ({filteredLogs.length})
          </h2>
          <p className="text-xs font-medium text-slate-500">
            Complete site inspection history, moisture observations, worker logs, and photo records
          </p>
        </div>

        <div className="no-print flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-1.5">
            <Search className="h-3.5 w-3.5 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search element, worker, remarks..."
              className="w-40 bg-transparent text-xs font-medium text-slate-800 placeholder-slate-400 outline-none sm:w-48"
            />
          </div>

          <select
            value={pourFilter}
            onChange={(e) => setPourFilter(e.target.value)}
            className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 outline-none"
          >
            <option value="ALL">All Elements</option>
            {scopedPours.map((p) => (
              <option key={p.id} value={p.id}>
                {p.elementName}
              </option>
            ))}
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 outline-none"
          >
            <option value="All">All Statuses</option>
            {ACTIVITY_STATUSES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={handleExportLogsCsv}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-50"
          >
            <Download className="h-3.5 w-3.5" />
            Export CSV
          </button>

          <button
            type="button"
            onClick={onOpenNewLog}
            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-700 px-3.5 py-1.5 text-xs font-bold text-white shadow-xs hover:bg-emerald-800"
          >
            <Plus className="h-3.5 w-3.5" />
            Log Curing Activity
          </button>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full min-w-[820px] border-collapse text-left">
          <thead>
            <tr className="border-b border-slate-200/80 text-[11px] font-bold tracking-wider text-slate-400 uppercase">
              <th className="py-2.5 pr-3">Date &amp; Shift</th>
              <th className="py-2.5 pr-3">Element</th>
              <th className="py-2.5 pr-3">Method &amp; Duration</th>
              <th className="py-2.5 pr-3">Moisture / Condition</th>
              <th className="py-2.5 pr-3">Worker / Supervisor</th>
              <th className="py-2.5 pr-3">Status</th>
              <th className="py-2.5 pr-3">Remarks &amp; Photo</th>
              <th className="no-print py-2.5 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 text-xs">
            {filteredLogs.length === 0 ? (
              <tr>
                <td colSpan={8} className="py-10 text-center text-xs font-semibold text-slate-500">
                  No curing activity logs found for the selected filters.
                </td>
              </tr>
            ) : (
              filteredLogs.map((log) => (
                <tr key={log.id} className="hover:bg-emerald-50/30">
                  <td className="py-3 pr-3">
                    <div className="font-bold text-slate-900">{formatShortDate(log.date)}</div>
                    <div className="text-[10.5px] text-slate-500">
                      {log.shift} ({log.time})
                    </div>
                  </td>
                  <td className="py-3 pr-3">
                    <div className="font-bold text-slate-800">{log.elementName}</div>
                    <div className="text-[10.5px] text-slate-400">{log.projectName}</div>
                  </td>
                  <td className="py-3 pr-3">
                    <div className="font-semibold text-slate-700">{log.method}</div>
                    <div className="text-[10.5px] text-slate-400">{log.durationHours} hrs</div>
                  </td>
                  <td className="py-3 pr-3 font-medium text-slate-700">
                    {log.moistureCondition}
                    {log.materialConsumed && (
                      <div className="mt-0.5 text-[10px] font-bold text-blue-700">
                        Used: {log.materialConsumed.quantity} {log.materialConsumed.unit}{" "}
                        {log.materialConsumed.materialName}
                      </div>
                    )}
                  </td>
                  <td className="py-3 pr-3">
                    <div className="font-semibold text-slate-800">{log.workerName}</div>
                    <div className="text-[10.5px] text-slate-400">Sup: {log.supervisor}</div>
                  </td>
                  <td className="py-3 pr-3">
                    <span
                      className={`inline-block rounded-lg border px-2 py-0.5 text-[11px] font-bold ${getStatusPill(
                        log.status
                      )}`}
                    >
                      {log.status}
                    </span>
                  </td>
                  <td className="py-3 pr-3 max-w-[220px]">
                    <div className="truncate text-slate-600" title={log.remarks}>
                      {log.remarks || "—"}
                    </div>
                    {log.photoDataUrl && (
                      <img
                        src={log.photoDataUrl}
                        alt={log.photoName || "Site photo"}
                        className="mt-1 h-8 w-12 rounded-md object-cover ring-1 ring-slate-200"
                      />
                    )}
                  </td>
                  <td className="no-print py-3 text-right">
                    <div className="inline-flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => onEditLog(log)}
                        title="Edit Log"
                        className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-600 hover:border-amber-300 hover:text-amber-700"
                      >
                        <Edit3 className="h-3.5 w-3.5" />
                      </button>
                      {confirmDeleteId === log.id ? (
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => {
                              deleteCuringActivityLog(log.id);
                              setConfirmDeleteId(null);
                            }}
                            className="rounded-lg bg-rose-600 px-2 py-1 text-[10.5px] font-bold text-white hover:bg-rose-700"
                          >
                            Confirm
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-[10.5px] font-bold text-slate-600 hover:bg-slate-50"
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(log.id)}
                          title="Delete Log"
                          className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-500 hover:border-rose-300 hover:bg-rose-50 hover:text-rose-600"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}

/* ============================================================================
   4. REPORTS & ALERTS SECTION (PROJECT SUMMARY, EXPORTS, PRINTABLE REPORT)
   ============================================================================ */
export function ReportsAndAlertsSection({
  metrics,
  scopedAlerts,
  scopedPours,
  scopedSchedules,
  scopedTasks,
  scopedLogs,
  onViewPourById,
  onLogPourById,
}) {
  const { curingAlerts, resolveCuringAlert, reopenCuringAlert, showToast } = useBuildWise();
  const [alertFilter, setAlertFilter] = useState("open");
  const alertList = scopedAlerts || curingAlerts;

  const visibleAlerts = useMemo(() => {
    if (alertFilter === "open") return alertList.filter((a) => !a.resolved);
    if (alertFilter === "resolved") return alertList.filter((a) => a.resolved);
    return alertList;
  }, [alertList, alertFilter]);

  const completedPours = scopedPours.filter((p) => p.status === "Completed");
  const pendingTasks = scopedTasks.filter((t) => t.status === "Pending");
  const overdueTasks = scopedTasks.filter(
    (t) => t.status === "Overdue" || (t.status === "Pending" && t.plannedDate < getLocalDateStr())
  );
  const completedSchedules = scopedSchedules.filter((s) => s.status === "Completed").length;

  const handleExportFullReportCsv = () => {
    if (metrics.elementProgressList.length === 0) {
      showToast("No elements in scope to export.", "warning");
      return;
    }
    const headers = [
      "Project",
      "Element",
      "Type",
      "Grade",
      "Location",
      "Method",
      "Schedule Status",
      "Overall Progress (%)",
      "Due Compliance (%)",
      "Completed Tasks",
      "Total Tasks",
      "Pour Status",
      "Expected Completion",
    ];
    const rows = metrics.elementProgressList.map((el) => {
      const pour = scopedPours.find((p) => p.id === el.pourId);
      return [
        el.projectName,
        el.elementName,
        el.elementType,
        el.grade,
        el.location,
        el.method,
        el.scheduleStatus,
        el.pct,
        el.dueCompliancePct !== null ? el.dueCompliancePct : "N/A",
        el.completedCount,
        el.totalCount,
        el.status,
        pour?.expectedCompletionDate || "",
      ];
    });
    exportRowsToCsv(`buildwise-curing-report-${getLocalDateStr()}.csv`, headers, rows);
    showToast(`Exported curing summary report (${rows.length} elements) to CSV.`);
  };

  return (
    <div className="flex flex-col gap-5">
      {/* Alerts & Recommendations Center */}
      <section className="bw-glass-card rounded-[24px] p-5">
        <div className="mb-3.5 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 text-rose-600" />
            <h3 className="font-display text-base font-bold text-slate-900">
              Curing Alerts &amp; Rule-Based Recommendations ({alertList.filter((a) => !a.resolved).length} Active)
            </h3>
          </div>
          <div className="no-print flex items-center gap-1 rounded-xl border border-slate-200 bg-white p-0.5 text-[11px] font-bold">
            {["open", "resolved", "all"].map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setAlertFilter(tab)}
                className={`rounded-lg px-2.5 py-1 capitalize ${
                  alertFilter === tab ? "bg-emerald-700 text-white" : "text-slate-600"
                }`}
              >
                {tab}
              </button>
            ))}
          </div>
        </div>

        {visibleAlerts.length === 0 ? (
          <div className="flex items-center justify-center gap-2 rounded-2xl border border-emerald-100 bg-emerald-50/70 py-6 text-xs font-semibold text-emerald-800">
            <CheckCircle2 className="h-4 w-4" />
            No {alertFilter === "open" ? "active" : ""} curing alerts in this view.
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2">
            {visibleAlerts.map((al) => (
              <div
                key={al.id}
                className={`flex flex-col justify-between gap-2.5 rounded-2xl border p-3.5 text-xs ${
                  al.resolved
                    ? "border-emerald-200 bg-emerald-50/60"
                    : al.severity === "critical"
                    ? "border-rose-200 bg-rose-50/80"
                    : "border-amber-200 bg-amber-50/80"
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-slate-900">{al.title}</span>
                    <span className="rounded-md bg-white/80 px-2 py-0.5 text-[10px] font-bold text-slate-600">
                      {al.category}
                    </span>
                  </div>
                  <p className="mt-1 text-[11.5px] text-slate-700">{al.message}</p>
                  <div className="mt-1.5 text-[10.5px] font-semibold text-slate-500">
                    Element: {al.relatedElement} &bull; Source: {al.sourceLabel}
                  </div>
                </div>
                <div className="no-print flex flex-wrap items-center gap-1.5">
                  {al.relatedPourId && (
                    <>
                      <button
                        type="button"
                        onClick={() => onViewPourById(al.relatedPourId)}
                        className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-bold text-slate-700 hover:bg-slate-50"
                      >
                        View Element
                      </button>
                      <button
                        type="button"
                        onClick={() => onLogPourById(al.relatedPourId)}
                        className="rounded-lg bg-emerald-700 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-emerald-800"
                      >
                        Update Curing Log
                      </button>
                    </>
                  )}
                  {!al.resolved ? (
                    <button
                      type="button"
                      onClick={() => resolveCuringAlert(al.id)}
                      className="ml-auto rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-bold text-slate-700 hover:bg-slate-50"
                    >
                      Mark Resolved
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => reopenCuringAlert(al.id)}
                      className="ml-auto inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-bold text-slate-600 hover:bg-slate-50"
                    >
                      <RotateCcw className="h-3 w-3" /> Reopen
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Comprehensive Curing Report */}
      <section className="bw-glass-card rounded-[24px] p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3.5">
          <div>
            <h3 className="font-display text-base font-bold text-slate-900 sm:text-lg">
              Curing Compliance &amp; Engineering Summary Report
            </h3>
            <p className="text-xs font-medium text-slate-500">
              Generated directly from persisted BUILDORA curing pours, schedules, tasks, and field
              logs
            </p>
          </div>
          <div className="no-print flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleExportFullReportCsv}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-700 px-3.5 py-2 text-xs font-bold text-white shadow-xs hover:bg-emerald-800"
            >
              <FileSpreadsheet className="h-3.5 w-3.5" />
              Export Report CSV
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
            >
              <Printer className="h-3.5 w-3.5" />
              Print Report
            </button>
          </div>
        </div>

        {/* Summary KPI Grid */}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          <div className="rounded-2xl bg-sky-50/80 p-3">
            <div className="text-[10.5px] font-bold text-sky-700">Active Pours</div>
            <div className="font-display text-xl font-extrabold text-sky-950">
              {metrics.activePoursCount}
            </div>
          </div>
          <div className="rounded-2xl bg-emerald-50/80 p-3">
            <div className="text-[10.5px] font-bold text-emerald-700">Completed Pours</div>
            <div className="font-display text-xl font-extrabold text-emerald-950">
              {completedPours.length}
            </div>
          </div>
          <div className="rounded-2xl bg-amber-50/80 p-3">
            <div className="text-[10.5px] font-bold text-amber-700">Pending Tasks</div>
            <div className="font-display text-xl font-extrabold text-amber-950">
              {pendingTasks.length}
            </div>
          </div>
          <div className="rounded-2xl bg-rose-50/80 p-3">
            <div className="text-[10.5px] font-bold text-rose-700">Overdue Tasks</div>
            <div className="font-display text-xl font-extrabold text-rose-950">
              {overdueTasks.length}
            </div>
          </div>
          <div className="rounded-2xl bg-emerald-50/80 p-3">
            <div className="text-[10.5px] font-bold text-emerald-700">Compliance</div>
            <div className="font-display text-xl font-extrabold text-emerald-950">
              {metrics.compliancePct !== null ? `${metrics.compliancePct}%` : "—"}
            </div>
          </div>
          <div className="rounded-2xl bg-slate-50 p-3">
            <div className="text-[10.5px] font-bold text-slate-600">Schedules Done</div>
            <div className="font-display text-xl font-extrabold text-slate-900">
              {completedSchedules}/{scopedSchedules.length}
            </div>
          </div>
        </div>

        {/* Project-wise Curing Summary Table */}
        <div className="mt-5">
          <h4 className="mb-2 text-xs font-bold tracking-wider text-slate-400 uppercase">
            Project-Wise Curing Summary
          </h4>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[540px] border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-[11px] font-bold text-slate-400 uppercase">
                  <th className="py-2 pr-3">Project</th>
                  <th className="py-2 pr-3">Total Pours</th>
                  <th className="py-2 pr-3">Active</th>
                  <th className="py-2 pr-3">Overall Curing Progress</th>
                  <th className="py-2">Compliance</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {metrics.projectProgressList.map((proj) => (
                  <tr key={proj.projectId}>
                    <td className="py-2.5 pr-3 font-bold text-slate-800">{proj.projectName}</td>
                    <td className="py-2.5 pr-3 font-semibold text-slate-600">{proj.pourCount}</td>
                    <td className="py-2.5 pr-3 font-semibold text-slate-600">{proj.activeCount}</td>
                    <td className="py-2.5 pr-3">
                      <div className="flex items-center gap-2">
                        <div className="h-2 w-24 overflow-hidden rounded-full bg-slate-100">
                          <div
                            className="h-full rounded-full bg-emerald-600"
                            style={{ width: `${proj.progressPct}%` }}
                          />
                        </div>
                        <span className="font-bold text-slate-800">{proj.progressPct}%</span>
                      </div>
                    </td>
                    <td className="py-2.5 font-bold text-emerald-700">
                      {proj.compliancePct !== null ? `${proj.compliancePct}%` : "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Recent Logs Snapshot for Print */}
        <div className="mt-5">
          <h4 className="mb-2 text-xs font-bold tracking-wider text-slate-400 uppercase">
            Recorded Activity Logs ({scopedLogs.length} total)
          </h4>
          <div className="flex flex-col gap-1.5 text-xs">
            {scopedLogs.slice(0, 8).map((l) => (
              <div
                key={l.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-100 bg-slate-50/70 px-3 py-2"
              >
                <span>
                  <strong>{formatShortDate(l.date)}</strong> &bull; {l.shift} &bull;{" "}
                  <strong>{l.elementName}</strong> ({l.method}, {l.durationHours}h) —{" "}
                  {l.moistureCondition}
                </span>
                <span
                  className={`rounded-lg border px-2 py-0.5 text-[10.5px] font-bold ${getStatusPill(
                    l.status
                  )}`}
                >
                  {l.status}
                </span>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
