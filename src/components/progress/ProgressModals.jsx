import React, { useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  Calendar,
  Camera,
  CheckCircle2,
  ClipboardPlus,
  Download,
  Edit3,
  FileSpreadsheet,
  Flag,
  GitCompare,
  ListChecks,
  Printer,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import { useBuildWise } from "../../context/BuildWiseContext";
import {
  ACTIVITY_CATEGORIES,
  ACTIVITY_STATUSES,
  MILESTONE_STATUSES,
  buildProgressReportCsv,
  formatDisplayDate,
  validateActivityWeightage,
} from "../../utils/progressHelpers";
import { getLocalDateStr } from "../../utils/workerHelpers";

function ModalShell({ title, subtitle, icon: Icon, iconBg = "bg-emerald-100 text-emerald-800", maxWidth = "max-w-lg", onClose, children }) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
    >
      <div className={`bw-glass-card relative max-h-[92vh] w-full ${maxWidth} overflow-y-auto rounded-[26px] bg-white p-6 shadow-2xl`}>
        <div className="mb-4 flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl ${iconBg}`}>
              <Icon className="h-5 w-5" />
            </span>
            <div>
              <h3 className="font-display text-lg font-bold text-slate-900">{title}</h3>
              {subtitle && <p className="text-xs font-medium text-slate-500">{subtitle}</p>}
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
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
  "mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-800 outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-200";
const labelCls = "block text-xs font-bold text-slate-600";

function readValidatedImageFile(file, onSuccess, onError) {
  if (!file) return;
  if (!file.type.startsWith("image/")) {
    onError("Invalid file type. Please choose a PNG, JPG, JPEG, or WebP image.");
    return;
  }
  if (file.size > 450 * 1024) {
    onError(
      `Image is ${(file.size / 1024).toFixed(0)} KB, which exceeds the 450 KB browser LocalStorage limit. Please select a smaller or compressed photo.`
    );
    return;
  }
  const reader = new FileReader();
  reader.onload = () => {
    onSuccess({ name: file.name, dataUrl: String(reader.result || "") });
  };
  reader.onerror = () => {
    onError("Could not read the selected image file.");
  };
  reader.readAsDataURL(file);
}

/* ============================================================================
   1. ACTIVITY FORM MODAL (ADD / EDIT)
   ============================================================================ */
export function ActivityFormModal({ open, editing, projectId, onClose }) {
  const {
    user,
    projects,
    progressActivities,
    addProgressActivity,
    updateProgressActivity,
  } = useBuildWise();

  const [error, setError] = useState("");
  const [form, setForm] = useState({
    projectId: projectId || projects[0]?.id || "",
    name: "",
    category: "Superstructure",
    weightage: "10",
    completion: "0",
    status: "Pending",
    startDate: getLocalDateStr(),
    deadline: getLocalDateStr(),
    milestoneId: "",
    responsibleEngineer: user.name,
    notes: "",
  });

  useEffect(() => {
    if (!open) return;
    setError("");
    if (editing) {
      setForm({
        projectId: editing.projectId,
        name: editing.name || "",
        category: editing.category || "Superstructure",
        weightage: String(editing.weightage ?? 10),
        completion: String(editing.completion ?? 0),
        status: editing.status || "Pending",
        startDate: editing.startDate || getLocalDateStr(),
        deadline: editing.deadline || getLocalDateStr(),
        milestoneId: editing.milestoneId || "",
        responsibleEngineer: editing.responsibleEngineer || user.name,
        notes: editing.notes || "",
      });
    } else {
      const proj = projects.find((p) => p.id === projectId) || projects[0];
      const existingActs = progressActivities.filter((a) => a.projectId === proj?.id);
      const usedWeight = existingActs.reduce((s, a) => s + (Number(a.weightage) || 0), 0);
      const suggestedWeight = Math.max(5, Math.min(25, Math.round(100 - usedWeight))) || 10;
      setForm({
        projectId: proj?.id || "",
        name: "",
        category: "Superstructure",
        weightage: String(Math.max(1, suggestedWeight)),
        completion: "0",
        status: "Pending",
        startDate: getLocalDateStr(),
        deadline: proj?.expectedCompletion || getLocalDateStr(),
        milestoneId: proj?.milestones?.[0]?.id || "",
        responsibleEngineer: proj?.siteManager || user.name,
        notes: "",
      });
    }
  }, [open, editing, projectId, projects, progressActivities, user.name]);

  if (!open) return null;

  const selectedProj = projects.find((p) => p.id === form.projectId);
  const projActs = progressActivities.filter((a) => a.projectId === form.projectId);
  const weightValidation = validateActivityWeightage(projActs, form.weightage, editing?.id || null);

  const handleSubmit = (e) => {
    e.preventDefault();
    setError("");
    const res = editing
      ? updateProgressActivity(editing.id, {
          ...form,
          weightage: Number(form.weightage),
          completion: Number(form.completion),
        })
      : addProgressActivity({
          ...form,
          weightage: Number(form.weightage),
          completion: Number(form.completion),
        });
    if (!res.ok) {
      setError(res.error);
      return;
    }
    onClose();
  };

  return (
    <ModalShell
      title={editing ? `Edit Activity — ${editing.name}` : "Add Construction Activity"}
      subtitle="Configure activity weightage, schedule dates, and milestone alignment"
      icon={ListChecks}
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
              onChange={(e) => setForm({ ...form, projectId: e.target.value, milestoneId: "" })}
            >
              {projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className={labelCls}>Category</label>
            <select
              className={inputCls}
              value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value })}
            >
              {ACTIVITY_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label className={labelCls}>Activity Name *</label>
          <input
            required
            placeholder="e.g. 3rd Floor Slab Casting"
            className={inputCls}
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
          />
        </div>

        <div className="grid grid-cols-3 gap-2.5">
          <div>
            <label className={labelCls}>Weightage (%) *</label>
            <input
              type="number"
              min="1"
              max="100"
              step="0.5"
              required
              className={inputCls}
              value={form.weightage}
              onChange={(e) => setForm({ ...form, weightage: e.target.value })}
            />
          </div>
          <div>
            <label className={labelCls}>Completion (%)</label>
            <input
              type="number"
              min="0"
              max="100"
              required
              className={inputCls}
              value={form.completion}
              onChange={(e) => {
                const val = e.target.value;
                const num = Number(val);
                let nextStatus = form.status;
                if (num >= 100) nextStatus = "Completed";
                else if (num > 0 && form.status === "Pending") nextStatus = "In Progress";
                setForm({ ...form, completion: val, status: nextStatus });
              }}
            />
          </div>
          <div>
            <label className={labelCls}>Status</label>
            <select
              className={inputCls}
              value={form.status}
              onChange={(e) => setForm({ ...form, status: e.target.value })}
            >
              {ACTIVITY_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div
          className={`rounded-xl px-3 py-1.5 text-[11px] font-semibold ${
            weightValidation.ok
              ? "bg-emerald-50 text-emerald-800"
              : "bg-rose-50 text-rose-700"
          }`}
        >
          {weightValidation.ok
            ? `Project total weightage with this activity: ${weightValidation.totalWeight}% (${weightValidation.remainingWeight}% unallocated)`
            : weightValidation.error}
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className={labelCls}>Start Date *</label>
            <input
              type="date"
              required
              className={inputCls}
              value={form.startDate}
              onChange={(e) => setForm({ ...form, startDate: e.target.value })}
            />
          </div>
          <div>
            <label className={labelCls}>Deadline *</label>
            <input
              type="date"
              required
              className={inputCls}
              value={form.deadline}
              onChange={(e) => setForm({ ...form, deadline: e.target.value })}
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className={labelCls}>Linked Milestone</label>
            <select
              className={inputCls}
              value={form.milestoneId}
              onChange={(e) => setForm({ ...form, milestoneId: e.target.value })}
            >
              <option value="">None</option>
              {(selectedProj?.milestones || []).map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name} ({m.progress}%)
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className={labelCls}>Responsible Engineer</label>
            <input
              className={inputCls}
              value={form.responsibleEngineer}
              onChange={(e) => setForm({ ...form, responsibleEngineer: e.target.value })}
            />
          </div>
        </div>

        <div>
          <label className={labelCls}>Scope / Notes</label>
          <textarea
            rows={2}
            className={inputCls}
            value={form.notes}
            onChange={(e) => setForm({ ...form, notes: e.target.value })}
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
            className="rounded-xl bg-emerald-700 px-5 py-2 text-xs font-bold text-white shadow-sm hover:bg-emerald-800"
          >
            {editing ? "Save Changes" : "Add Activity"}
          </button>
        </div>
      </form>
    </ModalShell>
  );
}

/* ============================================================================
   2. ACTIVITY DETAIL MODAL
   ============================================================================ */
export function ActivityDetailModal({ activity, entries = [], onEdit, onLogDaily, onClose }) {
  if (!activity) return null;
  const actEntries = entries.filter((e) => e.activityId === activity.id);

  return (
    <ModalShell
      title={activity.name}
      subtitle={`${activity.category} • Engineer: ${activity.responsibleEngineer}`}
      icon={ListChecks}
      onClose={onClose}
    >
      <div className="flex flex-col gap-3">
        <div className="grid grid-cols-3 gap-2.5 text-center">
          <div className="rounded-2xl bg-emerald-50 p-3">
            <div className="font-display text-xl font-extrabold text-emerald-800">
              {activity.completion}%
            </div>
            <div className="text-[11px] font-bold text-slate-500">Completion</div>
          </div>
          <div className="rounded-2xl bg-slate-100 p-3">
            <div className="font-display text-xl font-extrabold text-slate-800">
              {activity.weightage}%
            </div>
            <div className="text-[11px] font-bold text-slate-500">Weightage</div>
          </div>
          <div className="rounded-2xl bg-sky-50 p-3">
            <div className="font-display text-sm font-extrabold text-sky-900">
              {activity.status}
            </div>
            <div className="mt-0.5 text-[11px] font-bold text-slate-500">Status</div>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-100 bg-slate-50/80 p-3 text-xs">
          <div className="flex justify-between py-1">
            <span className="font-semibold text-slate-500">Start Date</span>
            <span className="font-bold text-slate-800">{formatDisplayDate(activity.startDate)}</span>
          </div>
          <div className="flex justify-between py-1">
            <span className="font-semibold text-slate-500">Deadline</span>
            <span className="font-bold text-slate-800">{formatDisplayDate(activity.deadline)}</span>
          </div>
          {activity.actualCompletionDate && (
            <div className="flex justify-between py-1">
              <span className="font-semibold text-slate-500">Actual Completion</span>
              <span className="font-bold text-emerald-700">
                {formatDisplayDate(activity.actualCompletionDate)}
              </span>
            </div>
          )}
          {activity.notes && (
            <div className="mt-2 border-t border-slate-200/70 pt-2 text-[11.5px] text-slate-600">
              {activity.notes}
            </div>
          )}
        </div>

        <div>
          <h4 className="mb-2 text-xs font-bold tracking-wider text-slate-400 uppercase">
            Daily Progress Logs ({actEntries.length})
          </h4>
          {actEntries.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-200 p-3 text-center text-xs text-slate-500">
              No daily progress entries recorded for this activity yet.
            </div>
          ) : (
            <div className="flex max-h-44 flex-col gap-2 overflow-y-auto">
              {actEntries.map((ent) => (
                <div key={ent.id} className="rounded-xl border border-slate-100 bg-white p-2.5 text-xs">
                  <div className="flex items-center justify-between font-bold text-slate-800">
                    <span>{ent.workCompletedToday}</span>
                    <span className="text-emerald-700">{ent.completion}%</span>
                  </div>
                  <div className="mt-0.5 text-[11px] text-slate-500">
                    {formatDisplayDate(ent.date)} &bull; {ent.responsibleEngineer}
                    {ent.quantityCompleted > 0 && ` • ${ent.quantityCompleted} ${ent.unit}`}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="mt-2 flex flex-wrap justify-end gap-2 border-t border-slate-100 pt-3">
          <button
            type="button"
            onClick={() => {
              onClose();
              onEdit(activity);
            }}
            className="inline-flex items-center gap-1 rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
          >
            <Edit3 className="h-3.5 w-3.5" />
            Edit Activity
          </button>
          <button
            type="button"
            onClick={() => {
              onClose();
              onLogDaily(activity);
            }}
            className="inline-flex items-center gap-1 rounded-xl bg-emerald-700 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-800"
          >
            <ClipboardPlus className="h-3.5 w-3.5" />
            Log Daily Entry
          </button>
        </div>
      </div>
    </ModalShell>
  );
}

/* ============================================================================
   3. MILESTONE FORM MODAL & ALL MILESTONES MODAL
   ============================================================================ */
export function MilestoneFormModal({ open, editing, projectId, onClose }) {
  const { addProjectMilestone, updateProjectMilestone } = useBuildWise();
  const [error, setError] = useState("");
  const [form, setForm] = useState({
    name: "",
    progress: "0",
    status: "Pending",
    expectedDate: getLocalDateStr(),
    actualCompletionDate: "",
  });

  useEffect(() => {
    if (!open) return;
    setError("");
    if (editing) {
      setForm({
        name: editing.name || "",
        progress: String(editing.progress ?? 0),
        status: editing.status || "Pending",
        expectedDate: editing.expectedDate || getLocalDateStr(),
        actualCompletionDate: editing.actualCompletionDate || "",
      });
    } else {
      setForm({
        name: "",
        progress: "0",
        status: "Pending",
        expectedDate: getLocalDateStr(),
        actualCompletionDate: "",
      });
    }
  }, [open, editing]);

  if (!open) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    setError("");
    const res = editing
      ? updateProjectMilestone(projectId, editing.id, {
          ...form,
          progress: Number(form.progress),
        })
      : addProjectMilestone(projectId, {
          ...form,
          progress: Number(form.progress),
        });
    if (!res.ok) return setError(res.error);
    onClose();
  };

  return (
    <ModalShell
      title={editing ? `Edit Milestone — ${editing.name}` : "Add Project Milestone"}
      subtitle="Update structural stage progress, target date, and completion status"
      icon={Flag}
      onClose={onClose}
    >
      {error && (
        <div className="mb-3 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700">
          {error}
        </div>
      )}
      <form onSubmit={handleSubmit} className="flex flex-col gap-3">
        <div>
          <label className={labelCls}>Milestone Name *</label>
          <input
            required
            placeholder="e.g. Slab Casting"
            className={inputCls}
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
          />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className={labelCls}>Completion (%)</label>
            <input
              type="number"
              min="0"
              max="100"
              required
              className={inputCls}
              value={form.progress}
              onChange={(e) => {
                const val = e.target.value;
                const num = Number(val);
                setForm({
                  ...form,
                  progress: val,
                  status: num >= 100 ? "Completed" : num > 0 && form.status === "Pending" ? "In Progress" : form.status,
                });
              }}
            />
          </div>
          <div>
            <label className={labelCls}>Status</label>
            <select
              className={inputCls}
              value={form.status}
              onChange={(e) => setForm({ ...form, status: e.target.value })}
            >
              {MILESTONE_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className={labelCls}>Expected Date *</label>
            <input
              type="date"
              required
              className={inputCls}
              value={form.expectedDate}
              onChange={(e) => setForm({ ...form, expectedDate: e.target.value })}
            />
          </div>
          <div>
            <label className={labelCls}>Actual Completion Date</label>
            <input
              type="date"
              className={inputCls}
              value={form.actualCompletionDate}
              onChange={(e) => setForm({ ...form, actualCompletionDate: e.target.value })}
            />
          </div>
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
            className="rounded-xl bg-emerald-700 px-5 py-2 text-xs font-bold text-white hover:bg-emerald-800"
          >
            {editing ? "Save Milestone" : "Add Milestone"}
          </button>
        </div>
      </form>
    </ModalShell>
  );
}

export function AllMilestonesModal({ open, project, milestones = [], onAdd, onEdit, onDelete, onClose }) {
  if (!open) return null;
  return (
    <ModalShell
      title={`All Milestones — ${project?.name || ""}`}
      subtitle="Manage structural milestones and completion dates"
      icon={Flag}
      maxWidth="max-w-2xl"
      onClose={onClose}
    >
      <div className="mb-3 flex justify-end">
        <button
          type="button"
          onClick={() => {
            onClose();
            onAdd();
          }}
          className="inline-flex items-center gap-1 rounded-xl bg-emerald-700 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-emerald-800"
        >
          + Add Milestone
        </button>
      </div>
      <div className="flex flex-col gap-2.5">
        {milestones.map((ms) => (
          <div
            key={ms.id}
            className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-slate-100 bg-slate-50/80 p-3"
          >
            <div>
              <div className="text-sm font-bold text-slate-900">
                {ms.name} <span className="text-emerald-700">({ms.progress}%)</span>
              </div>
              <div className="text-xs text-slate-500">
                Expected: {formatDisplayDate(ms.expectedDate)}
                {ms.actualCompletionDate &&
                  ` • Completed: ${formatDisplayDate(ms.actualCompletionDate)}`}
              </div>
            </div>
            <div className="flex items-center gap-2">
              <span className="rounded-lg bg-white px-2.5 py-1 text-xs font-bold text-slate-700 shadow-2xs">
                {ms.status}
              </span>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onEdit(ms);
                }}
                className="rounded-lg p-1.5 text-slate-500 hover:bg-white hover:text-emerald-700"
                title="Edit milestone"
              >
                <Edit3 className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onDelete(ms);
                }}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-white hover:text-rose-600"
                title="Delete milestone"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </ModalShell>
  );
}

/* ============================================================================
   4. DAILY PROGRESS ENTRY MODAL
   ============================================================================ */
export function DailyProgressEntryModal({ open, initialActivity, projectId, onClose }) {
  const {
    user,
    projects,
    progressActivities,
    recordDailyProgressEntry,
  } = useBuildWise();

  const [error, setError] = useState("");
  const [form, setForm] = useState({
    projectId: projectId || projects[0]?.id || "",
    activityId: "",
    date: getLocalDateStr(),
    workCompletedToday: "",
    completion: "0",
    quantityCompleted: "",
    unit: "m²",
    remarks: "",
    responsibleEngineer: user.name,
    photoName: "",
    photoDataUrl: "",
  });

  useEffect(() => {
    if (!open) return;
    setError("");
    const pid = initialActivity?.projectId || projectId || projects[0]?.id || "";
    const projActs = progressActivities.filter((a) => a.projectId === pid);
    const targetAct =
      initialActivity ||
      projActs.find((a) => a.status !== "Completed") ||
      projActs[0];

    setForm({
      projectId: pid,
      activityId: targetAct?.id || "",
      date: getLocalDateStr(),
      workCompletedToday: "",
      completion: String(targetAct?.completion ?? 0),
      quantityCompleted: "",
      unit: "m²",
      remarks: "",
      responsibleEngineer: targetAct?.responsibleEngineer || user.name,
      photoName: "",
      photoDataUrl: "",
    });
  }, [open, initialActivity, projectId, projects, progressActivities, user.name]);

  if (!open) return null;

  const projActs = progressActivities.filter((a) => a.projectId === form.projectId);

  const handlePhoto = (e) => {
    const file = e.target.files?.[0];
    setError("");
    readValidatedImageFile(
      file,
      ({ name, dataUrl }) => setForm((prev) => ({ ...prev, photoName: name, photoDataUrl: dataUrl })),
      (msg) => setError(msg)
    );
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    setError("");
    const res = recordDailyProgressEntry(form);
    if (!res.ok) return setError(res.error);
    onClose();
  };

  return (
    <ModalShell
      title="Update Progress (Daily Entry)"
      subtitle="Log today's site work, updated completion %, quantities, and optional photo evidence"
      icon={ClipboardPlus}
      onClose={onClose}
    >
      {error && (
        <div className="mb-3 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700">
          {error}
        </div>
      )}

      {projActs.length === 0 ? (
        <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-xs font-semibold text-amber-900">
          This project has no activities yet. Add an activity first before recording a daily progress entry.
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="flex flex-col gap-3">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className={labelCls}>Project *</label>
              <select
                className={inputCls}
                value={form.projectId}
                onChange={(e) => {
                  const nextPid = e.target.value;
                  const nextActs = progressActivities.filter((a) => a.projectId === nextPid);
                  const first = nextActs.find((a) => a.status !== "Completed") || nextActs[0];
                  setForm({
                    ...form,
                    projectId: nextPid,
                    activityId: first?.id || "",
                    completion: String(first?.completion ?? 0),
                  });
                }}
              >
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className={labelCls}>Activity *</label>
              <select
                className={inputCls}
                value={form.activityId}
                onChange={(e) => {
                  const act = projActs.find((a) => a.id === e.target.value);
                  setForm({
                    ...form,
                    activityId: e.target.value,
                    completion: String(act?.completion ?? 0),
                    responsibleEngineer: act?.responsibleEngineer || form.responsibleEngineer,
                  });
                }}
              >
                {projActs.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.name} ({a.completion}% • {a.weightage}% wt)
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={labelCls}>Entry Date *</label>
              <input
                type="date"
                required
                className={inputCls}
                value={form.date}
                onChange={(e) => setForm({ ...form, date: e.target.value })}
              />
            </div>
            <div>
              <label className={labelCls}>New Completion (%) *</label>
              <input
                type="number"
                min="0"
                max="100"
                required
                className={inputCls}
                value={form.completion}
                onChange={(e) => setForm({ ...form, completion: e.target.value })}
              />
            </div>
          </div>

          <div>
            <label className={labelCls}>Work Completed Today *</label>
            <input
              required
              placeholder="e.g. Poured East Wing podium slab concrete bays A1-C4"
              className={inputCls}
              value={form.workCompletedToday}
              onChange={(e) => setForm({ ...form, workCompletedToday: e.target.value })}
            />
          </div>

          <div className="grid grid-cols-3 gap-2.5">
            <div className="col-span-2">
              <label className={labelCls}>Quantity Completed (Optional)</label>
              <input
                type="number"
                min="0"
                step="0.1"
                placeholder="e.g. 92"
                className={inputCls}
                value={form.quantityCompleted}
                onChange={(e) => setForm({ ...form, quantityCompleted: e.target.value })}
              />
            </div>
            <div>
              <label className={labelCls}>Unit</label>
              <select
                className={inputCls}
                value={form.unit}
                onChange={(e) => setForm({ ...form, unit: e.target.value })}
              >
                <option value="m²">m²</option>
                <option value="Cum">Cum</option>
                <option value="Rmt">Rmt</option>
                <option value="Nos">Nos</option>
                <option value="MT">MT</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className={labelCls}>Responsible Engineer *</label>
              <input
                required
                className={inputCls}
                value={form.responsibleEngineer}
                onChange={(e) => setForm({ ...form, responsibleEngineer: e.target.value })}
              />
            </div>
            <div>
              <label className={labelCls}>Progress Photo (Optional, &le;450 KB)</label>
              <input
                type="file"
                accept="image/*"
                onChange={handlePhoto}
                className="mt-1 block w-full text-xs text-slate-600 file:mr-2 file:rounded-lg file:border-0 file:bg-emerald-50 file:px-3 file:py-1.5 file:text-xs file:font-bold file:text-emerald-800 hover:file:bg-emerald-100"
              />
              {form.photoName && (
                <div className="mt-1 text-[10.5px] font-semibold text-emerald-700">
                  Attached: {form.photoName}
                </div>
              )}
            </div>
          </div>

          <div>
            <label className={labelCls}>Remarks</label>
            <textarea
              rows={2}
              placeholder="Weather notes, QA observations, or blockers..."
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
              className="rounded-xl bg-emerald-700 px-5 py-2 text-xs font-bold text-white shadow-sm hover:bg-emerald-800"
            >
              Save Daily Entry
            </button>
          </div>
        </form>
      )}
    </ModalShell>
  );
}

/* ============================================================================
   5. PHOTO UPLOAD & GALLERY / COMPARE MODALS
   ============================================================================ */
export function PhotoUploadModal({ open, projectId, activities = [], onClose }) {
  const { user, projects, addProgressPhoto } = useBuildWise();
  const [error, setError] = useState("");
  const [form, setForm] = useState({
    projectId: projectId || projects[0]?.id || "",
    activityId: "",
    uploadDate: getLocalDateStr(),
    caption: "",
    fileName: "",
    dataUrl: "",
  });

  useEffect(() => {
    if (!open) return;
    setError("");
    setForm({
      projectId: projectId || projects[0]?.id || "",
      activityId: activities[0]?.id || "",
      uploadDate: getLocalDateStr(),
      caption: "",
      fileName: "",
      dataUrl: "",
    });
  }, [open, projectId, projects, activities]);

  if (!open) return null;

  const handleFile = (e) => {
    const file = e.target.files?.[0];
    setError("");
    readValidatedImageFile(
      file,
      ({ name, dataUrl }) => setForm((prev) => ({ ...prev, fileName: name, dataUrl })),
      (msg) => setError(msg)
    );
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    setError("");
    const res = addProgressPhoto({
      ...form,
      uploadedBy: user.name,
    });
    if (!res.ok) return setError(res.error);
    onClose();
  };

  return (
    <ModalShell
      title="Upload Site Progress Photo"
      subtitle="Attach dated photographic evidence (PNG/JPG/WebP, max 450 KB for browser storage)"
      icon={Camera}
      onClose={onClose}
    >
      {error && (
        <div className="mb-3 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700">
          {error}
        </div>
      )}
      <form onSubmit={handleSubmit} className="flex flex-col gap-3">
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className={labelCls}>Project</label>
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
            <label className={labelCls}>Activity Association</label>
            <select
              className={inputCls}
              value={form.activityId}
              onChange={(e) => setForm({ ...form, activityId: e.target.value })}
            >
              <option value="">General Site</option>
              {activities.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.name}
                </option>
              ))}
            </select>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className={labelCls}>Photo Date *</label>
            <input
              type="date"
              required
              className={inputCls}
              value={form.uploadDate}
              onChange={(e) => setForm({ ...form, uploadDate: e.target.value })}
            />
          </div>
          <div>
            <label className={labelCls}>Caption *</label>
            <input
              required
              placeholder="e.g. Slab rebar inspection"
              className={inputCls}
              value={form.caption}
              onChange={(e) => setForm({ ...form, caption: e.target.value })}
            />
          </div>
        </div>
        <div>
          <label className={labelCls}>Select Image File *</label>
          <input
            type="file"
            accept="image/*"
            onChange={handleFile}
            className="mt-1 block w-full text-xs text-slate-600 file:mr-2 file:rounded-lg file:border-0 file:bg-emerald-50 file:px-3 file:py-1.5 file:text-xs file:font-bold file:text-emerald-800 hover:file:bg-emerald-100"
          />
          {form.dataUrl && (
            <img
              src={form.dataUrl}
              alt="Preview"
              className="mt-2 h-36 w-full rounded-xl object-cover ring-1 ring-slate-200"
            />
          )}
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
            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-700 px-5 py-2 text-xs font-bold text-white hover:bg-emerald-800"
          >
            <Upload className="h-3.5 w-3.5" />
            Save Photo
          </button>
        </div>
      </form>
    </ModalShell>
  );
}

export function PhotoGalleryCompareModal({
  open,
  initialMode = "gallery",
  photos = [],
  onOpenUpload,
  onDeletePhoto,
  onClose,
}) {
  const [mode, setMode] = useState(initialMode);
  const [leftId, setLeftId] = useState("");
  const [rightId, setRightId] = useState("");

  useEffect(() => {
    if (!open) return;
    setMode(initialMode);
    if (photos.length >= 2) {
      setLeftId(photos[photos.length - 1].id);
      setRightId(photos[0].id);
    } else if (photos.length === 1) {
      setLeftId(photos[0].id);
      setRightId(photos[0].id);
    }
  }, [open, initialMode, photos]);

  if (!open) return null;

  const leftPhoto = photos.find((p) => p.id === leftId) || photos[0];
  const rightPhoto = photos.find((p) => p.id === rightId) || photos[1] || photos[0];

  return (
    <ModalShell
      title="Site Progress Photos & Date Comparison"
      subtitle="Inspect chronological photographic evidence or compare progress across dates"
      icon={mode === "compare" ? GitCompare : Camera}
      maxWidth="max-w-3xl"
      onClose={onClose}
    >
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div className="flex rounded-xl border border-slate-200 bg-slate-50 p-0.5 text-xs font-bold">
          <button
            type="button"
            onClick={() => setMode("gallery")}
            className={`rounded-lg px-3 py-1.5 ${
              mode === "gallery" ? "bg-emerald-700 text-white" : "text-slate-600"
            }`}
          >
            Gallery ({photos.length})
          </button>
          <button
            type="button"
            onClick={() => setMode("compare")}
            disabled={photos.length < 2}
            className={`rounded-lg px-3 py-1.5 disabled:opacity-40 ${
              mode === "compare" ? "bg-emerald-700 text-white" : "text-slate-600"
            }`}
          >
            Compare Dates
          </button>
        </div>

        <button
          type="button"
          onClick={() => {
            onClose();
            onOpenUpload();
          }}
          className="inline-flex items-center gap-1 rounded-xl bg-emerald-700 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-800"
        >
          <Upload className="h-3.5 w-3.5" />
          Upload Photo
        </button>
      </div>

      {photos.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-200 p-8 text-center text-xs font-semibold text-slate-500">
          No photos uploaded for this project yet.
        </div>
      ) : mode === "compare" && photos.length >= 2 ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {[
            { label: "Baseline / Earlier Date", id: leftId, setId: setLeftId, photo: leftPhoto },
            { label: "Later / Current Date", id: rightId, setId: setRightId, photo: rightPhoto },
          ].map((slot) => (
            <div key={slot.label} className="rounded-2xl border border-slate-200 bg-slate-50 p-3">
              <label className="block text-[11px] font-bold text-slate-500">{slot.label}</label>
              <select
                className={inputCls}
                value={slot.id}
                onChange={(e) => slot.setId(e.target.value)}
              >
                {photos.map((p) => (
                  <option key={p.id} value={p.id}>
                    {formatDisplayDate(p.uploadDate)} — {p.activityName} ({p.caption})
                  </option>
                ))}
              </select>
              {slot.photo && (
                <div className="mt-2.5 overflow-hidden rounded-xl border border-slate-200 bg-white">
                  <img
                    src={slot.photo.dataUrl}
                    alt={slot.photo.caption}
                    className="h-52 w-full object-cover"
                  />
                  <div className="p-2.5 text-xs">
                    <div className="font-bold text-slate-900">{slot.photo.caption}</div>
                    <div className="text-[11px] text-slate-500">
                      {formatDisplayDate(slot.photo.uploadDate)} &bull; {slot.photo.activityName}
                    </div>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 md:grid-cols-3">
          {photos.map((ph) => (
            <div key={ph.id} className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
              <img src={ph.dataUrl} alt={ph.caption} className="h-36 w-full object-cover" />
              <div className="p-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700">
                    <Calendar className="h-3 w-3" />
                    {formatDisplayDate(ph.uploadDate)}
                  </span>
                  <button
                    type="button"
                    onClick={() => onDeletePhoto(ph)}
                    className="rounded-lg p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                    title="Delete photo"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
                <div className="mt-1 truncate text-xs font-bold text-slate-900">{ph.caption}</div>
                <div className="truncate text-[10.5px] text-slate-500">
                  {ph.activityName} &bull; {ph.uploadedBy}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </ModalShell>
  );
}

/* ============================================================================
   6. DELAY DETAILS MODAL
   ============================================================================ */
export function DelayDetailsModal({ open, delays, onEditActivity, onClose }) {
  if (!open) return null;
  const { delayedActivities, overdueMilestones, flaggedDelayedMilestones, overdueWorkTasks } = delays;

  return (
    <ModalShell
      title="Delay & Overdue Breakdown"
      subtitle="Accurate overdue calculation based on past-due deadlines and incomplete status"
      icon={AlertTriangle}
      iconBg="bg-rose-100 text-rose-700"
      maxWidth="max-w-2xl"
      onClose={onClose}
    >
      <div className="flex flex-col gap-4">
        <div>
          <h4 className="mb-2 text-xs font-bold tracking-wider text-slate-400 uppercase">
            Overdue Activities ({delayedActivities.length})
          </h4>
          {delayedActivities.length === 0 ? (
            <div className="rounded-xl bg-emerald-50 p-3 text-xs font-semibold text-emerald-800">
              No overdue construction activities for this project.
            </div>
          ) : (
            <div className="flex flex-col gap-2">
              {delayedActivities.map((a) => (
                <div
                  key={a.id}
                  className="flex items-center justify-between rounded-xl border border-rose-200 bg-rose-50/70 p-3 text-xs"
                >
                  <div>
                    <div className="font-bold text-slate-900">{a.name}</div>
                    <div className="text-[11px] text-slate-600">
                      Deadline: {formatDisplayDate(a.deadline)} &bull; {a.completion}% complete &bull;{" "}
                      {a.responsible}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="rounded-lg bg-rose-600 px-2.5 py-1 text-[11px] font-bold text-white">
                      {a.overdueDays}d overdue
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onEditActivity(a.id);
                      }}
                      className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-bold text-slate-700 hover:bg-slate-50"
                    >
                      Update
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {(overdueMilestones.length > 0 || flaggedDelayedMilestones.length > 0) && (
          <div>
            <h4 className="mb-2 text-xs font-bold tracking-wider text-slate-400 uppercase">
              Delayed / Overdue Milestones
            </h4>
            <div className="flex flex-col gap-2">
              {[...overdueMilestones, ...flaggedDelayedMilestones].map((m) => (
                <div
                  key={m.id}
                  className="flex items-center justify-between rounded-xl border border-amber-200 bg-amber-50/70 p-3 text-xs"
                >
                  <div>
                    <div className="font-bold text-slate-900">{m.name}</div>
                    <div className="text-[11px] text-slate-600">
                      Expected: {formatDisplayDate(m.expectedDate)} &bull; {m.progress}% complete
                    </div>
                  </div>
                  <span className="rounded-lg bg-amber-100 px-2.5 py-1 text-[11px] font-bold text-amber-900">
                    {m.overdueDays > 0 ? `${m.overdueDays}d overdue` : "Flagged Delayed"}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {overdueWorkTasks.length > 0 && (
          <div>
            <h4 className="mb-2 text-xs font-bold tracking-wider text-slate-400 uppercase">
              Overdue Crew Work Allocations ({overdueWorkTasks.length})
            </h4>
            <div className="flex flex-col gap-2">
              {overdueWorkTasks.map((t) => (
                <div
                  key={t.id}
                  className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 p-2.5 text-xs"
                >
                  <span className="font-bold text-slate-800">{t.name}</span>
                  <span className="font-bold text-rose-600">{t.overdueDays}d overdue</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </ModalShell>
  );
}

/* ============================================================================
   7. REPORT PREVIEW & EXPORT MODAL (PDF PRINT / CSV EXCEL)
   ============================================================================ */
export function ProgressReportModal({
  open,
  project,
  weighted,
  duration,
  estimate,
  budgetVsWork,
  delays,
  activities = [],
  milestones = [],
  onExportSuccess,
  onClose,
}) {
  if (!open || !project) return null;

  const handleCsvDownload = () => {
    const csv = buildProgressReportCsv({
      project,
      weighted,
      duration,
      estimate,
      budgetVsWork,
      delays,
      activities,
      milestones,
    });
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `buildwise-progress-${project.id}-${getLocalDateStr()}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    onExportSuccess?.("Excel-compatible CSV Progress Report downloaded.");
  };

  const handlePrintPdf = () => {
    onClose();
    setTimeout(() => {
      window.print();
    }, 150);
  };

  return (
    <ModalShell
      title={`Progress Report — ${project.name}`}
      subtitle="Includes Project Summary, Activities, Milestones, Budget vs Work, and Delay Analysis"
      icon={FileSpreadsheet}
      maxWidth="max-w-2xl"
      onClose={onClose}
    >
      <div className="flex flex-col gap-4">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-2xl bg-emerald-50 p-3">
            <div className="text-[11px] font-bold text-slate-500">Overall Progress</div>
            <div className="font-display text-xl font-extrabold text-emerald-800">
              {weighted.progress}%
            </div>
          </div>
          <div className="rounded-2xl bg-sky-50 p-3">
            <div className="text-[11px] font-bold text-slate-500">Planned</div>
            <div className="font-display text-xl font-extrabold text-sky-900">
              {project.plannedProgress}%
            </div>
          </div>
          <div className="rounded-2xl bg-amber-50 p-3">
            <div className="text-[11px] font-bold text-slate-500">Budget Used</div>
            <div className="font-display text-xl font-extrabold text-amber-900">
              {budgetVsWork.budgetUtilizationPct}%
            </div>
          </div>
          <div className="rounded-2xl bg-rose-50 p-3">
            <div className="text-[11px] font-bold text-slate-500">Overdue Tasks</div>
            <div className="font-display text-xl font-extrabold text-rose-700">
              {delays.delayedTaskCount}
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-slate-50 p-3.5 text-xs">
          <div className="font-bold text-slate-800">Report Summary Preview</div>
          <ul className="mt-1.5 list-disc space-y-1 pl-4 text-slate-600">
            <li>
              Calculation Method: <strong>{weighted.method}</strong> ({activities.length} activities)
            </li>
            <li>
              Duration: Started {formatDisplayDate(duration.startDate)} &bull; Target{" "}
              {formatDisplayDate(duration.endDate)} &bull; Est. {formatDisplayDate(estimate.estimatedDate)}
            </li>
            <li>
              Milestones: {milestones.filter((m) => m.status === "Completed").length} of{" "}
              {milestones.length} completed
            </li>
            <li>
              Budget vs Work: {budgetVsWork.status} (₹{budgetVsWork.utilizedCr} Cr / ₹
              {budgetVsWork.allocatedCr} Cr)
            </li>
          </ul>
        </div>

        <div className="flex flex-wrap justify-end gap-2.5 border-t border-slate-100 pt-3">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-50"
          >
            Close
          </button>
          <button
            type="button"
            onClick={handlePrintPdf}
            className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-700 bg-white px-4 py-2 text-xs font-bold text-emerald-800 hover:bg-emerald-50"
          >
            <Printer className="h-4 w-4" />
            Print / Save as PDF
          </button>
          <button
            type="button"
            onClick={handleCsvDownload}
            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-700 px-4 py-2 text-xs font-bold text-white shadow-sm hover:bg-emerald-800"
          >
            <Download className="h-4 w-4" />
            Export Excel CSV
          </button>
        </div>
      </div>
    </ModalShell>
  );
}

/* ============================================================================
   8. CONFIRM DELETE MODAL
   ============================================================================ */
export function ConfirmDeleteModal({ open, title, description, onConfirm, onClose }) {
  if (!open) return null;
  return (
    <ModalShell
      title={title || "Confirm Deletion"}
      subtitle="This action cannot be undone"
      icon={Trash2}
      iconBg="bg-rose-100 text-rose-700"
      maxWidth="max-w-md"
      onClose={onClose}
    >
      <p className="text-xs leading-relaxed font-medium text-slate-600">{description}</p>
      <div className="mt-5 flex justify-end gap-2">
        <button
          type="button"
          onClick={onClose}
          className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-50"
        >
          Cancel
        </button>
        <button
          type="button"
          onClick={() => {
            onConfirm();
            onClose();
          }}
          className="rounded-xl bg-rose-600 px-4 py-2 text-xs font-bold text-white hover:bg-rose-700"
        >
          Confirm Delete
        </button>
      </div>
    </ModalShell>
  );
}
