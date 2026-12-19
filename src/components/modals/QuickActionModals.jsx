import React, { useEffect, useState } from "react";
import { Building2, CheckCircle2, Droplets, MapPin, Package, Ruler, Users, X } from "lucide-react";
import { useBuildWise } from "../../context/BuildWiseContext";

function ModalFrame({ title, subtitle, icon: Icon, iconBg, onClose, children }) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/35 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
    >
      <div className="bw-glass-card relative max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-[26px] bg-white p-6 shadow-2xl">
        <div className="mb-4 flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className={`flex h-10 w-10 items-center justify-center rounded-2xl ${iconBg}`}>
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

export function QuickActionModal({ activeModal, onClose }) {
    const {
      projects,
      selectedProjectId,
      benchmarks,
      materials,
      workers,
      workforce,
      curingPours,
      addProject,
      recordMeasurement,
      addOrUpdateMaterial,
      updateAttendance,
      logCuringActivity,
    } = useBuildWise();

  const [error, setError] = useState("");

  const [projForm, setProjForm] = useState({
    name: "",
    location: "",
    progress: "15",
    status: "On Track",
    expectedCompletion: "2027-09-30",
    budgetAllocatedCr: "14.0",
  });

  const [measForm, setMeasForm] = useState({
    projectId: selectedProjectId,
    element: "Column Grid B4-B8",
    gridRef: "Level 2 • Sector A",
    surveyType: "Layout / Setting Out",
    length: "12.5",
    width: "8.0",
    height: "0.45",
    rl: "125.60",
    benchmarkId: benchmarks[0]?.id || "BM-001",
    unit: "m",
    remarks: "Site measurement logged from Quick Actions",
  });

  const [matForm, setMatForm] = useState({
    materialId: materials[0]?.id || "MAT-101",
    quantity: "50",
    supplier: materials[0]?.supplier || "UltraTech Bulk Depot",
  });

  const [attForm, setAttForm] = useState({
    totalWorkers: String(workforce.totalWorkers),
    presentWorkers: String(workforce.presentWorkers),
    shift: "Morning",
  });

  const [curingForm, setCuringForm] = useState({
    pourId: "",
    element: "Slab S-101",
    method: "Ponding",
    shift: "Midday",
    durationHrs: "2",
  });

  useEffect(() => {
    setError("");
    if (activeModal === "addProject") {
      setProjForm({
        name: "",
        location: "",
        progress: "15",
        status: "On Track",
        expectedCompletion: "2027-09-30",
        budgetAllocatedCr: "14.0",
      });
    } else if (activeModal === "recordMeasurement") {
      const bm = benchmarks.find((b) => b.projectId === selectedProjectId) || benchmarks[0];
      setMeasForm({
        projectId: selectedProjectId,
        element: "Column Grid B4-B8",
        gridRef: "Level 2 • Sector A",
        surveyType: "Layout / Setting Out",
        length: "12.5",
        width: "8.0",
        height: "0.45",
        rl: String(bm?.rl ?? 125.6),
        benchmarkId: bm?.id || "BM-001",
        unit: "m",
        remarks: "Site measurement logged from Quick Actions",
      });
    } else if (activeModal === "addMaterial") {
      const mat = materials.find((m) => m.stock < m.minThreshold) || materials[0];
      setMatForm({
        materialId: mat?.id || "MAT-101",
        quantity: "50",
        supplier: mat?.supplier || "UltraTech Bulk Depot",
      });
    } else if (activeModal === "markAttendance") {
      setAttForm({
        totalWorkers: String(workforce.totalWorkers),
        presentWorkers: String(workforce.presentWorkers),
        shift: "Morning",
      });
    } else if (activeModal === "logCuring") {
      const activePour =
        (curingPours || []).find((p) => p.projectId === selectedProjectId && p.status !== "Completed") ||
        (curingPours || [])[0];
      setCuringForm({
        pourId: activePour?.id || "",
        element: activePour?.elementName || "Slab S-101",
        method: activePour?.curingMethod || "Ponding",
        shift: "Midday",
        durationHrs: "2",
      });
    }
  }, [activeModal, selectedProjectId, benchmarks, materials, workforce.totalWorkers, workforce.presentWorkers, curingPours]);

  if (!activeModal) return null;

  const inputClass =
    "mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-800 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-200";
  const labelClass = "block text-xs font-bold text-slate-600";

  if (activeModal === "addProject") {
    const handleSubmit = (e) => {
      e.preventDefault();
      const prog = Number(projForm.progress);
      const budget = Number(projForm.budgetAllocatedCr);
      if (!projForm.name.trim() || !projForm.location.trim()) {
        return setError("Project name and location are required.");
      }
      if (!Number.isFinite(prog) || prog < 0 || prog > 100) {
        return setError("Progress must be a number between 0 and 100.");
      }
      if (!Number.isFinite(budget) || budget < 0.5) {
        return setError("Budget must be at least ₹0.5 Cr.");
      }
      if (!projForm.expectedCompletion) {
        return setError("Expected completion date is required.");
      }
      addProject(projForm);
      onClose();
    };

    return (
      <ModalFrame
        title="Add New Project"
        subtitle="Register a new construction site into BUILDORA"
        icon={Building2}
        iconBg="bg-blue-100 text-[#1b3b6f]"
        onClose={onClose}
      >
        {error && (
          <div className="mb-3 rounded-xl bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700">
            {error}
          </div>
        )}
        <form onSubmit={handleSubmit} className="flex flex-col gap-3">
          <div>
            <label className={labelClass}>Project Name *</label>
            <input
              required
              className={inputClass}
              placeholder="e.g. Metro Heights Phase III"
              value={projForm.name}
              onChange={(e) => setProjForm({ ...projForm, name: e.target.value })}
            />
          </div>
          <div>
            <label className={labelClass}>Site Location *</label>
            <input
              required
              className={inputClass}
              placeholder="e.g. Indore, Madhya Pradesh"
              value={projForm.location}
              onChange={(e) => setProjForm({ ...projForm, location: e.target.value })}
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={labelClass}>Initial Progress (%)</label>
              <input
                type="number"
                min="0"
                max="100"
                className={inputClass}
                value={projForm.progress}
                onChange={(e) => setProjForm({ ...projForm, progress: e.target.value })}
              />
            </div>
            <div>
              <label className={labelClass}>Status</label>
              <select
                className={inputClass}
                value={projForm.status}
                onChange={(e) => setProjForm({ ...projForm, status: e.target.value })}
              >
                <option>On Track</option>
                <option>Delayed</option>
                <option>Completed</option>
              </select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={labelClass}>Expected Completion</label>
              <input
                type="date"
                required
                className={inputClass}
                value={projForm.expectedCompletion}
                onChange={(e) => setProjForm({ ...projForm, expectedCompletion: e.target.value })}
              />
            </div>
            <div>
              <label className={labelClass}>Budget (₹ Cr)</label>
              <input
                type="number"
                step="0.1"
                min="0.5"
                className={inputClass}
                value={projForm.budgetAllocatedCr}
                onChange={(e) => setProjForm({ ...projForm, budgetAllocatedCr: e.target.value })}
              />
            </div>
          </div>
          <div className="mt-2 flex justify-end gap-2">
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
              Create Project
            </button>
          </div>
        </form>
      </ModalFrame>
    );
  }

  if (activeModal === "recordMeasurement") {
    const l = Number(measForm.length) || 0;
    const w = Number(measForm.width) || 0;
    const h = Number(measForm.height) || 0;
    const calcArea = (l * w).toFixed(2);
    const calcVol = (l * w * Math.max(0, h)).toFixed(2);

    const handleSubmit = (e) => {
      e.preventDefault();
      if (!measForm.element.trim() || !measForm.gridRef.trim()) {
        return setError("Structural element / location and grid reference are required.");
      }
      if (!Number.isFinite(l) || l <= 0 || !Number.isFinite(w) || w <= 0) {
        return setError("Length and Width must be positive numbers.");
      }
      if (!Number.isFinite(h) || h < 0) {
        return setError("Height / Depth cannot be negative.");
      }
      if (!Number.isFinite(Number(measForm.rl))) {
        return setError("Please enter a valid numeric Reduced Level (RL).");
      }
      const res = recordMeasurement(measForm);
      if (res && res.ok === false) {
        return setError(res.error || "Unable to save survey measurement.");
      }
      onClose();
    };

    return (
      <ModalFrame
        title="Record Site Measurement"
        subtitle="Creates a persistent Survey & Measurement record"
        icon={Ruler}
        iconBg="bg-orange-100 text-orange-600"
        onClose={onClose}
      >
        {error && (
          <div className="mb-3 rounded-xl bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700">
            {error}
          </div>
        )}
        <form onSubmit={handleSubmit} className="flex flex-col gap-3">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={labelClass}>Project</label>
              <select
                className={inputClass}
                value={measForm.projectId}
                onChange={(e) => setMeasForm({ ...measForm, projectId: e.target.value })}
              >
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className={labelClass}>Survey Type</label>
              <select
                className={inputClass}
                value={measForm.surveyType}
                onChange={(e) => setMeasForm({ ...measForm, surveyType: e.target.value })}
              >
                <option>Layout / Setting Out</option>
                <option>Topographic</option>
                <option>Leveling</option>
                <option>Volume / Earthwork</option>
                <option>As-Built</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={labelClass}>Location / Element *</label>
              <input
                required
                className={inputClass}
                value={measForm.element}
                onChange={(e) => setMeasForm({ ...measForm, element: e.target.value })}
              />
            </div>
            <div>
              <label className={labelClass}>Grid Reference *</label>
              <input
                required
                className={inputClass}
                value={measForm.gridRef}
                onChange={(e) => setMeasForm({ ...measForm, gridRef: e.target.value })}
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2.5">
            <div>
              <label className={labelClass}>Length ({measForm.unit}) *</label>
              <input
                type="number"
                step="0.01"
                min="0.01"
                required
                className={inputClass}
                value={measForm.length}
                onChange={(e) => setMeasForm({ ...measForm, length: e.target.value })}
              />
            </div>
            <div>
              <label className={labelClass}>Width ({measForm.unit}) *</label>
              <input
                type="number"
                step="0.01"
                min="0.01"
                required
                className={inputClass}
                value={measForm.width}
                onChange={(e) => setMeasForm({ ...measForm, width: e.target.value })}
              />
            </div>
            <div>
              <label className={labelClass}>Height/Depth ({measForm.unit})</label>
              <input
                type="number"
                step="0.01"
                min="0"
                className={inputClass}
                value={measForm.height}
                onChange={(e) => setMeasForm({ ...measForm, height: e.target.value })}
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2.5">
            <div>
              <label className={labelClass}>RL (m) *</label>
              <input
                type="number"
                step="0.01"
                required
                className={inputClass}
                value={measForm.rl}
                onChange={(e) => setMeasForm({ ...measForm, rl: e.target.value })}
              />
            </div>
            <div>
              <label className={labelClass}>Benchmark</label>
              <select
                className={inputClass}
                value={measForm.benchmarkId}
                onChange={(e) => setMeasForm({ ...measForm, benchmarkId: e.target.value })}
              >
                {benchmarks.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.id} ({b.rl} m)
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className={labelClass}>Unit</label>
              <select
                className={inputClass}
                value={measForm.unit}
                onChange={(e) => setMeasForm({ ...measForm, unit: e.target.value })}
              >
                <option value="m">Metric (m)</option>
                <option value="ft">Imperial (ft)</option>
              </select>
            </div>
          </div>

          <div className="flex items-center justify-between rounded-2xl bg-emerald-50/80 px-4 py-2.5 text-xs">
            <span className="font-semibold text-emerald-900">
              Auto Area: <strong>{calcArea} {measForm.unit === "ft" ? "sq.ft" : "m²"}</strong>
            </span>
            <span className="font-semibold text-emerald-900">
              Auto Volume: <strong>{calcVol} {measForm.unit === "ft" ? "cu.ft" : "m³"}</strong>
            </span>
          </div>

          <div>
            <label className={labelClass}>Remarks</label>
            <input
              className={inputClass}
              placeholder="Field remarks or instrument notes..."
              value={measForm.remarks}
              onChange={(e) => setMeasForm({ ...measForm, remarks: e.target.value })}
            />
          </div>

          <div className="mt-1 flex justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-xl bg-orange-500 px-4 py-2 text-xs font-bold text-white shadow-sm hover:bg-orange-600"
            >
              Save Survey Record
            </button>
          </div>
        </form>
      </ModalFrame>
    );
  }

  if (activeModal === "addMaterial") {
    const handleSubmit = (e) => {
      e.preventDefault();
      const qty = Number(matForm.quantity);
      if (!Number.isFinite(qty) || qty <= 0) {
        return setError("Quantity received must be greater than zero.");
      }
      const res = addOrUpdateMaterial(matForm);
      if (res && res.ok === false) {
        return setError(res.error || "Unable to update stock.");
      }
      onClose();
    };

    return (
      <ModalFrame
        title="Add / Update Material Stock"
        subtitle="Replenish inventory & clear low-stock alerts"
        icon={Package}
        iconBg="bg-blue-100 text-blue-600"
        onClose={onClose}
      >
        {error && (
          <div className="mb-3 rounded-xl bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700">
            {error}
          </div>
        )}
        <form onSubmit={handleSubmit} className="flex flex-col gap-3">
      <div>
        <label className={labelClass}>Material Item</label>
        <select
          className={inputClass}
          value={matForm.materialId}
          onChange={(e) => {
            const mat = materials.find((m) => m.id === e.target.value);
            setMatForm({
              ...matForm,
              materialId: e.target.value,
              supplier: mat?.supplier || matForm.supplier,
            });
          }}
        >
              {materials.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name} (Current: {m.stock} {m.unit})
                </option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={labelClass}>Quantity Received *</label>
              <input
                type="number"
                step="0.1"
                min="0.1"
                required
                className={inputClass}
                value={matForm.quantity}
                onChange={(e) => setMatForm({ ...matForm, quantity: e.target.value })}
              />
            </div>
            <div>
              <label className={labelClass}>Supplier / Challan</label>
              <input
                className={inputClass}
                value={matForm.supplier}
                onChange={(e) => setMatForm({ ...matForm, supplier: e.target.value })}
              />
            </div>
          </div>
          <div className="mt-2 flex justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-xl bg-blue-600 px-4 py-2 text-xs font-bold text-white shadow-sm hover:bg-blue-700"
            >
              Update Stock
            </button>
          </div>
        </form>
      </ModalFrame>
    );
  }

  if (activeModal === "markAttendance") {
    const maxRoster = workers.length || 1;
    const handleSubmit = (e) => {
      e.preventDefault();
      const total = Number(attForm.totalWorkers);
      const present = Number(attForm.presentWorkers);
      if (!Number.isFinite(total) || total < 1 || total > maxRoster) {
        return setError(`Total rostered workers must be between 1 and ${maxRoster}.`);
      }
      if (!Number.isFinite(present) || present < 0) {
        return setError("Present workers cannot be negative.");
      }
      if (present > total) {
        return setError("Present workers cannot exceed total rostered workers.");
      }
      const res = updateAttendance(attForm);
      if (res && res.ok === false) {
        return setError(res.error || "Unable to save attendance.");
      }
      onClose();
    };

    return (
      <ModalFrame
        title="Mark Workforce Attendance"
        subtitle="Update shift headcount & attendance metrics"
        icon={Users}
        iconBg="bg-violet-100 text-violet-600"
        onClose={onClose}
      >
        {error && (
          <div className="mb-3 rounded-xl bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700">
            {error}
          </div>
        )}
        <form onSubmit={handleSubmit} className="flex flex-col gap-3">
          <div>
            <label className={labelClass}>Shift</label>
            <select
              className={inputClass}
              value={attForm.shift}
              onChange={(e) => setAttForm({ ...attForm, shift: e.target.value })}
            >
              <option>Morning</option>
              <option>Afternoon</option>
              <option>Night</option>
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={labelClass}>Total Rostered Workers (max {maxRoster})</label>
              <input
                type="number"
                min="1"
                max={maxRoster}
                required
                className={inputClass}
                value={attForm.totalWorkers}
                onChange={(e) => setAttForm({ ...attForm, totalWorkers: e.target.value })}
              />
            </div>
            <div>
              <label className={labelClass}>Present On-Site</label>
              <input
                type="number"
                min="0"
                required
                className={inputClass}
                value={attForm.presentWorkers}
                onChange={(e) => setAttForm({ ...attForm, presentWorkers: e.target.value })}
              />
            </div>
          </div>
          <div className="mt-2 flex justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-xl bg-violet-600 px-4 py-2 text-xs font-bold text-white shadow-sm hover:bg-violet-700"
            >
              Save Attendance
            </button>
          </div>
        </form>
      </ModalFrame>
    );
  }

  if (activeModal === "logCuring") {
    const handleSubmit = (e) => {
      e.preventDefault();
      const hrs = Number(curingForm.durationHrs);
      if (!curingForm.element.trim()) {
        return setError("Enter the structural member cured.");
      }
      if (!Number.isFinite(hrs) || hrs < 0.5 || hrs > 24) {
        return setError("Duration must be between 0.5 and 24 hours.");
      }
      const res = logCuringActivity(curingForm);
      if (res && res.ok === false) {
        return setError(res.error || "Unable to save curing log.");
      }
      onClose();
    };

    return (
      <ModalFrame
        title="Log Curing Activity"
        subtitle="Record concrete moisture & curing inspection"
        icon={Droplets}
        iconBg="bg-emerald-100 text-emerald-600"
        onClose={onClose}
      >
        {error && (
          <div className="mb-3 rounded-xl bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700">
            {error}
          </div>
        )}
        <form onSubmit={handleSubmit} className="flex flex-col gap-3">
          {curingPours && curingPours.length > 0 ? (
            <div>
              <label className={labelClass}>Concrete Pour / Element *</label>
              <select
                className={inputClass}
                value={curingForm.pourId}
                onChange={(e) => {
                  const p = curingPours.find((item) => item.id === e.target.value);
                  setCuringForm({
                    ...curingForm,
                    pourId: e.target.value,
                    element: p?.elementName || curingForm.element,
                    method: p?.curingMethod || curingForm.method,
                  });
                }}
              >
                {curingPours.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.elementName} ({p.concreteGrade} • {p.projectName})
                  </option>
                ))}
              </select>
            </div>
          ) : (
            <div>
              <label className={labelClass}>Concrete Element *</label>
              <input
                required
                className={inputClass}
                value={curingForm.element}
                onChange={(e) => setCuringForm({ ...curingForm, element: e.target.value })}
              />
            </div>
          )}
          <div className="grid grid-cols-3 gap-2.5">
            <div>
              <label className={labelClass}>Curing Method</label>
              <select
                className={inputClass}
                value={curingForm.method}
                onChange={(e) => setCuringForm({ ...curingForm, method: e.target.value })}
              >
                <option>Ponding</option>
                <option>Continuous water spraying</option>
                <option>Wet coverings</option>
                <option>Membrane curing</option>
                <option>Other approved method</option>
              </select>
            </div>
            <div>
              <label className={labelClass}>Shift</label>
              <select
                className={inputClass}
                value={curingForm.shift}
                onChange={(e) => setCuringForm({ ...curingForm, shift: e.target.value })}
              >
                <option>Morning</option>
                <option>Midday</option>
                <option>Evening</option>
              </select>
            </div>
            <div>
              <label className={labelClass}>Cycle Duration (hrs)</label>
              <input
                type="number"
                step="0.5"
                min="0.5"
                max="24"
                className={inputClass}
                value={curingForm.durationHrs}
                onChange={(e) => setCuringForm({ ...curingForm, durationHrs: e.target.value })}
              />
            </div>
          </div>
          <div className="mt-2 flex justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white shadow-sm hover:bg-emerald-700"
            >
              Log Curing
            </button>
          </div>
        </form>
      </ModalFrame>
    );
  }

  return null;
}

export function ProjectDetailsModal({ project, onClose }) {
  const { projects, updateProject } = useBuildWise();
  const liveProject = projects.find((p) => p.id === project?.id) || project;
  const [editing, setEditing] = useState(false);
  const [editError, setEditError] = useState("");
  const [form, setForm] = useState({
    name: "",
    location: "",
    siteManager: "",
    status: "On Track",
    startDate: "",
    expectedCompletion: "",
    budgetAllocatedCr: "",
  });

  useEffect(() => {
    if (liveProject) {
      setEditing(false);
      setEditError("");
      setForm({
        name: liveProject.name || "",
        location: liveProject.location || "",
        siteManager: liveProject.siteManager || "",
        status: liveProject.status || "On Track",
        startDate: liveProject.startDate || "",
        expectedCompletion: liveProject.expectedCompletion || "",
        budgetAllocatedCr: String(liveProject.budgetAllocatedCr ?? ""),
      });
    }
  }, [liveProject?.id]);

  if (!liveProject) return null;

  const handleSave = (e) => {
    e.preventDefault();
    const res = updateProject(liveProject.id, form);
    if (!res?.ok) {
      return setEditError(res?.error || "Could not update project.");
    }
    setEditError("");
    setEditing(false);
  };

  return (
    <ModalFrame
      title={liveProject.name}
      subtitle={`Managed by ${liveProject.siteManager}`}
      icon={Building2}
      iconBg="bg-blue-100 text-[#1b3b6f]"
      onClose={onClose}
    >
      {editing ? (
        <form onSubmit={handleSave} className="flex flex-col gap-3">
          {editError && (
            <div className="rounded-xl bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700">
              {editError}
            </div>
          )}
          <div>
            <label className="mb-1 block text-xs font-bold text-slate-600">Project Name *</label>
            <input
              required
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-800 outline-none focus:border-blue-500"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold text-slate-600">
              Full Site Location (City, State, Country) *
            </label>
            <input
              required
              placeholder="e.g. Dhar, Madhya Pradesh, India"
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-800 outline-none focus:border-blue-500"
              value={form.location}
              onChange={(e) => setForm({ ...form, location: e.target.value })}
            />
            <p className="mt-1 text-[10.5px] font-medium text-slate-400">
              Updating location automatically re-synchronizes Open-Meteo weather telemetry for this project.
            </p>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-600">Site Manager</label>
              <input
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-800 outline-none focus:border-blue-500"
                value={form.siteManager}
                onChange={(e) => setForm({ ...form, siteManager: e.target.value })}
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-600">Budget (₹ Cr)</label>
              <input
                type="number"
                step="0.1"
                min="0.5"
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-800 outline-none focus:border-blue-500"
                value={form.budgetAllocatedCr}
                onChange={(e) => setForm({ ...form, budgetAllocatedCr: e.target.value })}
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-600">Start Date</label>
              <input
                type="date"
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-800 outline-none focus:border-blue-500"
                value={form.startDate}
                onChange={(e) => setForm({ ...form, startDate: e.target.value })}
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-600">Target Completion</label>
              <input
                type="date"
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-800 outline-none focus:border-blue-500"
                value={form.expectedCompletion}
                onChange={(e) => setForm({ ...form, expectedCompletion: e.target.value })}
              />
            </div>
          </div>
          <div className="mt-2 flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setEditing(false)}
              className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-xl bg-[#1b3b6f] px-4 py-2 text-xs font-bold text-white hover:bg-[#234b8e]"
            >
              Save Changes &amp; Sync Weather
            </button>
          </div>
        </form>
      ) : (
        <div className="flex flex-col gap-3">
          <div className="flex items-center justify-between rounded-2xl bg-slate-50 p-3 text-xs">
            <span className="flex items-center gap-1.5 font-semibold text-slate-600">
              <MapPin className="h-4 w-4 text-slate-400" />
              {liveProject.location}
            </span>
            <span className="font-bold text-[#1b3b6f]">
              Completion: {liveProject.expectedCompletion}
            </span>
          </div>

          <div className="grid grid-cols-3 gap-2.5 text-center">
            <div className="rounded-2xl bg-blue-50/80 p-3">
              <div className="font-display text-lg font-extrabold text-[#1b3b6f]">
                {liveProject.progress}%
              </div>
              <div className="text-[11px] font-bold text-slate-500">Actual</div>
            </div>
            <div className="rounded-2xl bg-slate-100 p-3">
              <div className="font-display text-lg font-extrabold text-slate-700">
                {liveProject.plannedProgress}%
              </div>
              <div className="text-[11px] font-bold text-slate-500">Planned</div>
            </div>
            <div className="rounded-2xl bg-emerald-50 p-3">
              <div className="font-display text-lg font-extrabold text-emerald-700">
                ₹{liveProject.budgetUtilizedCr}Cr
              </div>
              <div className="text-[11px] font-bold text-slate-500">
                of ₹{liveProject.budgetAllocatedCr}Cr
              </div>
            </div>
          </div>

          <div>
            <h4 className="mb-2 text-xs font-bold tracking-wider text-slate-400 uppercase">
              Milestone Breakdown
            </h4>
            <div className="flex flex-col gap-2">
              {liveProject.milestones.map((m) => (
                <div key={m.id} className="flex items-center justify-between text-xs">
                  <span className="flex items-center gap-1.5 font-semibold text-slate-700">
                    <CheckCircle2
                      className={`h-3.5 w-3.5 ${
                        m.status === "Completed" ? "text-emerald-500" : "text-slate-300"
                      }`}
                    />
                    {m.name}
                  </span>
                  <span className="font-bold text-slate-800">
                    {m.progress}% ({m.status})
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="mt-2 flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setEditing(true)}
              className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-[#1b3b6f] hover:bg-blue-50"
            >
              Edit Project / Location
            </button>
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl bg-[#1b3b6f] px-4 py-2 text-xs font-bold text-white hover:bg-[#234b8e]"
            >
              Done
            </button>
          </div>
        </div>
      )}
    </ModalFrame>
  );
}
