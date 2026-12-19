import React, { useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  Briefcase,
  Calendar,
  CheckCircle2,
  ClipboardList,
  Edit3,
  Mail,
  MapPin,
  Phone,
  ShieldAlert,
  Trash2,
  Truck,
  UserCheck,
  UserPlus,
  Users,
  Wrench,
  X,
} from "lucide-react";
import { useBuildWise } from "../../context/BuildWiseContext";
import {
  ATTENDANCE_STATUSES,
  EMPLOYMENT_TYPES,
  MACHINERY_CATEGORIES,
  MACHINERY_STATUSES,
  SKILL_CATEGORIES,
  TASK_PRIORITIES,
  TASK_STATUSES,
  WORKER_AVAILABILITY_STATUSES,
  WORKER_ROLES,
  getLocalDateStr,
  getMaintenanceUrgency,
  getWorkerTodayAttendance,
} from "../../utils/workerHelpers";
import { MachineryIllustration, WorkerAvatar } from "./WorkerArtwork";

function ModalFrame({ title, subtitle, icon: Icon, iconBg, onClose, maxWidth = "max-w-lg", children }) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
    >
      <div
        className={`bw-glass-card relative max-h-[92vh] w-full ${maxWidth} overflow-y-auto rounded-[26px] bg-white p-6 shadow-2xl`}
      >
        <div className="mb-4 flex items-start justify-between gap-3 border-b border-slate-100 pb-3.5">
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

const inputClass =
  "mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-800 outline-none focus:border-violet-500 focus:ring-2 focus:ring-violet-200";
const labelClass = "block text-xs font-bold text-slate-600";

/* ============================================================================
   1. ADD / EDIT WORKER MODAL
   ============================================================================ */
export function WorkerFormModal({ open, editing, defaultProjectId, onClose }) {
  const { projects, selectedProjectId, workers, addWorker, updateWorker } = useBuildWise();
  const [error, setError] = useState("");
  const [form, setForm] = useState({
    fullName: "",
    mobile: "",
    email: "",
    role: "Mason",
    skillCategory: "Skilled",
    employmentType: "Full-Time",
    projectId: defaultProjectId || selectedProjectId,
    joiningDate: getLocalDateStr(),
    dailyWage: "850",
    availabilityStatus: "Available",
    emergencyContact: "",
    address: "",
    photoUrl: "",
  });

  useEffect(() => {
    if (!open) return;
    setError("");
    if (editing) {
      setForm({
        fullName: editing.fullName || "",
        mobile: editing.mobile || "",
        email: editing.email || "",
        role: editing.role || "Mason",
        skillCategory: editing.skillCategory || "Skilled",
        employmentType: editing.employmentType || "Full-Time",
        projectId: editing.projectId || selectedProjectId,
        joiningDate: editing.joiningDate || getLocalDateStr(),
        dailyWage: String(editing.dailyWage ?? 850),
        availabilityStatus: editing.availabilityStatus || "Available",
        emergencyContact: editing.emergencyContact || "",
        address: editing.address || "",
        photoUrl: editing.photoUrl || "",
      });
    } else {
      const targetProj =
        defaultProjectId && defaultProjectId !== "ALL" ? defaultProjectId : selectedProjectId;
      setForm({
        fullName: "",
        mobile: "",
        email: "",
        role: "Mason",
        skillCategory: "Skilled",
        employmentType: "Full-Time",
        projectId: targetProj,
        joiningDate: getLocalDateStr(),
        dailyWage: "850",
        availabilityStatus: "Available",
        emergencyContact: "",
        address: "",
        photoUrl: "",
      });
    }
  }, [open, editing, defaultProjectId, selectedProjectId]);

  if (!open) return null;

  const nextAutoId = (() => {
    const existingIds = new Set(workers.map((w) => w.id));
    let num = workers.length + 1;
    while (existingIds.has(`W-${String(num).padStart(3, "0")}`)) num += 1;
    return `W-${String(num).padStart(3, "0")}`;
  })();

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!form.fullName.trim() || form.fullName.trim().length < 2) {
      return setError("Worker full name is required (minimum 2 characters).");
    }
    const mobileDigits = form.mobile.replace(/\D/g, "");
    if (mobileDigits.length < 10 || mobileDigits.length > 15) {
      return setError("Please enter a valid 10 to 15 digit mobile number.");
    }
    if (form.email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      return setError("Please enter a valid email address or leave it blank.");
    }
    const wage = Number(form.dailyWage);
    if (!Number.isFinite(wage) || wage <= 0) {
      return setError("Daily wage / salary must be a positive number.");
    }
    if (!form.joiningDate) {
      return setError("Joining date is required.");
    }

    const res = editing ? updateWorker(editing.id, form) : addWorker(form);
    if (res && res.ok === false) {
      return setError(res.error || "Unable to save worker record.");
    }
    onClose();
  };

  return (
    <ModalFrame
      title={editing ? `Edit Worker (${editing.id})` : "Add New Worker"}
      subtitle={
        editing
          ? "Update worker profile, project assignment, wage, and status"
          : `Auto-generated Worker ID: ${nextAutoId}`
      }
      icon={UserPlus}
      iconBg="bg-violet-100 text-violet-700"
      maxWidth="max-w-2xl"
      onClose={onClose}
    >
      {error && (
        <div className="mb-3 flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700">
          <AlertTriangle className="h-4 w-4 shrink-0" />
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="flex flex-col gap-3">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label className={labelClass}>Full Name *</label>
            <input
              required
              className={inputClass}
              placeholder="e.g. Ramesh Kumar"
              value={form.fullName}
              onChange={(e) => setForm({ ...form, fullName: e.target.value })}
            />
          </div>
          <div>
            <label className={labelClass}>Mobile Number *</label>
            <input
              required
              className={inputClass}
              placeholder="e.g. +91 98260 11201"
              value={form.mobile}
              onChange={(e) => setForm({ ...form, mobile: e.target.value })}
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div>
            <label className={labelClass}>Worker Role / Trade *</label>
            <select
              className={inputClass}
              value={form.role}
              onChange={(e) => setForm({ ...form, role: e.target.value })}
            >
              {WORKER_ROLES.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className={labelClass}>Skill Category *</label>
            <select
              className={inputClass}
              value={form.skillCategory}
              onChange={(e) => setForm({ ...form, skillCategory: e.target.value })}
            >
              {SKILL_CATEGORIES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className={labelClass}>Employment Type *</label>
            <select
              className={inputClass}
              value={form.employmentType}
              onChange={(e) => setForm({ ...form, employmentType: e.target.value })}
            >
              {EMPLOYMENT_TYPES.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div>
            <label className={labelClass}>Assigned Project *</label>
            <select
              className={inputClass}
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
            <label className={labelClass}>Joining Date *</label>
            <input
              type="date"
              required
              className={inputClass}
              value={form.joiningDate}
              onChange={(e) => setForm({ ...form, joiningDate: e.target.value })}
            />
          </div>
          <div>
            <label className={labelClass}>Daily Wage (₹) *</label>
            <input
              type="number"
              min="1"
              step="1"
              required
              className={inputClass}
              value={form.dailyWage}
              onChange={(e) => setForm({ ...form, dailyWage: e.target.value })}
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div>
            <label className={labelClass}>Availability Status *</label>
            <select
              className={inputClass}
              value={form.availabilityStatus}
              onChange={(e) => setForm({ ...form, availabilityStatus: e.target.value })}
            >
              {WORKER_AVAILABILITY_STATUSES.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className={labelClass}>Email (Optional)</label>
            <input
              type="email"
              className={inputClass}
              placeholder="worker@buildwise.in"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
            />
          </div>
          <div>
            <label className={labelClass}>Emergency Contact (Optional)</label>
            <input
              className={inputClass}
              placeholder="+91 98260 99000"
              value={form.emergencyContact}
              onChange={(e) => setForm({ ...form, emergencyContact: e.target.value })}
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label className={labelClass}>Address (Optional)</label>
            <input
              className={inputClass}
              placeholder="Local site / city address"
              value={form.address}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
            />
          </div>
          <div>
            <label className={labelClass}>Profile Photo URL (Optional)</label>
            <input
              className={inputClass}
              placeholder="Leave blank for initials avatar"
              value={form.photoUrl}
              onChange={(e) => setForm({ ...form, photoUrl: e.target.value })}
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
            className="rounded-xl bg-[#1b3b6f] px-4 py-2 text-xs font-bold text-white shadow-sm hover:bg-[#234b8e]"
          >
            {editing ? "Save Changes" : "Register Worker"}
          </button>
        </div>
      </form>
    </ModalFrame>
  );
}

/* ============================================================================
   2. VIEW WORKER PROFILE MODAL
   ============================================================================ */
export function WorkerProfileModal({ worker, onClose, onEdit }) {
  const { attendanceRecords, workAllocations, machinery } = useBuildWise();

  const stats = useMemo(() => {
    if (!worker) return null;
    const logs = attendanceRecords.filter((a) => a.workerId === worker.id);
    const present = logs.filter((a) => a.status === "Present").length;
    const half = logs.filter((a) => a.status === "Half Day").length;
    const leave = logs.filter((a) => a.status === "On Leave").length;
    const absent = logs.filter((a) => a.status === "Absent").length;
    const pct = logs.length ? Math.round(((present + half * 0.5) / logs.length) * 100) : 0;

    const tasks = workAllocations.filter((t) =>
      (t.assignedWorkerIds || []).includes(worker.id)
    );
    const completedTasks = tasks.filter((t) => t.status === "Completed").length;
    const operatedMachines = machinery.filter((m) => m.operatorId === worker.id);

    return { totalLogs: logs.length, present, half, leave, absent, pct, tasks, completedTasks, operatedMachines };
  }, [worker, attendanceRecords, workAllocations, machinery]);

  if (!worker || !stats) return null;

  return (
    <ModalFrame
      title={`${worker.fullName} (${worker.id})`}
      subtitle={`${worker.role} • ${worker.skillCategory} • ${worker.employmentType}`}
      icon={UserCheck}
      iconBg="bg-violet-100 text-violet-700"
      maxWidth="max-w-2xl"
      onClose={onClose}
    >
      <div className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-100 bg-slate-50/80 p-4">
          <div className="flex items-center gap-3.5">
            <WorkerAvatar name={worker.fullName} photoUrl={worker.photoUrl} id={worker.id} size="lg" />
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-display text-base font-extrabold text-slate-900">
                  {worker.fullName}
                </span>
                <span className="rounded-lg bg-violet-100 px-2 py-0.5 text-[11px] font-bold text-violet-700">
                  {worker.availabilityStatus}
                </span>
              </div>
              <div className="mt-1 flex flex-wrap items-center gap-3 text-xs font-medium text-slate-600">
                <span className="inline-flex items-center gap-1">
                  <Phone className="h-3.5 w-3.5 text-slate-400" />
                  {worker.mobile}
                </span>
                {worker.email && (
                  <span className="inline-flex items-center gap-1">
                    <Mail className="h-3.5 w-3.5 text-slate-400" />
                    {worker.email}
                  </span>
                )}
              </div>
              <div className="mt-1 flex items-center gap-1 text-[11.5px] font-medium text-slate-500">
                <MapPin className="h-3.5 w-3.5 text-slate-400" />
                {worker.projectName}
                {worker.address ? ` • ${worker.address}` : ""}
              </div>
            </div>
          </div>

          <div className="text-right">
            <div className="text-[11px] font-bold text-slate-400 uppercase">Daily Wage</div>
            <div className="font-display text-xl font-extrabold text-[#1b3b6f]">
              ₹{Number(worker.dailyWage || 0).toLocaleString("en-IN")}
            </div>
            <div className="text-[11px] font-medium text-slate-500">
              Joined {worker.joiningDate}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
          <div className="rounded-2xl bg-emerald-50/90 p-3 text-center">
            <div className="font-display text-lg font-extrabold text-emerald-700">
              {stats.pct}%
            </div>
            <div className="text-[11px] font-bold text-slate-600">Attendance Rate</div>
            <div className="text-[10px] text-slate-500">
              {stats.present}P / {stats.half}HD / {stats.absent}A
            </div>
          </div>
          <div className="rounded-2xl bg-blue-50/90 p-3 text-center">
            <div className="font-display text-lg font-extrabold text-blue-700">
              {stats.tasks.length}
            </div>
            <div className="text-[11px] font-bold text-slate-600">Tasks Assigned</div>
            <div className="text-[10px] text-slate-500">
              {stats.completedTasks} completed
            </div>
          </div>
          <div className="rounded-2xl bg-amber-50/90 p-3 text-center">
            <div className="font-display text-lg font-extrabold text-amber-700">
              {stats.leave}
            </div>
            <div className="text-[11px] font-bold text-slate-600">Leave Days</div>
            <div className="text-[10px] text-slate-500">Recorded history</div>
          </div>
          <div className="rounded-2xl bg-violet-50/90 p-3 text-center">
            <div className="font-display text-lg font-extrabold text-violet-700">
              {stats.operatedMachines.length}
            </div>
            <div className="text-[11px] font-bold text-slate-600">Machinery Assigned</div>
            <div className="text-[10px] text-slate-500">Operator roster</div>
          </div>
        </div>

        {worker.emergencyContact && (
          <div className="rounded-xl border border-slate-100 bg-slate-50 px-3 py-2 text-xs text-slate-600">
            <strong>Emergency Contact:</strong> {worker.emergencyContact}
          </div>
        )}

        <div>
          <h4 className="mb-2 text-xs font-bold tracking-wider text-slate-400 uppercase">
            Work Allocations ({stats.tasks.length})
          </h4>
          {stats.tasks.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-200 p-3 text-center text-xs text-slate-500">
              No tasks currently allocated to this worker.
            </div>
          ) : (
            <div className="flex max-h-40 flex-col gap-1.5 overflow-y-auto">
              {stats.tasks.map((t) => (
                <div
                  key={t.id}
                  className="flex items-center justify-between rounded-xl border border-slate-100 bg-white px-3 py-2 text-xs"
                >
                  <div>
                    <div className="font-bold text-slate-800">{t.taskName}</div>
                    <div className="text-[11px] text-slate-500">
                      {t.location} &bull; Due {t.dueDate}
                    </div>
                  </div>
                  <span
                    className={`rounded-lg px-2 py-0.5 text-[10.5px] font-bold ${
                      t.status === "Completed"
                        ? "bg-emerald-100 text-emerald-700"
                        : t.status === "In Progress"
                        ? "bg-sky-100 text-sky-700"
                        : t.status === "On Hold"
                        ? "bg-amber-100 text-amber-700"
                        : "bg-violet-100 text-violet-700"
                    }`}
                  >
                    {t.status}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="flex justify-end gap-2 border-t border-slate-100 pt-3">
          <button
            type="button"
            onClick={() => {
              onClose();
              onEdit?.(worker);
            }}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
          >
            <Edit3 className="h-3.5 w-3.5" /> Edit Worker
          </button>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl bg-[#1b3b6f] px-4 py-2 text-xs font-bold text-white hover:bg-[#234b8e]"
          >
            Close
          </button>
        </div>
      </div>
    </ModalFrame>
  );
}

/* ============================================================================
   3. ADD / EDIT MACHINERY MODAL
   ============================================================================ */
export function MachineryFormModal({ open, editing, defaultProjectId, onClose }) {
  const { projects, selectedProjectId, workers, addMachinery, updateMachinery } = useBuildWise();
  const [error, setError] = useState("");
  const [form, setForm] = useState({
    name: "",
    category: "JCB / Excavator",
    registrationNumber: "",
    projectId: defaultProjectId || selectedProjectId,
    operatorId: "",
    status: "Available",
    purchaseDate: "",
    lastMaintenanceDate: getLocalDateStr(),
    nextMaintenanceDue: "",
    notes: "",
  });

  useEffect(() => {
    if (!open) return;
    setError("");
    if (editing) {
      setForm({
        name: editing.name || "",
        category: editing.category || "Other",
        registrationNumber: editing.registrationNumber || "",
        projectId: editing.projectId || selectedProjectId,
        operatorId: editing.operatorId || "",
        status: editing.status || "Available",
        purchaseDate: editing.purchaseDate || "",
        lastMaintenanceDate: editing.lastMaintenanceDate || "",
        nextMaintenanceDue: editing.nextMaintenanceDue || "",
        notes: editing.notes || "",
      });
    } else {
      const targetProj =
        defaultProjectId && defaultProjectId !== "ALL" ? defaultProjectId : selectedProjectId;
      setForm({
        name: "",
        category: "JCB / Excavator",
        registrationNumber: "",
        projectId: targetProj,
        operatorId: "",
        status: "Available",
        purchaseDate: "",
        lastMaintenanceDate: getLocalDateStr(),
        nextMaintenanceDue: "",
        notes: "",
      });
    }
  }, [open, editing, defaultProjectId, selectedProjectId]);

  if (!open) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!form.name.trim()) {
      return setError("Machine name is required.");
    }
    if (!form.registrationNumber.trim()) {
      return setError("Registration / Identification Number is required.");
    }
    if (
      form.lastMaintenanceDate &&
      form.nextMaintenanceDue &&
      form.nextMaintenanceDue < form.lastMaintenanceDate
    ) {
      return setError("Next maintenance due date cannot be earlier than last maintenance date.");
    }

    if (editing) {
      updateMachinery(editing.id, form);
    } else {
      addMachinery(form);
    }
    onClose();
  };

  const sortedOperators = [...workers].sort((a, b) => {
    const aOp = a.role === "Machine Operator" ? 0 : 1;
    const bOp = b.role === "Machine Operator" ? 0 : 1;
    return aOp - bOp || a.fullName.localeCompare(b.fullName);
  });

  return (
    <ModalFrame
      title={editing ? `Edit Machinery (${editing.id})` : "Add Construction Machinery"}
      subtitle="Register equipment, project assignment, operator, and maintenance schedule"
      icon={Truck}
      iconBg="bg-amber-100 text-amber-700"
      maxWidth="max-w-2xl"
      onClose={onClose}
    >
      {error && (
        <div className="mb-3 flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700">
          <AlertTriangle className="h-4 w-4 shrink-0" />
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="flex flex-col gap-3">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label className={labelClass}>Machine Name *</label>
            <input
              required
              className={inputClass}
              placeholder="e.g. JCB 3DX Backhoe Loader"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
            />
          </div>
          <div>
            <label className={labelClass}>Registration / ID Number *</label>
            <input
              required
              className={inputClass}
              placeholder="e.g. MP-09-JB-0301"
              value={form.registrationNumber}
              onChange={(e) => setForm({ ...form, registrationNumber: e.target.value })}
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div>
            <label className={labelClass}>Machine Category *</label>
            <select
              className={inputClass}
              value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value })}
            >
              {MACHINERY_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className={labelClass}>Current Status *</label>
            <select
              className={inputClass}
              value={form.status}
              onChange={(e) => setForm({ ...form, status: e.target.value })}
            >
              {MACHINERY_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className={labelClass}>Assigned Project *</label>
            <select
              className={inputClass}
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
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label className={labelClass}>Assigned Operator</label>
            <select
              className={inputClass}
              value={form.operatorId}
              onChange={(e) => setForm({ ...form, operatorId: e.target.value })}
            >
              <option value="">Unassigned</option>
              {sortedOperators.map((w) => (
                <option key={w.id} value={w.id}>
                  {w.fullName} ({w.role})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className={labelClass}>Purchase / Acquisition Date (Optional)</label>
            <input
              type="date"
              className={inputClass}
              value={form.purchaseDate}
              onChange={(e) => setForm({ ...form, purchaseDate: e.target.value })}
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label className={labelClass}>Last Maintenance Date</label>
            <input
              type="date"
              className={inputClass}
              value={form.lastMaintenanceDate}
              onChange={(e) => setForm({ ...form, lastMaintenanceDate: e.target.value })}
            />
          </div>
          <div>
            <label className={labelClass}>Next Maintenance Due</label>
            <input
              type="date"
              className={inputClass}
              value={form.nextMaintenanceDue}
              onChange={(e) => setForm({ ...form, nextMaintenanceDue: e.target.value })}
            />
          </div>
        </div>

        <div>
          <label className={labelClass}>Maintenance / Operational Notes</label>
          <textarea
            rows={2}
            className={inputClass}
            placeholder="Service details, hydraulic checks, site bay..."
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
            className="rounded-xl bg-[#1b3b6f] px-4 py-2 text-xs font-bold text-white shadow-sm hover:bg-[#234b8e]"
          >
            {editing ? "Save Changes" : "Add Machinery"}
          </button>
        </div>
      </form>
    </ModalFrame>
  );
}

/* ============================================================================
   4. VIEW MACHINERY DETAIL MODAL
   ============================================================================ */
export function MachineryDetailModal({ machine, onClose, onEdit }) {
  if (!machine) return null;
  const urgency = getMaintenanceUrgency(machine);

  return (
    <ModalFrame
      title={`${machine.name} (${machine.id})`}
      subtitle={`${machine.category} • Reg: ${machine.registrationNumber}`}
      icon={Wrench}
      iconBg="bg-amber-100 text-amber-700"
      onClose={onClose}
    >
      <div className="flex flex-col gap-3.5">
        <div className="flex items-center gap-4 rounded-2xl bg-slate-50 p-4">
          <MachineryIllustration category={machine.category} className="h-16 w-20 shrink-0" />
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-display text-base font-extrabold text-slate-900">
                {machine.name}
              </span>
              <span className="rounded-lg bg-blue-100 px-2 py-0.5 text-[11px] font-bold text-blue-800">
                {machine.status}
              </span>
            </div>
            <div className="mt-1 text-xs font-medium text-slate-600">
              Project: <strong>{machine.projectName}</strong>
            </div>
            <div className="mt-0.5 text-xs font-medium text-slate-600">
              Operator: <strong>{machine.operatorName || "Unassigned"}</strong>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-2.5 text-center">
          <div className="rounded-xl bg-slate-50 p-2.5">
            <div className="text-[10.5px] font-bold text-slate-400">Purchased</div>
            <div className="mt-0.5 text-xs font-bold text-slate-800">
              {machine.purchaseDate || "N/A"}
            </div>
          </div>
          <div className="rounded-xl bg-slate-50 p-2.5">
            <div className="text-[10.5px] font-bold text-slate-400">Last Service</div>
            <div className="mt-0.5 text-xs font-bold text-slate-800">
              {machine.lastMaintenanceDate || "Not logged"}
            </div>
          </div>
          <div
            className={`rounded-xl p-2.5 ${
              urgency.tone === "rose"
                ? "bg-rose-50"
                : urgency.tone === "amber"
                ? "bg-amber-50"
                : "bg-emerald-50"
            }`}
          >
            <div className="text-[10.5px] font-bold text-slate-500">Next Service</div>
            <div className="mt-0.5 text-xs font-bold text-slate-900">
              {machine.nextMaintenanceDue || "Not set"}
            </div>
            <div className="text-[10px] font-bold text-slate-600">{urgency.label}</div>
          </div>
        </div>

        {machine.notes && (
          <div className="rounded-xl border border-slate-100 bg-white p-3 text-xs text-slate-600">
            <strong>Notes:</strong> {machine.notes}
          </div>
        )}

        <div className="flex justify-end gap-2 border-t border-slate-100 pt-3">
          <button
            type="button"
            onClick={() => {
              onClose();
              onEdit?.(machine);
            }}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
          >
            <Edit3 className="h-3.5 w-3.5" /> Edit Machine
          </button>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl bg-[#1b3b6f] px-4 py-2 text-xs font-bold text-white hover:bg-[#234b8e]"
          >
            Close
          </button>
        </div>
      </div>
    </ModalFrame>
  );
}

/* ============================================================================
   5. MARK / EDIT ATTENDANCE MODAL (Duplicate Prevention Enforced)
   ============================================================================ */
export function MarkAttendanceModal({ open, editingRecord, defaultDate, defaultProjectId, onClose }) {
  const {
    workers,
    selectedProjectId,
    markWorkerAttendance,
    updateWorkerAttendanceRecord,
  } = useBuildWise();

  const [error, setError] = useState("");
  const [form, setForm] = useState({
    workerId: "",
    date: defaultDate || getLocalDateStr(),
    status: "Present",
    shift: "Morning",
    checkInTime: "08:30",
    notes: "",
  });

  const scopedWorkers = useMemo(() => {
    if (!defaultProjectId || defaultProjectId === "ALL") return workers;
    const match = workers.filter((w) => w.projectId === defaultProjectId);
    return match.length ? match : workers;
  }, [workers, defaultProjectId]);

  useEffect(() => {
    if (!open) return;
    setError("");
    if (editingRecord) {
      setForm({
        workerId: editingRecord.workerId,
        date: editingRecord.date,
        status: editingRecord.status,
        shift: editingRecord.shift || "Morning",
        checkInTime: editingRecord.checkInTime || "08:30",
        notes: editingRecord.notes || "",
      });
    } else {
      setForm({
        workerId: scopedWorkers[0]?.id || workers[0]?.id || "",
        date: defaultDate || getLocalDateStr(),
        status: "Present",
        shift: "Morning",
        checkInTime: "08:30",
        notes: "",
      });
    }
  }, [open, editingRecord, defaultDate, scopedWorkers, workers, selectedProjectId]);

  if (!open) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!form.workerId) return setError("Please select a worker.");
    if (!form.date) return setError("Attendance date is required.");

    if (editingRecord) {
      const res = updateWorkerAttendanceRecord(editingRecord.id, form);
      if (!res.ok) return setError(res.error);
      onClose();
    } else {
      const res = markWorkerAttendance(form);
      if (!res.ok) return setError(res.error);
      onClose();
    }
  };

  return (
    <ModalFrame
      title={editingRecord ? "Edit Attendance Record" : "Mark Worker Attendance"}
      subtitle={
        editingRecord
          ? `Modifying ${editingRecord.workerName} (${editingRecord.workerId})`
          : "Duplicate attendance for the same worker & date is automatically prevented"
      }
      icon={Calendar}
      iconBg="bg-emerald-100 text-emerald-700"
      onClose={onClose}
    >
      {error && (
        <div className="mb-3 flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700">
          <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="flex flex-col gap-3">
        <div>
          <label className={labelClass}>Worker *</label>
          <select
            disabled={Boolean(editingRecord)}
            className={`${inputClass} ${editingRecord ? "bg-slate-50 text-slate-500" : ""}`}
            value={form.workerId}
            onChange={(e) => {
              setError("");
              setForm({ ...form, workerId: e.target.value });
            }}
          >
            {workers.map((w) => (
              <option key={w.id} value={w.id}>
                {w.id} · {w.fullName} ({w.role} — {w.projectName})
              </option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className={labelClass}>Date *</label>
            <input
              type="date"
              max={getLocalDateStr()}
              required
              className={inputClass}
              value={form.date}
              onChange={(e) => {
                setError("");
                setForm({ ...form, date: e.target.value });
              }}
            />
          </div>
          <div>
            <label className={labelClass}>Attendance Status *</label>
            <select
              className={inputClass}
              value={form.status}
              onChange={(e) => setForm({ ...form, status: e.target.value })}
            >
              {ATTENDANCE_STATUSES.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className={labelClass}>Shift</label>
            <select
              className={inputClass}
              value={form.shift}
              onChange={(e) => setForm({ ...form, shift: e.target.value })}
            >
              <option>Morning</option>
              <option>Afternoon</option>
              <option>Night</option>
            </select>
          </div>
          <div>
            <label className={labelClass}>Check-In Time</label>
            <input
              type="time"
              className={inputClass}
              disabled={form.status === "Absent" || form.status === "On Leave"}
              value={form.checkInTime}
              onChange={(e) => setForm({ ...form, checkInTime: e.target.value })}
            />
          </div>
        </div>

        <div>
          <label className={labelClass}>Notes (Optional)</label>
          <input
            className={inputClass}
            placeholder="Shift remarks, half-day timing, or leave reason..."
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
            className="rounded-xl bg-[#1b3b6f] px-4 py-2 text-xs font-bold text-white shadow-sm hover:bg-[#234b8e]"
          >
            {editingRecord ? "Update Attendance" : "Save Attendance"}
          </button>
        </div>
      </form>
    </ModalFrame>
  );
}

/* ============================================================================
   6. WORK ALLOCATION MODAL (Individual / Group + Unavailable Worker Prevention)
   ============================================================================ */
export function WorkAllocationModal({ open, editing, defaultProjectId, onClose }) {
  const {
    projects,
    selectedProjectId,
    workers,
    attendanceRecords,
    addWorkAllocation,
    updateWorkAllocation,
  } = useBuildWise();

  const [error, setError] = useState("");
  const [confirmUnavailableOverride, setConfirmUnavailableOverride] = useState(false);
  const [form, setForm] = useState({
    projectId: defaultProjectId || selectedProjectId,
    taskName: "",
    description: "",
    location: "",
    startDate: getLocalDateStr(),
    dueDate: getLocalDateStr(),
    priority: "Medium",
    status: "Assigned",
    assignedWorkerIds: [],
  });

  useEffect(() => {
    if (!open) return;
    setError("");
    setConfirmUnavailableOverride(false);
    if (editing) {
      setForm({
        projectId: editing.projectId || selectedProjectId,
        taskName: editing.taskName || "",
        description: editing.description || "",
        location: editing.location || "",
        startDate: editing.startDate || getLocalDateStr(),
        dueDate: editing.dueDate || getLocalDateStr(),
        priority: editing.priority || "Medium",
        status: editing.status || "Assigned",
        assignedWorkerIds: Array.isArray(editing.assignedWorkerIds)
          ? editing.assignedWorkerIds
          : [],
      });
    } else {
      const targetProj =
        defaultProjectId && defaultProjectId !== "ALL" ? defaultProjectId : selectedProjectId;
      setForm({
        projectId: targetProj,
        taskName: "",
        description: "",
        location: "",
        startDate: getLocalDateStr(),
        dueDate: getLocalDateStr(),
        priority: "Medium",
        status: "Assigned",
        assignedWorkerIds: [],
      });
    }
  }, [open, editing, defaultProjectId, selectedProjectId]);

  const todayStr = getLocalDateStr();

  const projectWorkers = useMemo(() => {
    const matching = workers.filter((w) => w.projectId === form.projectId);
    const others = workers.filter((w) => w.projectId !== form.projectId);
    return [...matching, ...others];
  }, [workers, form.projectId]);

  const availabilityWarnings = useMemo(() => {
    const warnings = [];
    const blockedInactive = [];
    form.assignedWorkerIds.forEach((id) => {
      const w = workers.find((x) => x.id === id);
      if (!w) return;
      const att = getWorkerTodayAttendance(w.id, attendanceRecords, todayStr);
      if (w.availabilityStatus === "Inactive") {
        blockedInactive.push(`${w.fullName} (${w.id}) is Inactive`);
      } else if (
        w.availabilityStatus === "On Leave" ||
        att?.status === "On Leave" ||
        att?.status === "Absent"
      ) {
        const reason =
          att?.status === "Absent" || att?.status === "On Leave"
            ? `marked ${att.status} today`
            : "status is On Leave";
        warnings.push(`${w.fullName} (${w.role}) — ${reason}`);
      }
    });
    return { warnings, blockedInactive };
  }, [form.assignedWorkerIds, workers, attendanceRecords, todayStr]);

  if (!open) return null;

  const toggleWorker = (workerId) => {
    setError("");
    setConfirmUnavailableOverride(false);
    setForm((prev) => {
      const exists = prev.assignedWorkerIds.includes(workerId);
      return {
        ...prev,
        assignedWorkerIds: exists
          ? prev.assignedWorkerIds.filter((id) => id !== workerId)
          : [...prev.assignedWorkerIds, workerId],
      };
    });
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!form.taskName.trim()) return setError("Task name is required.");
    if (!form.location.trim()) return setError("Work location / block / floor is required.");
    if (!form.startDate || !form.dueDate) {
      return setError("Start date and due date are required.");
    }
    if (form.dueDate < form.startDate) {
      return setError("Due date cannot be earlier than start date.");
    }
    if (form.assignedWorkerIds.length === 0) {
      return setError("Select at least one worker or worker group for this task.");
    }
    if (availabilityWarnings.blockedInactive.length > 0) {
      return setError(
        `Invalid assignment: ${availabilityWarnings.blockedInactive.join(", ")}. Remove inactive workers before assigning.`
      );
    }
    if (
      availabilityWarnings.warnings.length > 0 &&
      form.status !== "Completed" &&
      !confirmUnavailableOverride
    ) {
      return setError(
        "Unavailable worker(s) selected. Remove them or confirm supervisor override below."
      );
    }

    const payload = {
      ...form,
      allowUnavailableOverride: confirmUnavailableOverride,
    };
    const res = editing
      ? updateWorkAllocation(editing.id, payload)
      : addWorkAllocation(payload);
    if (res && res.ok === false) {
      return setError(res.error || "Unable to save work allocation.");
    }
    onClose();
  };

  return (
    <ModalFrame
      title={editing ? `Edit Task (${editing.id})` : "Assign Work Allocation"}
      subtitle="Assign construction tasks to individual workers or a multi-trade crew"
      icon={ClipboardList}
      iconBg="bg-indigo-100 text-indigo-700"
      maxWidth="max-w-2xl"
      onClose={onClose}
    >
      {error && (
        <div className="mb-3 flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="flex flex-col gap-3">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label className={labelClass}>Task Name *</label>
            <input
              required
              className={inputClass}
              placeholder="e.g. Brick Wall Construction"
              value={form.taskName}
              onChange={(e) => setForm({ ...form, taskName: e.target.value })}
            />
          </div>
          <div>
            <label className={labelClass}>Work Location / Block / Floor *</label>
            <input
              required
              className={inputClass}
              placeholder="e.g. Block A • 2nd Floor"
              value={form.location}
              onChange={(e) => setForm({ ...form, location: e.target.value })}
            />
          </div>
        </div>

        <div>
          <label className={labelClass}>Task Description</label>
          <textarea
            rows={2}
            className={inputClass}
            placeholder="Scope, grid lines, safety or material notes..."
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
          />
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
          <div className="sm:col-span-2">
            <label className={labelClass}>Project *</label>
            <select
              className={inputClass}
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
            <label className={labelClass}>Priority</label>
            <select
              className={inputClass}
              value={form.priority}
              onChange={(e) => setForm({ ...form, priority: e.target.value })}
            >
              {TASK_PRIORITIES.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className={labelClass}>Status</label>
            <select
              className={inputClass}
              value={form.status}
              onChange={(e) => setForm({ ...form, status: e.target.value })}
            >
              {TASK_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className={labelClass}>Start Date *</label>
            <input
              type="date"
              required
              className={inputClass}
              value={form.startDate}
              onChange={(e) => setForm({ ...form, startDate: e.target.value })}
            />
          </div>
          <div>
            <label className={labelClass}>Due Date *</label>
            <input
              type="date"
              required
              className={inputClass}
              value={form.dueDate}
              onChange={(e) => setForm({ ...form, dueDate: e.target.value })}
            />
          </div>
        </div>

        <div>
          <div className="flex items-center justify-between">
            <label className={labelClass}>
              Assign Individual Worker or Crew ({form.assignedWorkerIds.length} selected) *
            </label>
            <span className="text-[11px] font-medium text-slate-400">
              Selected project workers listed first
            </span>
          </div>
          <div className="mt-1.5 grid max-h-44 grid-cols-1 gap-1.5 overflow-y-auto rounded-2xl border border-slate-200 bg-slate-50/70 p-2 sm:grid-cols-2">
            {projectWorkers.map((w) => {
              const checked = form.assignedWorkerIds.includes(w.id);
              const att = getWorkerTodayAttendance(w.id, attendanceRecords, todayStr);
              const isUnavailable =
                w.availabilityStatus === "Inactive" ||
                w.availabilityStatus === "On Leave" ||
                att?.status === "Absent" ||
                att?.status === "On Leave";
              const isSameProject = w.projectId === form.projectId;

              return (
                <label
                  key={w.id}
                  className={`flex cursor-pointer items-center justify-between gap-2 rounded-xl border px-2.5 py-2 text-xs transition ${
                    checked
                      ? "border-violet-400 bg-violet-50/90"
                      : "border-slate-200/80 bg-white hover:bg-slate-50"
                  }`}
                >
                  <div className="flex min-w-0 items-center gap-2">
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleWorker(w.id)}
                      className="h-3.5 w-3.5 rounded border-slate-300 text-violet-600 focus:ring-violet-500"
                    />
                    <div className="min-w-0">
                      <div className="truncate font-bold text-slate-800">{w.fullName}</div>
                      <div className="truncate text-[10.5px] text-slate-500">
                        {w.role} {!isSameProject ? `• ${w.projectName}` : ""}
                      </div>
                    </div>
                  </div>
                  <span
                    className={`shrink-0 rounded-md px-1.5 py-0.5 text-[10px] font-bold ${
                      isUnavailable
                        ? "bg-rose-100 text-rose-700"
                        : w.availabilityStatus === "Available"
                        ? "bg-emerald-100 text-emerald-700"
                        : "bg-sky-100 text-sky-700"
                    }`}
                  >
                    {att?.status === "Absent" || att?.status === "On Leave"
                      ? att.status
                      : w.availabilityStatus}
                  </span>
                </label>
              );
            })}
          </div>
        </div>

        {availabilityWarnings.warnings.length > 0 && form.status !== "Completed" && (
          <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
            <div className="flex items-start gap-2 font-bold">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
              <div>
                <div>Unavailable Worker Warning</div>
                <ul className="mt-1 list-disc pl-4 font-medium">
                  {availabilityWarnings.warnings.map((msg) => (
                    <li key={msg}>{msg}</li>
                  ))}
                </ul>
                <label className="mt-2 inline-flex cursor-pointer items-center gap-2 font-bold text-amber-950">
                  <input
                    type="checkbox"
                    checked={confirmUnavailableOverride}
                    onChange={(e) => setConfirmUnavailableOverride(e.target.checked)}
                    className="h-3.5 w-3.5 rounded border-amber-400 text-amber-600"
                  />
                  Assign anyway for upcoming shift scheduling
                </label>
              </div>
            </div>
          </div>
        )}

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
            className="rounded-xl bg-[#1b3b6f] px-4 py-2 text-xs font-bold text-white shadow-sm hover:bg-[#234b8e]"
          >
            {editing ? "Save Task" : "Assign Task"}
          </button>
        </div>
      </form>
    </ModalFrame>
  );
}

/* ============================================================================
   7. CONFIRM DELETE MODAL
   ============================================================================ */
export function ConfirmDeleteWorkerEntityModal({ target, onCancel, onConfirm }) {
  if (!target) return null;
  return (
    <ModalFrame
      title={`Confirm Delete ${target.kind}`}
      subtitle="This action cannot be undone"
      icon={Trash2}
      iconBg="bg-rose-100 text-rose-600"
      maxWidth="max-w-md"
      onClose={onCancel}
    >
      <p className="text-xs leading-relaxed font-medium text-slate-600">
        Are you sure you want to permanently remove{" "}
        <strong className="text-slate-900">{target.label}</strong>?{" "}
        {target.kind === "Worker" &&
          "Historical attendance records and completed tasks will be preserved for audit; any open task or active pour assignment links will be cleared."}
      </p>
      <div className="mt-4 flex justify-end gap-2">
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
          Delete {target.kind}
        </button>
      </div>
    </ModalFrame>
  );
}
