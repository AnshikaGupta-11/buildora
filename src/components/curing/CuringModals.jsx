import React, { useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  Calendar,
  Camera,
  CheckCircle2,
  ClipboardCheck,
  CloudRain,
  Droplets,
  Info,
  MapPin,
  Package,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Trash2,
  UserCheck,
  Wind,
  X,
} from "lucide-react";
import { useBuildWise } from "../../context/BuildWiseContext";
import {
  ACTIVITY_STATUSES,
  CONCRETE_GRADES,
  CURING_METHODS,
  CURING_SHIFTS,
  ELEMENT_TYPES,
  MOISTURE_CONDITIONS,
  POUR_STATUSES,
  computePourProgress,
  formatShortDate,
  getIllustrativeCuringGuidance,
} from "../../utils/curingHelpers";
import { addDaysStr, getLocalDateStr, isWorkerUnavailableToday } from "../../utils/workerHelpers";
import { WeatherConditionIcon } from "./CuringArtwork";

function ModalShell({ title, subtitle, icon: Icon, iconBg, maxWidth = "max-w-2xl", onClose, children }) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-3 backdrop-blur-xs sm:p-4"
      role="dialog"
      aria-modal="true"
    >
      <div
        className={`bw-glass-card relative max-h-[92vh] w-full ${maxWidth} overflow-y-auto rounded-[24px] bg-white p-5 shadow-2xl sm:p-6`}
      >
        <div className="mb-4 flex items-start justify-between gap-3 border-b border-slate-100 pb-3.5">
          <div className="flex items-center gap-3">
            <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl ${iconBg}`}>
              <Icon className="h-5 w-5" />
            </span>
            <div>
              <h3 className="font-display text-lg font-extrabold text-slate-900">{title}</h3>
              {subtitle && <p className="text-xs font-medium text-slate-500">{subtitle}</p>}
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
            aria-label="Close modal"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

const inputCls =
  "mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-800 outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-200/70";
const labelCls = "block text-[11.5px] font-bold text-slate-600";

/* ============================================================================
   1. ADD / EDIT CONCRETE POUR MODAL
   ============================================================================ */
export function PourFormModal({ open, editing, defaultProjectId, onClose }) {
  const {
    user,
    projects,
    selectedProjectId,
    workers,
    attendanceRecords,
    addCuringPour,
    updateCuringPour,
  } = useBuildWise();

  const [error, setError] = useState("");
  const [form, setForm] = useState({
    projectId: selectedProjectId,
    elementName: "",
    elementType: "Slab",
    location: "",
    concreteGrade: "M30",
    castingDate: getLocalDateStr(),
    castingTime: "09:00",
    mixDetails: "",
    curingMethod: "Ponding",
    plannedDurationDays: "7",
    specificationRef: "IS 456:2000 Cl. 13.5",
    supervisor: user.name,
    assignedWorkerId: "",
    curingStartDate: getLocalDateStr(),
    expectedCompletionDate: addDaysStr(getLocalDateStr(), 6),
    actualCompletionDate: "",
    status: "Active",
    remarks: "",
  });

  useEffect(() => {
    if (!open) return;
    setError("");
    if (editing) {
      setForm({
        projectId: editing.projectId || selectedProjectId,
        elementName: editing.elementName || "",
        elementType: editing.elementType || "Slab",
        location: editing.location || "",
        concreteGrade: editing.concreteGrade || "M30",
        castingDate: editing.castingDate || getLocalDateStr(),
        castingTime: editing.castingTime || "09:00",
        mixDetails: editing.mixDetails || "",
        curingMethod: editing.curingMethod || "Ponding",
        plannedDurationDays: String(editing.plannedDurationDays || 7),
        specificationRef: editing.specificationRef || "IS 456:2000 Cl. 13.5",
        supervisor: editing.supervisor || user.name,
        assignedWorkerId: editing.assignedWorkerId || "",
        curingStartDate: editing.curingStartDate || editing.castingDate || getLocalDateStr(),
        expectedCompletionDate: editing.expectedCompletionDate || addDaysStr(getLocalDateStr(), 6),
        actualCompletionDate: editing.actualCompletionDate || "",
        status: editing.status || "Active",
        remarks: editing.remarks || "",
      });
    } else {
      const projId =
        defaultProjectId && defaultProjectId !== "ALL" ? defaultProjectId : selectedProjectId;
      const today = getLocalDateStr();
      const firstWorker =
        workers.find(
          (w) =>
            w.projectId === projId &&
            !isWorkerUnavailableToday(w, attendanceRecords, today).unavailable
        ) ||
        workers.find((w) => w.projectId === projId) ||
        workers[0];
      setForm({
        projectId: projId,
        elementName: "",
        elementType: "Slab",
        location: "",
        concreteGrade: "M30",
        castingDate: today,
        castingTime: "09:00",
        mixDetails: "OPC 53 • w/c 0.45 • Slump 100mm",
        curingMethod: "Ponding",
        plannedDurationDays: "7",
        specificationRef: "IS 456:2000 Cl. 13.5",
        supervisor: user.name,
        assignedWorkerId: firstWorker?.id || "",
        curingStartDate: today,
        expectedCompletionDate: addDaysStr(today, 6),
        actualCompletionDate: "",
        status: "Active",
        remarks: "",
      });
    }
  }, [open, editing, defaultProjectId, selectedProjectId, user.name, workers]);

  if (!open) return null;

  const syncDates = (start, days) => {
    const d = Math.max(1, Math.min(60, Number(days) || 7));
    return addDaysStr(start || getLocalDateStr(), d - 1);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const days = Number(form.plannedDurationDays);
    if (!form.elementName.trim()) {
      return setError("Structural element name is required.");
    }
    if (!form.location.trim()) {
      return setError("Block / floor / location is required.");
    }
    if (!form.castingDate) {
      return setError("Casting date is required.");
    }
    if (!Number.isFinite(days) || days < 1 || days > 60) {
      return setError("Planned curing duration must be between 1 and 60 days.");
    }
    if (form.expectedCompletionDate && form.curingStartDate && form.expectedCompletionDate < form.curingStartDate) {
      return setError("Expected completion date cannot be earlier than curing start date.");
    }

    const res = editing
      ? updateCuringPour(editing.id, { ...form, plannedDurationDays: days })
      : addCuringPour({ ...form, plannedDurationDays: days });

    if (!res.ok) {
      return setError(res.error || "Could not save concrete pour.");
    }
    onClose();
  };

  return (
    <ModalShell
      title={editing ? `Edit Concrete Pour (${editing.id})` : "Add New Concrete Pour"}
      subtitle="Register cast concrete structural element for curing tracking"
      icon={Droplets}
      iconBg="bg-emerald-100 text-emerald-700"
      onClose={onClose}
    >
      {error && (
        <div className="mb-3 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="flex flex-col gap-3">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label className={labelCls}>Project *</label>
            <select
              className={inputCls}
              value={form.projectId}
              onChange={(e) => setForm({ ...form, projectId: e.target.value })}
            >
              {projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className={labelCls}>Structural Element Name *</label>
            <input
              required
              placeholder="e.g. Slab S-204, Column C-15"
              className={inputCls}
              value={form.elementName}
              onChange={(e) => setForm({ ...form, elementName: e.target.value })}
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div>
            <label className={labelCls}>Element Type *</label>
            <select
              className={inputCls}
              value={form.elementType}
              onChange={(e) => setForm({ ...form, elementType: e.target.value })}
            >
              {ELEMENT_TYPES.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className={labelCls}>Concrete Grade *</label>
            <select
              className={inputCls}
              value={form.concreteGrade}
              onChange={(e) => setForm({ ...form, concreteGrade: e.target.value })}
            >
              {CONCRETE_GRADES.map((g) => (
                <option key={g} value={g}>
                  {g}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className={labelCls}>Current Status</label>
            <select
              className={inputCls}
              value={form.status}
              onChange={(e) => setForm({ ...form, status: e.target.value })}
            >
              {POUR_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label className={labelCls}>Block / Floor / Location *</label>
            <input
              required
              placeholder="e.g. Block A • 3rd Floor Grid A1-C4"
              className={inputCls}
              value={form.location}
              onChange={(e) => setForm({ ...form, location: e.target.value })}
            />
          </div>
          <div>
            <label className={labelCls}>Concrete Mix Details</label>
            <input
              placeholder="e.g. OPC 53 • w/c 0.44 • 32 m³ RMC"
              className={inputCls}
              value={form.mixDetails}
              onChange={(e) => setForm({ ...form, mixDetails: e.target.value })}
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div>
            <label className={labelCls}>Casting Date *</label>
            <input
              type="date"
              required
              className={inputCls}
              value={form.castingDate}
              onChange={(e) => {
                const val = e.target.value;
                setForm({
                  ...form,
                  castingDate: val,
                  curingStartDate: val,
                  expectedCompletionDate: syncDates(val, form.plannedDurationDays),
                });
              }}
            />
          </div>
          <div>
            <label className={labelCls}>Casting Time</label>
            <input
              type="time"
              className={inputCls}
              value={form.castingTime}
              onChange={(e) => setForm({ ...form, castingTime: e.target.value })}
            />
          </div>
          <div>
            <label className={labelCls}>Curing Method *</label>
            <select
              className={inputCls}
              value={form.curingMethod}
              onChange={(e) => setForm({ ...form, curingMethod: e.target.value })}
            >
              {CURING_METHODS.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
          <div>
            <label className={labelCls}>Curing Start Date</label>
            <input
              type="date"
              className={inputCls}
              value={form.curingStartDate}
              onChange={(e) =>
                setForm({
                  ...form,
                  curingStartDate: e.target.value,
                  expectedCompletionDate: syncDates(e.target.value, form.plannedDurationDays),
                })
              }
            />
          </div>
          <div>
            <label className={labelCls}>Planned Days *</label>
            <input
              type="number"
              min="1"
              max="60"
              required
              className={inputCls}
              value={form.plannedDurationDays}
              onChange={(e) =>
                setForm({
                  ...form,
                  plannedDurationDays: e.target.value,
                  expectedCompletionDate: syncDates(form.curingStartDate, e.target.value),
                })
              }
            />
          </div>
          <div>
            <label className={labelCls}>Expected Completion</label>
            <input
              type="date"
              className={inputCls}
              value={form.expectedCompletionDate}
              onChange={(e) => setForm({ ...form, expectedCompletionDate: e.target.value })}
            />
          </div>
          <div>
            <label className={labelCls}>Actual Completion</label>
            <input
              type="date"
              className={inputCls}
              value={form.actualCompletionDate}
              onChange={(e) => setForm({ ...form, actualCompletionDate: e.target.value })}
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div>
            <label className={labelCls}>Approved Specification / Ref</label>
            <input
              placeholder="e.g. IS 456:2000 Cl. 13.5"
              className={inputCls}
              value={form.specificationRef}
              onChange={(e) => setForm({ ...form, specificationRef: e.target.value })}
            />
          </div>
          <div>
            <label className={labelCls}>Responsible Supervisor</label>
            <input
              placeholder="Site Engineer / QA Lead"
              className={inputCls}
              value={form.supervisor}
              onChange={(e) => setForm({ ...form, supervisor: e.target.value })}
            />
          </div>
          <div>
            <label className={labelCls}>Assigned Worker</label>
            <select
              className={inputCls}
              value={form.assignedWorkerId}
              onChange={(e) => setForm({ ...form, assignedWorkerId: e.target.value })}
            >
              <option value="">Unassigned</option>
              {workers.map((w) => {
                const avail = isWorkerUnavailableToday(w, attendanceRecords);
                return (
                  <option key={w.id} value={w.id}>
                    {w.fullName} ({w.role}) — {avail.unavailable ? avail.reason : w.availabilityStatus}
                  </option>
                );
              })}
            </select>
            {(() => {
              const selW = workers.find((w) => w.id === form.assignedWorkerId);
              if (!selW) return null;
              const avail = isWorkerUnavailableToday(selW, attendanceRecords);
              if (!avail.unavailable) return null;
              return (
                <p className="mt-1 text-[10.5px] font-semibold text-amber-700">
                  Warning: {selW.fullName} is currently {avail.reason}.
                </p>
              );
            })()}
          </div>
        </div>

        <div>
          <label className={labelCls}>Engineering Remarks</label>
          <textarea
            rows={2}
            placeholder="Formwork stripping notes, exposure class, ponding bund status..."
            className={inputCls}
            value={form.remarks}
            onChange={(e) => setForm({ ...form, remarks: e.target.value })}
          />
        </div>

        <div className="mt-2 flex justify-end gap-2 border-t border-slate-100 pt-3">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-50"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="rounded-xl bg-emerald-700 px-5 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-emerald-800"
          >
            {editing ? "Save Pour Changes" : "Register Concrete Pour"}
          </button>
        </div>
      </form>
    </ModalShell>
  );
}

/* ============================================================================
   2. POUR DETAILS & ELEMENT CURING HISTORY MODAL
   ============================================================================ */
export function PourDetailModal({ pour, onClose, onEdit, onLogActivity, onOpenSchedule }) {
  const { curingSchedules, curingTasks, curingActivityLogs } = useBuildWise();

  if (!pour) return null;

  const schedule = curingSchedules.find((s) => s.pourId === pour.id);
  const progress = computePourProgress(pour, curingTasks, curingActivityLogs);
  const elementLogs = curingActivityLogs.filter((l) => l.pourId === pour.id);

  return (
    <ModalShell
      title={`${pour.elementName} (${pour.id})`}
      subtitle={`${pour.projectName} • ${pour.location}`}
      icon={Droplets}
      iconBg="bg-emerald-100 text-emerald-700"
      maxWidth="max-w-3xl"
      onClose={onClose}
    >
      <div className="flex flex-col gap-4">
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
          <div className="rounded-2xl bg-emerald-50/80 p-3">
            <div className="text-[10.5px] font-bold text-emerald-700">Curing Progress</div>
            <div className="font-display text-xl font-extrabold text-emerald-900">
              {progress.pct}%
            </div>
            <div className="text-[10.5px] font-medium text-emerald-700">
              {progress.completedCount}/{progress.totalCount} overall
              {progress.dueCompliancePct !== null ? ` • ${progress.dueCompliancePct}% due` : ""}
            </div>
          </div>
          <div className="rounded-2xl bg-slate-50 p-3">
            <div className="text-[10.5px] font-bold text-slate-500">Concrete Grade</div>
            <div className="font-display text-xl font-extrabold text-slate-900">
              {pour.concreteGrade}
            </div>
            <div className="text-[10.5px] font-medium text-slate-500">{pour.elementType}</div>
          </div>
          <div className="rounded-2xl bg-sky-50/80 p-3">
            <div className="text-[10.5px] font-bold text-sky-700">Curing Method</div>
            <div className="mt-0.5 text-xs font-extrabold text-sky-950">{pour.curingMethod}</div>
            <div className="text-[10.5px] font-medium text-sky-700">
              {pour.plannedDurationDays} days planned
            </div>
          </div>
          <div className="rounded-2xl bg-amber-50/80 p-3">
            <div className="text-[10.5px] font-bold text-amber-700">Status</div>
            <div className="mt-0.5 text-sm font-extrabold text-amber-950">{pour.status}</div>
            <div className="text-[10.5px] font-medium text-amber-700">
              Due: {formatShortDate(pour.expectedCompletionDate)}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 rounded-2xl border border-slate-100 bg-slate-50/70 p-4 text-xs sm:grid-cols-2">
          <div>
            <span className="font-bold text-slate-500">Casting Date &amp; Time:</span>{" "}
            <span className="font-semibold text-slate-800">
              {formatShortDate(pour.castingDate)} at {pour.castingTime}
            </span>
          </div>
          <div>
            <span className="font-bold text-slate-500">Curing Window:</span>{" "}
            <span className="font-semibold text-slate-800">
              {formatShortDate(pour.curingStartDate)} &rarr; {formatShortDate(pour.expectedCompletionDate)}
            </span>
          </div>
          <div>
            <span className="font-bold text-slate-500">Mix Details:</span>{" "}
            <span className="font-semibold text-slate-800">{pour.mixDetails || "Not specified"}</span>
          </div>
          <div>
            <span className="font-bold text-slate-500">Approved Specification:</span>{" "}
            <span className="font-semibold text-slate-800">{pour.specificationRef}</span>
          </div>
          <div>
            <span className="font-bold text-slate-500">Supervisor:</span>{" "}
            <span className="font-semibold text-slate-800">{pour.supervisor}</span>
          </div>
          <div>
            <span className="font-bold text-slate-500">Assigned Worker:</span>{" "}
            <span className="font-semibold text-slate-800">
              {pour.assignedWorkerName || "Unassigned"}
            </span>
          </div>
          {pour.remarks && (
            <div className="sm:col-span-2">
              <span className="font-bold text-slate-500">Remarks:</span>{" "}
              <span className="text-slate-700">{pour.remarks}</span>
            </div>
          )}
        </div>

        <div className="rounded-2xl border border-slate-100 bg-white p-4">
          <div className="mb-2 flex items-center justify-between">
            <h4 className="font-display text-sm font-bold text-slate-800">
              Approved Schedule Status
            </h4>
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenSchedule?.(pour);
              }}
              className="text-xs font-bold text-emerald-700 hover:underline"
            >
              {schedule ? "Manage Schedule" : "Generate Schedule"} &rarr;
            </button>
          </div>
          {schedule ? (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-emerald-50/70 px-3 py-2 text-xs">
              <span>
                <strong>{schedule.id}</strong> &bull; {schedule.durationDays} days ({schedule.shifts.join(", ")}) &bull;{" "}
                {schedule.approved ? `Approved by ${schedule.approvedBy}` : "Pending Approval"}
              </span>
              <span
                className={`rounded-lg px-2 py-0.5 text-[11px] font-bold ${
                  schedule.status === "Completed" || schedule.status === "Active"
                    ? "bg-emerald-100 text-emerald-800"
                    : schedule.status === "Delayed"
                    ? "bg-rose-100 text-rose-800"
                    : "bg-amber-100 text-amber-800"
                }`}
              >
                {schedule.status}
              </span>
            </div>
          ) : (
            <div className="rounded-xl bg-amber-50 px-3 py-2 text-xs font-medium text-amber-800">
              No curing schedule generated yet for this pour.
            </div>
          )}
        </div>

        <div>
          <h4 className="mb-2 font-display text-sm font-bold text-slate-800">
            Curing Activity History ({elementLogs.length})
          </h4>
          {elementLogs.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-200 p-4 text-center text-xs text-slate-500">
              No curing activities recorded yet for {pour.elementName}.
            </div>
          ) : (
            <div className="flex max-h-56 flex-col gap-2 overflow-y-auto pr-1">
              {elementLogs.map((log) => (
                <div
                  key={log.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-100 bg-slate-50/80 px-3 py-2 text-xs"
                >
                  <div>
                    <div className="font-bold text-slate-800">
                      {formatShortDate(log.date)} &bull; {log.shift} ({log.time}) &bull; {log.method}
                    </div>
                    <div className="text-[11px] text-slate-500">
                      {log.moistureCondition} &bull; {log.durationHours}h &bull; By {log.workerName}
                      {log.remarks ? ` — "${log.remarks}"` : ""}
                    </div>
                  </div>
                  <span
                    className={`rounded-lg px-2 py-0.5 text-[11px] font-bold ${
                      log.status === "Completed"
                        ? "bg-emerald-100 text-emerald-700"
                        : log.status === "Missed" || log.status === "Overdue"
                        ? "bg-rose-100 text-rose-700"
                        : "bg-amber-100 text-amber-700"
                    }`}
                  >
                    {log.status}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="flex flex-wrap justify-end gap-2 border-t border-slate-100 pt-3">
          <button
            type="button"
            onClick={() => {
              onClose();
              onEdit?.(pour);
            }}
            className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
          >
            Edit Pour
          </button>
          <button
            type="button"
            onClick={() => {
              onClose();
              onLogActivity?.(pour);
            }}
            className="rounded-xl bg-emerald-700 px-4 py-2 text-xs font-bold text-white shadow-sm hover:bg-emerald-800"
          >
            Log Curing Activity
          </button>
        </div>
      </div>
    </ModalShell>
  );
}

/* ============================================================================
   3. CONFIRM DELETE POUR MODAL
   ============================================================================ */
export function ConfirmDeletePourModal({ pour, onCancel, onConfirm }) {
  if (!pour) return null;
  return (
    <ModalShell
      title="Confirm Delete Concrete Pour"
      subtitle="This action permanently removes the pour and its linked curing records"
      icon={Trash2}
      iconBg="bg-rose-100 text-rose-600"
      maxWidth="max-w-md"
      onClose={onCancel}
    >
      <p className="text-xs leading-relaxed font-medium text-slate-600">
        Are you sure you want to delete{" "}
        <strong className="text-slate-900">
          {pour.elementName} ({pour.id})
        </strong>{" "}
        from <strong>{pour.projectName}</strong>? Any generated curing schedule, tasks, and
        curing logs for this pour will also be removed.
      </p>
      <div className="mt-5 flex justify-end gap-2">
        <button
          type="button"
          onClick={onCancel}
          className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-50"
        >
          Cancel
        </button>
        <button
          type="button"
          onClick={onConfirm}
          className="rounded-xl bg-rose-600 px-4 py-2 text-xs font-bold text-white shadow-sm hover:bg-rose-700"
        >
          Delete Pour
        </button>
      </div>
    </ModalShell>
  );
}

/* ============================================================================
   4. ENGINEERING-RULE-BASED CURING SCHEDULE GENERATOR MODAL
   ============================================================================ */
export function ScheduleGeneratorModal({ open, initialPour, onClose }) {
  const {
    user,
    curingPours,
    curingSchedules,
    weather,
    generateAndSaveCuringSchedule,
  } = useBuildWise();

  const [pourId, setPourId] = useState("");
  const [cementType, setCementType] = useState("OPC");
  const [method, setMethod] = useState("Ponding");
  const [startDate, setStartDate] = useState(getLocalDateStr());
  const [durationDays, setDurationDays] = useState("7");
  const [shifts, setShifts] = useState(["Morning", "Evening"]);
  const [specificationRef, setSpecificationRef] = useState("IS 456:2000 Cl. 13.5");
  const [basisNote, setBasisNote] = useState("");
  const [approveNow, setApproveNow] = useState(true);
  const [allowRegenerate, setAllowRegenerate] = useState(false);
  const [error, setError] = useState("");

  const selectedPour = useMemo(
    () => curingPours.find((p) => p.id === pourId) || curingPours[0] || null,
    [curingPours, pourId]
  );

  const existingSchedule = useMemo(
    () => (selectedPour ? curingSchedules.find((s) => s.pourId === selectedPour.id) : null),
    [curingSchedules, selectedPour]
  );

  const guidance = useMemo(() => {
    if (!selectedPour) return null;
    return getIllustrativeCuringGuidance({
      elementType: selectedPour.elementType,
      concreteGrade: selectedPour.concreteGrade,
      curingMethod: method,
      cementType,
      weather,
    });
  }, [selectedPour, method, cementType, weather]);

  useEffect(() => {
    if (!open) return;
    setError("");
    setAllowRegenerate(false);
    const target = initialPour || curingPours[0];
    if (target) {
      setPourId(target.id);
      const sch = curingSchedules.find((s) => s.pourId === target.id);
      setMethod(sch?.method || target.curingMethod || "Ponding");
      setStartDate(sch?.startDate || target.curingStartDate || target.castingDate);
      setDurationDays(String(sch?.durationDays || target.plannedDurationDays || 7));
      setShifts(sch?.shifts || ["Morning", "Evening"]);
      setSpecificationRef(sch?.specificationRef || target.specificationRef || "IS 456:2000 Cl. 13.5");
      setBasisNote(sch?.basisNote || "");
    }
  }, [open, initialPour, curingPours, curingSchedules]);

  if (!open) return null;

  const handleApplyGuidance = () => {
    if (!guidance) return;
    setDurationDays(String(guidance.recommendedDays));
    setShifts(guidance.recommendedShifts);
    setBasisNote(`${guidance.basis} — ${guidance.reasons[0]}`);
  };

  const toggleShift = (shiftId) => {
    setShifts((prev) =>
      prev.includes(shiftId) ? prev.filter((s) => s !== shiftId) : [...prev, shiftId]
    );
  };

  const parsedDays = Math.max(1, Math.min(30, Number(durationDays) || 7));
  const previewEndDate = addDaysStr(startDate, parsedDays - 1);
  const previewTotalTasks = parsedDays * Math.max(1, shifts.length);

  const handleSubmit = (e) => {
    e.preventDefault();
    setError("");
    if (!selectedPour) return setError("Please select a concrete pour.");
    if (shifts.length === 0) return setError("Select at least one daily inspection shift.");
    if (existingSchedule && !allowRegenerate) {
      return setError(
        `Schedule ${existingSchedule.id} already exists for ${selectedPour.elementName}. Tick the engineer authorization box to regenerate.`
      );
    }

    const res = generateAndSaveCuringSchedule({
      pourId: selectedPour.id,
      method,
      startDate,
      durationDays: parsedDays,
      shifts,
      specificationRef,
      basisNote: basisNote || guidance?.basis || "Engineer-approved curing plan",
      approveNow,
      approvedBy: user.name,
      allowRegenerate,
    });

    if (!res.ok) {
      return setError(res.error);
    }
    onClose();
  };

  return (
    <ModalShell
      title="Engineering Curing Schedule Generator"
      subtitle="Configure, review illustrative basis, and approve daily curing tasks"
      icon={Calendar}
      iconBg="bg-emerald-100 text-emerald-700"
      maxWidth="max-w-3xl"
      onClose={onClose}
    >
      {!selectedPour ? (
        <div className="rounded-2xl border border-dashed border-slate-200 p-6 text-center text-xs font-semibold text-slate-500">
          Add a concrete pour first before generating a curing schedule.
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="flex flex-col gap-3.5">
          {error && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className={labelCls}>Concrete Pour / Element *</label>
              <select
                className={inputCls}
                value={pourId}
                onChange={(e) => {
                  const id = e.target.value;
                  setPourId(id);
                  setAllowRegenerate(false);
                  const p = curingPours.find((item) => item.id === id);
                  const sch = curingSchedules.find((s) => s.pourId === id);
                  if (p) {
                    setMethod(sch?.method || p.curingMethod);
                    setStartDate(sch?.startDate || p.curingStartDate);
                    setDurationDays(String(sch?.durationDays || p.plannedDurationDays));
                    setShifts(sch?.shifts || ["Morning", "Evening"]);
                    setSpecificationRef(sch?.specificationRef || p.specificationRef);
                  }
                }}
              >
                {curingPours.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.elementName} ({p.concreteGrade} • {p.projectName})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className={labelCls}>Cement / Mix Type (for illustrative rule)</label>
              <select
                className={inputCls}
                value={cementType}
                onChange={(e) => setCementType(e.target.value)}
              >
                <option value="OPC">Ordinary Portland Cement (OPC)</option>
                <option value="Blended / Pozzolanic (PPC/PSC)">
                  Blended / Pozzolanic Cement (PPC / PSC / GGBS)
                </option>
              </select>
            </div>
          </div>

          {guidance && (
            <div className="rounded-2xl border border-emerald-200/80 bg-emerald-50/70 p-3.5 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 font-bold text-emerald-900">
                  <Sparkles className="h-4 w-4 text-emerald-600" />
                  <span>
                    {guidance.basis}: <strong>{guidance.recommendedDays} days</strong> (
                    {guidance.recommendedShifts.join(" + ")})
                  </span>
                </div>
                <button
                  type="button"
                  onClick={handleApplyGuidance}
                  className="rounded-lg bg-emerald-700 px-3 py-1 text-[11px] font-bold text-white hover:bg-emerald-800"
                >
                  Apply Illustrative Values
                </button>
              </div>
              <ul className="mt-2 list-disc space-y-0.5 pl-4 text-[11px] text-emerald-900/90">
                {guidance.reasons.map((r, i) => (
                  <li key={i}>{r}</li>
                ))}
              </ul>
              <p className="mt-2 flex items-start gap-1.5 rounded-lg bg-white/80 px-2.5 py-1.5 text-[10.5px] font-semibold text-amber-800">
                <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-600" />
                {guidance.disclaimer}
              </p>
            </div>
          )}

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div>
              <label className={labelCls}>Approved Curing Method</label>
              <select
                className={inputCls}
                value={method}
                onChange={(e) => setMethod(e.target.value)}
              >
                {CURING_METHODS.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className={labelCls}>Curing Start Date</label>
              <input
                type="date"
                required
                className={inputCls}
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
              />
            </div>
            <div>
              <label className={labelCls}>Engineer-Configured Duration (Days)</label>
              <input
                type="number"
                min="1"
                max="30"
                required
                className={inputCls}
                value={durationDays}
                onChange={(e) => setDurationDays(e.target.value)}
              />
            </div>
          </div>

          <div>
            <label className={labelCls}>Daily Inspection Shifts</label>
            <div className="mt-1.5 flex flex-wrap gap-2">
              {CURING_SHIFTS.map((s) => {
                const active = shifts.includes(s.id);
                return (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => toggleShift(s.id)}
                    className={`rounded-xl border px-3 py-1.5 text-xs font-bold transition ${
                      active
                        ? "border-emerald-600 bg-emerald-700 text-white"
                        : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                    }`}
                  >
                    {s.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className={labelCls}>Project Specification / Standard Reference</label>
              <input
                className={inputCls}
                value={specificationRef}
                onChange={(e) => setSpecificationRef(e.target.value)}
              />
            </div>
            <div>
              <label className={labelCls}>Basis / Justification Note</label>
              <input
                placeholder="e.g. IS 456 Cl. 13.5 + site hot-weather QA"
                className={inputCls}
                value={basisNote}
                onChange={(e) => setBasisNote(e.target.value)}
              />
            </div>
          </div>

          {/* Schedule Preview */}
          <div className="rounded-2xl border border-slate-200 bg-slate-50/80 p-3 text-xs">
            <div className="font-bold text-slate-700">Schedule Preview</div>
            <div className="mt-1 flex flex-wrap items-center gap-4 text-[11.5px] text-slate-600">
              <span>
                Window: <strong>{formatShortDate(startDate)}</strong> &rarr;{" "}
                <strong>{formatShortDate(previewEndDate)}</strong> ({parsedDays} days)
              </span>
              <span>
                Tasks to generate: <strong>{previewTotalTasks}</strong> daily shift checks
              </span>
            </div>
          </div>

          {existingSchedule && (
            <div className="rounded-2xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
              <div className="flex items-center gap-2 font-bold">
                <AlertTriangle className="h-4 w-4 text-amber-600" />
                Existing schedule {existingSchedule.id} ({existingSchedule.status}) detected for{" "}
                {selectedPour.elementName}.
              </div>
              <label className="mt-2 flex cursor-pointer items-center gap-2 text-[11.5px] font-semibold">
                <input
                  type="checkbox"
                  checked={allowRegenerate}
                  onChange={(e) => setAllowRegenerate(e.target.checked)}
                  className="h-4 w-4 rounded accent-emerald-700"
                />
                Authorized Engineer Confirmation: Replace &amp; regenerate schedule (preserves
                completed logs)
              </label>
            </div>
          )}

          <label className="flex cursor-pointer items-center gap-2 text-xs font-bold text-slate-700">
            <input
              type="checkbox"
              checked={approveNow}
              onChange={(e) => setApproveNow(e.target.checked)}
              className="h-4 w-4 rounded accent-emerald-700"
            />
            Approve &amp; activate schedule immediately (Approver: {user.name})
          </label>

          <div className="mt-1 flex justify-end gap-2 border-t border-slate-100 pt-3">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-700 px-5 py-2 text-xs font-bold text-white shadow-sm hover:bg-emerald-800"
            >
              <ShieldCheck className="h-4 w-4" />
              {existingSchedule ? "Regenerate Schedule" : approveNow ? "Approve & Generate" : "Save Draft"}
            </button>
          </div>
        </form>
      )}
    </ModalShell>
  );
}

/* ============================================================================
   5. DAILY CURING ACTIVITY LOG MODAL (WITH PHOTO & MATERIAL CONSUMPTION)
   ============================================================================ */
export function ActivityLogModal({
  open,
  initialPour,
  initialTask,
  editingLog,
  onClose,
}) {
  const {
    user,
    curingPours,
    workers,
    attendanceRecords,
    materials,
    addCuringActivityLog,
    updateCuringActivityLog,
  } = useBuildWise();

  const [error, setError] = useState("");
  const [pourId, setPourId] = useState("");
  const [date, setDate] = useState(getLocalDateStr());
  const [time, setTime] = useState("08:30");
  const [shift, setShift] = useState("Morning");
  const [method, setMethod] = useState("Ponding");
  const [durationHours, setDurationHours] = useState("2");
  const [status, setStatus] = useState("Completed");
  const [moistureCondition, setMoistureCondition] = useState("Surface Wet / Ponded");
  const [workerId, setWorkerId] = useState("");
  const [supervisor, setSupervisor] = useState(user.name);
  const [remarks, setRemarks] = useState("");
  const [photoName, setPhotoName] = useState("");
  const [photoDataUrl, setPhotoDataUrl] = useState("");

  // Optional Material Consumption integration
  const [consumeMaterial, setConsumeMaterial] = useState(false);
  const [materialId, setMaterialId] = useState("");
  const [materialQty, setMaterialQty] = useState("1");
  const [confirmMaterialDeduction, setConfirmMaterialDeduction] = useState(false);

  useEffect(() => {
    if (!open) return;
    setError("");
    setConsumeMaterial(false);
    setConfirmMaterialDeduction(false);
    setMaterialQty("1");
    setMaterialId(materials[0]?.id || "");

    if (editingLog) {
      setPourId(editingLog.pourId || "");
      setDate(editingLog.date || getLocalDateStr());
      setTime(editingLog.time || "08:30");
      setShift(editingLog.shift || "Morning");
      setMethod(editingLog.method || "Ponding");
      setDurationHours(String(editingLog.durationHours || 2));
      setStatus(editingLog.status || "Completed");
      setMoistureCondition(editingLog.moistureCondition || "Surface Wet / Ponded");
      setWorkerId(editingLog.workerId || "");
      setSupervisor(editingLog.supervisor || user.name);
      setRemarks(editingLog.remarks || "");
      setPhotoName(editingLog.photoName || "");
      setPhotoDataUrl(editingLog.photoDataUrl || "");
      return;
    }

    const targetPour =
      (initialTask && curingPours.find((p) => p.id === initialTask.pourId)) ||
      initialPour ||
      curingPours.find((p) => p.status === "Active") ||
      curingPours[0];

    setPourId(targetPour?.id || "");
    setDate(initialTask?.plannedDate || getLocalDateStr());
    setTime(
      initialTask?.plannedTime ||
        new Date().toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })
    );
    setShift(initialTask?.shift || "Morning");
    setMethod(initialTask?.method || targetPour?.curingMethod || "Ponding");
    setDurationHours("2");
    setStatus("Completed");
    setMoistureCondition("Surface Wet / Ponded");
    setWorkerId(targetPour?.assignedWorkerId || workers[0]?.id || "");
    setSupervisor(targetPour?.supervisor || user.name);
    setRemarks("");
    setPhotoName("");
    setPhotoDataUrl("");
  }, [open, editingLog, initialTask, initialPour]);

  if (!open) return null;

  const selectedMaterial = materials.find((m) => m.id === materialId);

  const handlePhotoUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setError("Please select a valid image file (PNG/JPG/WebP).");
      return;
    }
    if (file.size > 450 * 1024) {
      setError("Image size must be under 450 KB for browser storage.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      setPhotoName(file.name);
      setPhotoDataUrl(String(reader.result || ""));
      setError("");
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    setError("");
    const hrs = Number(durationHours);
    if (!pourId) return setError("Please select a concrete pour / element.");
    if (!date) return setError("Activity date is required.");
    if (!Number.isFinite(hrs) || hrs <= 0 || hrs > 24) {
      return setError("Curing duration must be between 0.5 and 24 hours.");
    }
    if (!editingLog && consumeMaterial) {
      if (!selectedMaterial) {
        return setError("Please select an inventory material to deduct.");
      }
      const reqQty = Number(materialQty);
      if (!Number.isFinite(reqQty) || reqQty <= 0) {
        return setError("Material quantity used must be greater than zero.");
      }
      if (selectedMaterial.stock <= 0 || reqQty > selectedMaterial.stock) {
        return setError(
          `Insufficient stock for ${selectedMaterial.name}: requested ${reqQty} ${selectedMaterial.unit}, available ${selectedMaterial.stock} ${selectedMaterial.unit}.`
        );
      }
      if (!confirmMaterialDeduction) {
        return setError("Please confirm the inventory stock deduction checkbox before saving.");
      }
    }

    if (editingLog) {
      const workerObj = workers.find((w) => w.id === workerId);
      const res = updateCuringActivityLog(editingLog.id, {
        date,
        time,
        shift,
        method,
        durationHours: hrs,
        status,
        moistureCondition,
        workerId,
        workerName: workerObj?.fullName || editingLog.workerName,
        supervisor,
        remarks,
        photoName,
        photoDataUrl,
      });
      if (!res.ok) return setError(res.error);
      onClose();
      return;
    }

    const res = addCuringActivityLog({
      taskId: initialTask?.id || "",
      pourId,
      date,
      time,
      shift,
      method,
      durationHours: hrs,
      status,
      moistureCondition,
      workerId,
      supervisor,
      remarks,
      photoName,
      photoDataUrl,
      consumeMaterial,
      materialId,
      materialQty: Number(materialQty),
      confirmMaterialDeduction,
    });

    if (!res.ok) {
      return setError(res.error || "Could not log curing activity.");
    }
    onClose();
  };

  return (
    <ModalShell
      title={editingLog ? `Edit Curing Log (${editingLog.id})` : "Log Daily Curing Activity"}
      subtitle="Record curing execution, moisture condition, worker, and optional material usage"
      icon={ClipboardCheck}
      iconBg="bg-emerald-100 text-emerald-700"
      onClose={onClose}
    >
      {error && (
        <div className="mb-3 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="flex flex-col gap-3">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label className={labelCls}>Concrete Element / Pour *</label>
            <select
              disabled={Boolean(editingLog)}
              className={inputCls}
              value={pourId}
              onChange={(e) => {
                const id = e.target.value;
                setPourId(id);
                const p = curingPours.find((item) => item.id === id);
                if (p) {
                  setMethod(p.curingMethod);
                  if (p.assignedWorkerId) setWorkerId(p.assignedWorkerId);
                  if (p.supervisor) setSupervisor(p.supervisor);
                }
              }}
            >
              {curingPours.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.elementName} ({p.id}) — {p.projectName}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className={labelCls}>Activity Status *</label>
            <select
              className={inputCls}
              value={status}
              onChange={(e) => setStatus(e.target.value)}
            >
              {ACTIVITY_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div>
            <label className={labelCls}>Date *</label>
            <input
              type="date"
              required
              className={inputCls}
              value={date}
              onChange={(e) => setDate(e.target.value)}
            />
          </div>
          <div>
            <label className={labelCls}>Shift *</label>
            <select
              className={inputCls}
              value={shift}
              onChange={(e) => setShift(e.target.value)}
            >
              {CURING_SHIFTS.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className={labelCls}>Time</label>
            <input
              type="time"
              className={inputCls}
              value={time}
              onChange={(e) => setTime(e.target.value)}
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div>
            <label className={labelCls}>Curing Method</label>
            <select
              className={inputCls}
              value={method}
              onChange={(e) => setMethod(e.target.value)}
            >
              {CURING_METHODS.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className={labelCls}>Duration (Hours) *</label>
            <input
              type="number"
              step="0.5"
              min="0.5"
              max="24"
              required
              className={inputCls}
              value={durationHours}
              onChange={(e) => setDurationHours(e.target.value)}
            />
          </div>
          <div>
            <label className={labelCls}>Moisture / Condition Observation</label>
            <select
              className={inputCls}
              value={moistureCondition}
              onChange={(e) => setMoistureCondition(e.target.value)}
            >
              {MOISTURE_CONDITIONS.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label className={labelCls}>Responsible Worker (Workforce Directory)</label>
            <select
              className={inputCls}
              value={workerId}
              onChange={(e) => setWorkerId(e.target.value)}
            >
              <option value="">Select worker...</option>
              {workers.map((w) => {
                const avail = isWorkerUnavailableToday(w, attendanceRecords, date);
                return (
                  <option key={w.id} value={w.id}>
                    {w.fullName} &bull; {w.role} ({avail.unavailable ? avail.reason : w.availabilityStatus})
                  </option>
                );
              })}
            </select>
            {(() => {
              const selW = workers.find((w) => w.id === workerId);
              if (!selW) return null;
              const avail = isWorkerUnavailableToday(selW, attendanceRecords, date);
              if (!avail.unavailable) return null;
              return (
                <p className="mt-1 text-[10.5px] font-semibold text-amber-700">
                  Note: {selW.fullName} is {avail.reason} ({date}).
                </p>
              );
            })()}
          </div>
          <div>
            <label className={labelCls}>Inspecting Supervisor</label>
            <input
              className={inputCls}
              value={supervisor}
              onChange={(e) => setSupervisor(e.target.value)}
            />
          </div>
        </div>

        <div>
          <label className={labelCls}>Site Observation Remarks</label>
          <textarea
            rows={2}
            placeholder="Record water ponding depth, hessian wetness, cracks/plastic shrinkage check..."
            className={inputCls}
            value={remarks}
            onChange={(e) => setRemarks(e.target.value)}
          />
        </div>

        {/* Optional Photo Attachment */}
        <div className="rounded-2xl border border-slate-200/80 bg-slate-50/70 p-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label className="flex items-center gap-1.5 text-xs font-bold text-slate-700">
              <Camera className="h-4 w-4 text-emerald-700" />
              Optional Site Photo Evidence
            </label>
            <input
              type="file"
              accept="image/*"
              onChange={handlePhotoUpload}
              className="text-[11px] font-medium text-slate-600 file:mr-2 file:rounded-lg file:border-0 file:bg-emerald-100 file:px-2.5 file:py-1 file:text-[11px] file:font-bold file:text-emerald-800 hover:file:bg-emerald-200"
            />
          </div>
          {photoDataUrl && (
            <div className="mt-2 flex items-center gap-3">
              <img
                src={photoDataUrl}
                alt={photoName || "Curing inspection"}
                className="h-14 w-20 rounded-xl object-cover ring-1 ring-slate-200"
              />
              <div className="text-[11px] text-slate-600">
                <div className="font-bold">{photoName}</div>
                <button
                  type="button"
                  onClick={() => {
                    setPhotoName("");
                    setPhotoDataUrl("");
                  }}
                  className="text-rose-600 hover:underline"
                >
                  Remove photo
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Optional Material Consumption Integration (explicit confirmation required) */}
        {!editingLog && (
          <div className="rounded-2xl border border-slate-200/80 bg-white p-3">
            <label className="flex cursor-pointer items-center gap-2 text-xs font-bold text-slate-800">
              <input
                type="checkbox"
                checked={consumeMaterial}
                onChange={(e) => {
                  setConsumeMaterial(e.target.checked);
                  setConfirmMaterialDeduction(false);
                }}
                className="h-4 w-4 rounded accent-emerald-700"
              />
              <Package className="h-4 w-4 text-blue-600" />
              Record curing material consumption from Material Management inventory (optional)
            </label>

            {consumeMaterial && (
              <div className="mt-3 flex flex-col gap-2.5 border-t border-slate-100 pt-3">
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className={labelCls}>Inventory Material</label>
                    <select
                      className={inputCls}
                      value={materialId}
                      onChange={(e) => {
                        setMaterialId(e.target.value);
                        setConfirmMaterialDeduction(false);
                      }}
                    >
                      {materials.map((m) => (
                        <option key={m.id} value={m.id}>
                          {m.name} ({m.stock > 0 ? `${m.stock} ${m.unit} available` : "Out of stock"})
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className={labelCls}>
                      Quantity Used ({selectedMaterial?.unit || "Units"})
                    </label>
                    <input
                      type="number"
                      step="0.1"
                      min="0.1"
                      max={selectedMaterial?.stock > 0 ? selectedMaterial.stock : 0}
                      className={inputCls}
                      value={materialQty}
                      onChange={(e) => setMaterialQty(e.target.value)}
                    />
                  </div>
                </div>
                {selectedMaterial && (selectedMaterial.stock <= 0 || Number(materialQty) > selectedMaterial.stock) ? (
                  <div className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-[11px] font-semibold text-rose-700">
                    Insufficient stock: {selectedMaterial.name} has {selectedMaterial.stock}{" "}
                    {selectedMaterial.unit} available.
                  </div>
                ) : (
                  <label className="flex cursor-pointer items-center gap-2 rounded-xl bg-amber-50 px-3 py-2 text-[11.5px] font-bold text-amber-900">
                    <input
                      type="checkbox"
                      checked={confirmMaterialDeduction}
                      onChange={(e) => setConfirmMaterialDeduction(e.target.checked)}
                      className="h-4 w-4 rounded accent-emerald-700"
                    />
                    Confirm stock deduction of {materialQty || 0} {selectedMaterial?.unit || "units"}{" "}
                    of {selectedMaterial?.name || "material"} (Remaining:{" "}
                    {Math.max(
                      0,
                      Number(((selectedMaterial?.stock || 0) - (Number(materialQty) || 0)).toFixed(2))
                    )}{" "}
                    {selectedMaterial?.unit || ""})
                  </label>
                )}
              </div>
            )}
          </div>
        )}

        <div className="mt-1 flex justify-end gap-2 border-t border-slate-100 pt-3">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-50"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-700 px-5 py-2 text-xs font-bold text-white shadow-sm hover:bg-emerald-800"
          >
            <CheckCircle2 className="h-4 w-4" />
            {editingLog ? "Update Log" : "Save Curing Activity"}
          </button>
        </div>
      </form>
    </ModalShell>
  );
}

/* ============================================================================
   6. SITE WEATHER DETAILS & EVAPORATION ADVISORY MODAL
   ============================================================================ */
export function WeatherDetailsModal({ open, onClose }) {
  const {
    selectedProject,
    weather,
    weatherLoading,
    weatherNote,
    weatherError,
    refreshLiveWeather,
  } = useBuildWise();

  const [locationInput, setLocationInput] = useState("");

  useEffect(() => {
    if (open) {
      setLocationInput(
        selectedProject?.location || weather.place || "Indore, Madhya Pradesh, India"
      );
    }
  }, [open, selectedProject?.location, weather.place]);

  if (!open) return null;

  const handleLookup = (e) => {
    e.preventDefault();
    refreshLiveWeather(locationInput, { force: true });
  };

  return (
    <ModalShell
      title="Site Weather & Curing Advisory"
      subtitle="Open-Meteo meteorological telemetry and advisory curing precautions"
      icon={CloudRain}
      iconBg="bg-sky-100 text-sky-700"
      maxWidth="max-w-2xl"
      onClose={onClose}
    >
      <div className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-slate-100 bg-slate-50/80 p-3.5">
          <div className="flex items-center gap-3">
            <WeatherConditionIcon condition={weather.condition} className="h-11 w-11" />
            <div>
              <div className="flex items-center gap-2">
                <span className="font-display text-2xl font-extrabold text-slate-900">
                  {weather.temperature}°C
                </span>
                <span
                  className={`rounded-full px-2.5 py-0.5 text-[10.5px] font-extrabold ${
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
                    ? "SAMPLE / DEMO DATA"
                    : "LIVE OPEN-METEO"}
                </span>
              </div>
              <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-600">
                <MapPin className="h-3.5 w-3.5 text-slate-400" />
                {weather.city}
                {weather.region ? `, ${weather.region}` : ""} &bull; {weather.condition}
              </div>
              {Number.isFinite(weather.latitude) &&
                Number.isFinite(weather.longitude) &&
                !weather.isDemo && (
                  <div className="text-[10.5px] font-medium text-slate-400">
                    Coordinates: {weather.latitude.toFixed(3)}°, {weather.longitude.toFixed(3)}°
                    {weather.fetchedAt
                      ? ` • Updated ${new Date(weather.fetchedAt).toLocaleTimeString([], {
                          hour: "2-digit",
                          minute: "2-digit",
                        })}`
                      : ""}
                  </div>
                )}
            </div>
          </div>

          <div className="flex flex-col gap-1 text-right text-xs">
            <span className="font-semibold text-slate-600">
              Humidity: <strong>{weather.humidity}%</strong>
            </span>
            <span className="font-semibold text-slate-600">
              Wind: <strong>{weather.windSpeed} km/h</strong>
            </span>
            <span className="font-semibold text-slate-600">
              Precip: <strong>{weather.rainForecast}</strong>
            </span>
          </div>
        </div>

        <form onSubmit={handleLookup} className="flex flex-wrap items-center gap-2">
          <input
            type="text"
            placeholder="Enter city / site location (e.g. Indore, Bhopal, Pune)..."
            value={locationInput}
            onChange={(e) => setLocationInput(e.target.value)}
            className="min-w-[200px] flex-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-800 outline-none focus:border-emerald-500"
          />
          <button
            type="submit"
            disabled={weatherLoading}
            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-700 px-4 py-2 text-xs font-bold text-white shadow-xs transition hover:bg-emerald-800 disabled:opacity-60"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${weatherLoading ? "animate-spin" : ""}`} />
            {weatherLoading ? "Refreshing..." : "Refresh Live Weather"}
          </button>
        </form>

        {(weatherError || weatherNote) && (
          <div className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-900">
            {weatherNote || weatherError}
          </div>
        )}

        {/* Short-Term Forecast */}
        <div>
          <h4 className="mb-2 text-xs font-bold tracking-wider text-slate-400 uppercase">
            Short-Term Forecast
          </h4>
          {Array.isArray(weather.forecast) && weather.forecast.length > 0 && !weather.isDemo ? (
            <div className="grid grid-cols-3 gap-2.5">
              {weather.forecast.map((f) => (
                <div
                  key={f.date}
                  className="flex flex-col items-center rounded-2xl border border-slate-100 bg-slate-50/70 p-3 text-center"
                >
                  <div className="text-[11px] font-bold text-slate-500">
                    {formatShortDate(f.date)}
                  </div>
                  <WeatherConditionIcon condition={f.condition} className="my-1.5 h-7 w-7" />
                  <div className="font-display text-sm font-extrabold text-slate-900">
                    {f.avgTemp ?? f.tempMax}°C
                  </div>
                  <div className="text-[10.5px] font-medium text-slate-500">
                    {f.condition}
                    {f.precipitation > 0 ? ` • ${f.precipitation}mm` : ""}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50/60 px-3 py-3 text-xs text-slate-500">
              Live 3-day forecast is unavailable while using sample weather data. Click{" "}
              <strong>Refresh Live Weather</strong> with network access to load live Open-Meteo
              forecast.
            </div>
          )}
        </div>

        {/* Advisory Precautions */}
        <div className="rounded-2xl border border-emerald-200/80 bg-emerald-50/60 p-3.5">
          <div className="mb-1.5 flex items-center gap-1.5 text-xs font-bold text-emerald-900">
            <UserCheck className="h-4 w-4 text-emerald-700" />
            Weather-Related Curing Precautions (Advisory Only)
          </div>
          <ul className="list-disc space-y-1 pl-4 text-xs text-emerald-950">
            {(weather.precautions && weather.precautions.length > 0
              ? weather.precautions
              : [weather.alert]
            ).map((note, idx) => (
              <li key={idx}>{note}</li>
            ))}
          </ul>
          <p className="mt-2 text-[10.5px] font-semibold text-slate-500">
            Note: Automated weather advisories are informational only and do not substitute for
            engineering judgment or approved site specifications. Telemetry attribution:{" "}
            <a
              href="https://open-meteo.com/"
              target="_blank"
              rel="noreferrer"
              className="underline"
            >
              Open-Meteo Weather &amp; Geocoding API
            </a>
            .
          </p>
        </div>

        <div className="flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl bg-slate-800 px-4 py-2 text-xs font-bold text-white hover:bg-slate-900"
          >
            Close
          </button>
        </div>
      </div>
    </ModalShell>
  );
}
