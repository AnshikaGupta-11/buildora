import React, { useEffect, useState } from "react";
import { CheckCircle2, Compass, Layers, MapPin, X } from "lucide-react";
import { useBuildWise } from "../../context/BuildWiseContext";
import { getLocalDateStr } from "../../utils/workerHelpers";

const FT_PER_M = 3.28084;

function DialogShell({ title, subtitle, icon: Icon, iconClass, onClose, children }) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
    >
      <div className="bw-glass-card relative max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-[26px] bg-white p-6 shadow-2xl">
        <div className="mb-4 flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className={`flex h-10 w-10 items-center justify-center rounded-2xl ${iconClass}`}>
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

export function SurveyEntryModal({
  open,
  initialRecord,
  defaultSurveyType = "Topographic",
  defaultProjectId,
  onClose,
}) {
  const {
    user,
    projects,
    selectedProjectId,
    benchmarks,
    surveyRecords,
    addSurveyRecord,
    updateSurveyRecord,
  } = useBuildWise();

  const isEditing = Boolean(initialRecord);

  const [form, setForm] = useState({
    id: "",
    projectId: selectedProjectId,
    surveyType: "Topographic",
    date: getLocalDateStr(),
    location: "",
    gridRef: "",
    engineer: user.name,
    length: "20",
    width: "15",
    height: "0.4",
    rl: "125.40",
    benchmarkId: benchmarks[0]?.id || "BM-001",
    unit: "m",
    accuracy: "98.8",
    status: "Verified",
    remarks: "",
  });

  const [error, setError] = useState("");

  useEffect(() => {
    setError("");
    if (initialRecord) {
      setForm({
        id: initialRecord.id,
        projectId: initialRecord.projectId,
        surveyType: initialRecord.surveyType,
        date: initialRecord.date,
        location: initialRecord.location,
        gridRef: initialRecord.gridRef,
        engineer: initialRecord.engineer,
        length: String(initialRecord.length),
        width: String(initialRecord.width),
        height: String(initialRecord.height ?? 0),
        rl: String(initialRecord.rl),
        benchmarkId: initialRecord.benchmarkId || benchmarks[0]?.id || "BM-001",
        unit: initialRecord.unit || "m",
        accuracy: String(initialRecord.accuracy ?? 98.8),
        status: initialRecord.status || "Verified",
        remarks: initialRecord.remarks || "",
      });
    } else {
      const nums = surveyRecords
        .map((r) => parseInt(String(r.id).replace(/\D/g, ""), 10))
        .filter(Number.isFinite);
      const nextNum = (nums.length ? Math.max(...nums) : 100) + 1;
      const targetProjId = defaultProjectId || selectedProjectId;
      const projBm = benchmarks.find((b) => b.projectId === targetProjId) || benchmarks[0];
      setForm({
        id: `SRV-${nextNum}`,
        projectId: targetProjId,
        surveyType: defaultSurveyType,
        date: getLocalDateStr(),
        location: "",
        gridRef: "",
        engineer: user.name,
        length: "20",
        width: "15",
        height: "0.4",
        rl: String(projBm?.rl ?? 125.4),
        benchmarkId: projBm?.id || "BM-001",
        unit: "m",
        accuracy: "98.8",
        status: "Verified",
        remarks: "",
      });
    }
  }, [open, initialRecord, defaultSurveyType, defaultProjectId, selectedProjectId, user.name]);

  if (!open) return null;

  const lengthVal = Number(form.length) || 0;
  const widthVal = Number(form.width) || 0;
  const heightVal = Number(form.height) || 0;
  const autoArea = (lengthVal * widthVal).toFixed(2);
  const autoVolume = (lengthVal * widthVal * Math.max(0, heightVal)).toFixed(2);

  const areaUnit = form.unit === "ft" ? "sq.ft" : "m²";
  const volUnit = form.unit === "ft" ? "cu.ft" : "m³";

  const inputClass =
    "mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-800 outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-200";
  const labelClass = "block text-[11px] font-bold text-slate-600";

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!form.id.trim() || !form.location.trim() || !form.gridRef.trim() || !form.engineer.trim()) {
      return setError("Survey ID, Location, Grid Reference, and Engineer are required.");
    }
    if (!isEditing && surveyRecords.some((r) => r.id.toUpperCase() === form.id.trim().toUpperCase())) {
      return setError(`Survey ID "${form.id.trim()}" already exists. Please use a unique ID.`);
    }
    if (!Number.isFinite(lengthVal) || lengthVal <= 0 || !Number.isFinite(widthVal) || widthVal <= 0) {
      return setError("Length and Width must be positive numbers.");
    }
    if (!Number.isFinite(heightVal) || heightVal < 0) {
      return setError("Height / Depth cannot be negative.");
    }
    if (!Number.isFinite(Number(form.rl))) {
      return setError("Reduced Level (RL) must be a valid number.");
    }
    const acc = Number(form.accuracy);
    if (!Number.isFinite(acc) || acc < 50 || acc > 100) {
      return setError("Accuracy must be between 50% and 100%.");
    }

    const res = isEditing
      ? updateSurveyRecord(initialRecord.id, form)
      : addSurveyRecord(form);
    if (res && res.ok === false) {
      return setError(res.error || "Unable to save survey record.");
    }
    onClose();
  };

  return (
    <DialogShell
      title={isEditing ? `Edit Survey Record (${initialRecord.id})` : "Add Survey & Measurement Entry"}
      subtitle="Automatic area (L × W) and volume (L × W × H) calculation"
      icon={Compass}
      iconClass="bg-emerald-100 text-emerald-700"
      onClose={onClose}
    >
      {error && (
        <div className="mb-3 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-bold text-rose-700">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="flex flex-col gap-3">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div>
            <label className={labelClass}>Survey ID *</label>
            <input
              required
              disabled={isEditing}
              className={`${inputClass} ${isEditing ? "bg-slate-100 text-slate-500" : ""}`}
              value={form.id}
              onChange={(e) => setForm({ ...form, id: e.target.value })}
            />
          </div>
          <div>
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
            <label className={labelClass}>Survey Type *</label>
            <select
              className={inputClass}
              value={form.surveyType}
              onChange={(e) => setForm({ ...form, surveyType: e.target.value })}
            >
              <option>Topographic</option>
              <option>Layout / Setting Out</option>
              <option>Leveling</option>
              <option>Volume / Earthwork</option>
              <option>As-Built</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div>
            <label className={labelClass}>Date *</label>
            <input
              type="date"
              required
              className={inputClass}
              value={form.date}
              onChange={(e) => setForm({ ...form, date: e.target.value })}
            />
          </div>
          <div>
            <label className={labelClass}>Site Zone / Location *</label>
            <input
              required
              placeholder="e.g. North Wing Podium"
              className={inputClass}
              value={form.location}
              onChange={(e) => setForm({ ...form, location: e.target.value })}
            />
          </div>
          <div>
            <label className={labelClass}>Grid Reference *</label>
            <input
              required
              placeholder="e.g. Grid A1-D4"
              className={inputClass}
              value={form.gridRef}
              onChange={(e) => setForm({ ...form, gridRef: e.target.value })}
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div>
            <label className={labelClass}>Length ({form.unit}) *</label>
            <input
              type="number"
              step="0.01"
              min="0.01"
              required
              className={inputClass}
              value={form.length}
              onChange={(e) => setForm({ ...form, length: e.target.value })}
            />
          </div>
          <div>
            <label className={labelClass}>Width ({form.unit}) *</label>
            <input
              type="number"
              step="0.01"
              min="0.01"
              required
              className={inputClass}
              value={form.width}
              onChange={(e) => setForm({ ...form, width: e.target.value })}
            />
          </div>
          <div>
            <label className={labelClass}>Height / Depth ({form.unit})</label>
            <input
              type="number"
              step="0.01"
              min="0"
              className={inputClass}
              value={form.height}
              onChange={(e) => setForm({ ...form, height: e.target.value })}
            />
          </div>
          <div>
            <label className={labelClass}>Unit</label>
            <select
              className={inputClass}
              value={form.unit}
              onChange={(e) => {
                const nextUnit = e.target.value;
                if (nextUnit === form.unit) return;
                const factor = nextUnit === "ft" ? FT_PER_M : 1 / FT_PER_M;
                const conv = (val) => {
                  const num = Number(val);
                  return Number.isFinite(num) && val !== ""
                    ? String(Number((num * factor).toFixed(2)))
                    : val;
                };
                setForm({
                  ...form,
                  unit: nextUnit,
                  length: conv(form.length),
                  width: conv(form.width),
                  height: conv(form.height),
                });
              }}
            >
              <option value="m">Metric (m / m² / m³)</option>
              <option value="ft">Imperial (ft / sq.ft / cu.ft)</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div>
            <label className={labelClass}>RL Elevation (m) *</label>
            <input
              type="number"
              step="0.01"
              required
              className={inputClass}
              value={form.rl}
              onChange={(e) => setForm({ ...form, rl: e.target.value })}
            />
          </div>
          <div>
            <label className={labelClass}>Benchmark</label>
            <select
              className={inputClass}
              value={form.benchmarkId}
              onChange={(e) => setForm({ ...form, benchmarkId: e.target.value })}
            >
              {benchmarks.length === 0 ? (
                <option value="">No benchmarks registered</option>
              ) : (
                benchmarks.map((bm) => (
                  <option key={bm.id} value={bm.id}>
                    {bm.id} ({Number.isFinite(Number(bm.rl)) ? Number(bm.rl).toFixed(3) : "—"} m)
                  </option>
                ))
              )}
            </select>
          </div>
          <div>
            <label className={labelClass}>Engineer *</label>
            <input
              required
              className={inputClass}
              value={form.engineer}
              onChange={(e) => setForm({ ...form, engineer: e.target.value })}
            />
          </div>
          <div>
            <label className={labelClass}>Status</label>
            <select
              className={inputClass}
              value={form.status}
              onChange={(e) => setForm({ ...form, status: e.target.value })}
            >
              <option>Verified</option>
              <option>Pending Review</option>
              <option>Flagged</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div>
            <label className={labelClass}>Accuracy (%)</label>
            <input
              type="number"
              step="0.1"
              min="50"
              max="100"
              className={inputClass}
              value={form.accuracy}
              onChange={(e) => setForm({ ...form, accuracy: e.target.value })}
            />
          </div>
          <div className="sm:col-span-2">
            <label className={labelClass}>Remarks / Field Notes</label>
            <input
              className={inputClass}
              placeholder="Instrument setup, prism constant, tolerances..."
              value={form.remarks}
              onChange={(e) => setForm({ ...form, remarks: e.target.value })}
            />
          </div>
        </div>

        {/* Live Calculation Summary Banner */}
        <div className="grid grid-cols-2 gap-3 rounded-2xl border border-emerald-200/80 bg-emerald-50/80 p-3 text-center">
          <div>
            <div className="text-[10.5px] font-bold tracking-wide text-emerald-700 uppercase">
              Calculated Area (L × W)
            </div>
            <div className="font-display text-lg font-extrabold text-emerald-950">
              {autoArea} {areaUnit}
            </div>
          </div>
          <div>
            <div className="text-[10.5px] font-bold tracking-wide text-emerald-700 uppercase">
              Calculated Volume (L × W × H)
            </div>
            <div className="font-display text-lg font-extrabold text-emerald-950">
              {autoVolume} {volUnit}
            </div>
          </div>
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
            className="rounded-xl bg-emerald-700 px-5 py-2 text-xs font-bold text-white shadow-sm hover:bg-emerald-800"
          >
            {isEditing ? "Save Changes" : "Save Survey Record"}
          </button>
        </div>
      </form>
    </DialogShell>
  );
}

export function SurveyViewModal({ record, onClose, onEdit }) {
  if (!record) return null;
  const areaUnit = record.unit === "ft" ? "sq.ft" : "m²";
  const volUnit = record.unit === "ft" ? "cu.ft" : "m³";

  return (
    <DialogShell
      title={`${record.id} — ${record.location}`}
      subtitle={`${record.projectName} • ${record.surveyType}`}
      icon={Layers}
      iconClass="bg-sky-100 text-sky-700"
      onClose={onClose}
    >
      <div className="flex flex-col gap-3 text-xs">
        <div className="grid grid-cols-2 gap-3 rounded-2xl bg-slate-50 p-3.5 sm:grid-cols-4">
          <div>
            <span className="text-[10px] font-bold text-slate-400 uppercase">Date</span>
            <div className="mt-0.5 font-bold text-slate-800">{record.date}</div>
          </div>
          <div>
            <span className="text-[10px] font-bold text-slate-400 uppercase">Grid Ref</span>
            <div className="mt-0.5 font-bold text-slate-800">{record.gridRef}</div>
          </div>
          <div>
            <span className="text-[10px] font-bold text-slate-400 uppercase">Engineer</span>
            <div className="mt-0.5 font-bold text-slate-800">{record.engineer}</div>
          </div>
          <div>
            <span className="text-[10px] font-bold text-slate-400 uppercase">Status</span>
            <div className="mt-0.5 font-bold text-emerald-700">{record.status}</div>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-2xl border border-slate-100 bg-white p-3">
            <span className="text-[10px] font-bold text-slate-400 uppercase">Dimensions</span>
            <div className="mt-1 font-bold text-slate-900">
              {record.length} × {record.width} × {record.height} {record.unit}
            </div>
          </div>
          <div className="rounded-2xl border border-emerald-100 bg-emerald-50/70 p-3">
            <span className="text-[10px] font-bold text-emerald-700 uppercase">Area</span>
            <div className="mt-1 font-display text-base font-extrabold text-emerald-950">
              {record.area.toLocaleString()} {areaUnit}
            </div>
          </div>
          <div className="rounded-2xl border border-sky-100 bg-sky-50/70 p-3">
            <span className="text-[10px] font-bold text-sky-700 uppercase">Volume</span>
            <div className="mt-1 font-display text-base font-extrabold text-sky-950">
              {record.volume.toLocaleString()} {volUnit}
            </div>
          </div>
          <div className="rounded-2xl border border-purple-100 bg-purple-50/70 p-3">
            <span className="text-[10px] font-bold text-purple-700 uppercase">RL / Datum</span>
            <div className="mt-1 font-display text-base font-extrabold text-purple-950">
              {Number.isFinite(Number(record.rl)) ? `${Number(record.rl).toFixed(2)} m` : "—"}
            </div>
            <div className="text-[10px] font-semibold text-purple-600">{record.benchmarkId || "—"}</div>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-100 bg-slate-50/80 p-3">
          <span className="text-[10px] font-bold text-slate-400 uppercase">Remarks</span>
          <p className="mt-1 text-slate-700">{record.remarks || "No remarks recorded."}</p>
        </div>

        <div className="mt-1 flex justify-end gap-2">
          <button
            type="button"
            onClick={() => {
              onClose();
              onEdit(record);
            }}
            className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2 text-xs font-bold text-emerald-800 hover:bg-emerald-100"
          >
            Edit Record
          </button>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl bg-[#0d3b2e] px-4 py-2 text-xs font-bold text-white hover:bg-emerald-900"
          >
            Close
          </button>
        </div>
      </div>
    </DialogShell>
  );
}

export function BenchmarkModal({ open, initialBenchmark, defaultProjectId, onClose }) {
  const { projects, selectedProjectId, benchmarks, addBenchmark, updateBenchmark } = useBuildWise();
  const isEditing = Boolean(initialBenchmark);

  const [form, setForm] = useState({
    id: "",
    projectId: selectedProjectId,
    location: "",
    rl: "125.000",
    lastVerified: new Date().toISOString().slice(0, 10),
    status: "Verified",
    notes: "",
  });
  const [error, setError] = useState("");

  useEffect(() => {
    setError("");
    if (initialBenchmark) {
      setForm({
        id: initialBenchmark.id,
        projectId: initialBenchmark.projectId,
        location: initialBenchmark.location,
        rl: String(initialBenchmark.rl),
        lastVerified: initialBenchmark.lastVerified,
        status: initialBenchmark.status,
        notes: initialBenchmark.notes || "",
      });
    } else {
      const nums = benchmarks
        .map((b) => parseInt(String(b.id).replace(/\D/g, ""), 10))
        .filter(Number.isFinite);
      const nextNum = String((nums.length ? Math.max(...nums) : 0) + 1).padStart(3, "0");
      setForm({
        id: `BM-${nextNum}`,
        projectId: defaultProjectId || selectedProjectId,
        location: "",
        rl: "125.000",
        lastVerified: new Date().toISOString().slice(0, 10),
        status: "Verified",
        notes: "",
      });
    }
  }, [open, initialBenchmark, defaultProjectId, selectedProjectId, benchmarks]);

  if (!open) return null;

  const inputClass =
    "mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-800 outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-200";
  const labelClass = "block text-[11px] font-bold text-slate-600";

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!form.id.trim() || !form.location.trim()) {
      return setError("Benchmark ID and Location are required.");
    }
    if (!isEditing && benchmarks.some((b) => b.id.toUpperCase() === form.id.trim().toUpperCase())) {
      return setError(`Benchmark "${form.id.trim()}" already exists.`);
    }
    if (!Number.isFinite(Number(form.rl))) {
      return setError("Elevation (RL) must be a valid number.");
    }
    const res = isEditing
      ? updateBenchmark(initialBenchmark.id, form)
      : addBenchmark(form);
    if (res && res.ok === false) {
      return setError(res.error || "Unable to save benchmark.");
    }
    onClose();
  };

  return (
    <DialogShell
      title={isEditing ? `Edit Benchmark ${initialBenchmark.id}` : "Add New Survey Benchmark"}
      subtitle="Manage GTS & Temporary Site Benchmarks (TBM)"
      icon={MapPin}
      iconClass="bg-emerald-100 text-emerald-700"
      onClose={onClose}
    >
      {error && (
        <div className="mb-3 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-bold text-rose-700">
          {error}
        </div>
      )}
      <form onSubmit={handleSubmit} className="flex flex-col gap-3">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label className={labelClass}>Benchmark ID *</label>
            <input
              required
              disabled={isEditing}
              className={`${inputClass} ${isEditing ? "bg-slate-100 text-slate-500" : ""}`}
              value={form.id}
              onChange={(e) => setForm({ ...form, id: e.target.value })}
            />
          </div>
          <div>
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
        </div>

        <div>
          <label className={labelClass}>Physical Location *</label>
          <input
            required
            placeholder="e.g. Main Gate North Concrete Pillar"
            className={inputClass}
            value={form.location}
            onChange={(e) => setForm({ ...form, location: e.target.value })}
          />
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div>
            <label className={labelClass}>Elevation RL (m) *</label>
            <input
              type="number"
              step="0.001"
              required
              className={inputClass}
              value={form.rl}
              onChange={(e) => setForm({ ...form, rl: e.target.value })}
            />
          </div>
          <div>
            <label className={labelClass}>Last Verified Date</label>
            <input
              type="date"
              required
              className={inputClass}
              value={form.lastVerified}
              onChange={(e) => setForm({ ...form, lastVerified: e.target.value })}
            />
          </div>
          <div>
            <label className={labelClass}>Verification Status</label>
            <select
              className={inputClass}
              value={form.status}
              onChange={(e) => setForm({ ...form, status: e.target.value })}
            >
              <option value="Verified">Verified</option>
              <option value="Pending Verification">Pending Verification</option>
            </select>
          </div>
        </div>

        <div>
          <label className={labelClass}>Notes</label>
          <input
            className={inputClass}
            placeholder="Transfer method, instrument used..."
            value={form.notes}
            onChange={(e) => setForm({ ...form, notes: e.target.value })}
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
            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-700 px-5 py-2 text-xs font-bold text-white shadow-sm hover:bg-emerald-800"
          >
            <CheckCircle2 className="h-3.5 w-3.5" />
            {isEditing ? "Update Benchmark" : "Save Benchmark"}
          </button>
        </div>
      </form>
    </DialogShell>
  );
}
