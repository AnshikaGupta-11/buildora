import React, { useEffect, useState } from "react";
import {
  AlertTriangle,
  ArrowDownLeft,
  ArrowUpRight,
  Building2,
  CalendarClock,
  CheckCircle2,
  ClipboardList,
  Flame,
  Package,
  RotateCcw,
  ShoppingCart,
  Truck,
  X,
} from "lucide-react";
import {
  MATERIAL_CATEGORIES,
  MATERIAL_UNITS,
  PLANNED_ACTIVITIES,
  PURCHASE_ORDER_STATUSES,
} from "../../data/buildwiseData";
import { useBuildWise } from "../../context/BuildWiseContext";
import {
  formatINR,
  getMaterialStockStatus,
  getMaterialTotalValue,
  getPlanAvailability,
  getRecommendedReorderQty,
} from "../../utils/materialHelpers";

const inputClass =
  "mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-800 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100";
const labelClass = "block text-xs font-bold text-slate-600";

function ModalShell({ title, subtitle, icon: Icon, iconClass, maxWidth = "max-w-xl", onClose, children }) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
    >
      <div className={`bw-glass-card relative max-h-[92vh] w-full ${maxWidth} overflow-y-auto rounded-[24px] bg-white p-6 shadow-2xl`}>
        <div className="mb-4 flex items-start justify-between gap-3 border-b border-slate-100 pb-3">
          <div className="flex items-center gap-3">
            <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl ${iconClass}`}>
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

export function MaterialFormModal({ open, editingMaterial, defaultProjectId, onClose }) {
  const { projects, suppliers, selectedProjectId, addMaterialItem, updateMaterialItem } = useBuildWise();
  const [error, setError] = useState("");
  const [form, setForm] = useState({
    name: "",
    category: MATERIAL_CATEGORIES[0],
    description: "",
    unit: MATERIAL_UNITS[0],
    stock: "0",
    minThreshold: "20",
    maxCapacity: "200",
    unitPrice: "0",
    supplierId: suppliers[0]?.id || "",
    storageLocation: "Main Site Yard",
    projectId: defaultProjectId && defaultProjectId !== "ALL" ? defaultProjectId : selectedProjectId,
  });

  useEffect(() => {
    if (!open) return;
    setError("");
    if (editingMaterial) {
      setForm({
        name: editingMaterial.name || "",
        category: editingMaterial.category || MATERIAL_CATEGORIES[0],
        description: editingMaterial.description || "",
        unit: editingMaterial.unit || MATERIAL_UNITS[0],
        stock: String(editingMaterial.stock ?? 0),
        minThreshold: String(editingMaterial.minThreshold ?? 0),
        maxCapacity: String(editingMaterial.maxCapacity ?? 100),
        unitPrice: String(editingMaterial.unitPrice ?? 0),
        supplierId: editingMaterial.supplierId || "",
        storageLocation: editingMaterial.storageLocation || "Main Site Yard",
        projectId: editingMaterial.projectId || selectedProjectId,
      });
    } else {
      setForm({
        name: "",
        category: MATERIAL_CATEGORIES[0],
        description: "",
        unit: MATERIAL_UNITS[0],
        stock: "50",
        minThreshold: "25",
        maxCapacity: "250",
        unitPrice: "350",
        supplierId: suppliers[0]?.id || "",
        storageLocation: "Covered Shed A-1",
        projectId: defaultProjectId && defaultProjectId !== "ALL" ? defaultProjectId : selectedProjectId,
      });
    }
  }, [open, editingMaterial, defaultProjectId, selectedProjectId, suppliers]);

  if (!open) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    const stock = Number(form.stock);
    const min = Number(form.minThreshold);
    const max = Number(form.maxCapacity);
    const price = Number(form.unitPrice);

    if (!form.name.trim()) return setError("Material name is required.");
    if (!Number.isFinite(stock) || stock < 0) return setError("Available quantity cannot be negative.");
    if (!Number.isFinite(min) || min < 0) return setError("Minimum stock level cannot be negative.");
    if (!Number.isFinite(max) || max <= 0) return setError("Maximum stock level must be greater than zero.");
    if (max < min) return setError("Maximum stock level must be at least equal to minimum stock level.");
    if (!Number.isFinite(price) || price < 0) return setError("Unit purchase price cannot be negative.");

    if (editingMaterial) {
      updateMaterialItem(editingMaterial.id, {
        ...form,
        stock,
        minThreshold: min,
        maxCapacity: max,
        unitPrice: price,
      });
    } else {
      const res = addMaterialItem({
        ...form,
        stock,
        minThreshold: min,
        maxCapacity: max,
        unitPrice: price,
      });
      if (res && res.ok === false) {
        return setError(res.error || "Unable to add material item.");
      }
    }
    onClose();
  };

  const previewVal = Math.max(0, Number(form.stock || 0)) * Math.max(0, Number(form.unitPrice || 0));

  return (
    <ModalShell
      title={editingMaterial ? `Edit Material · ${editingMaterial.id}` : "Add New Material"}
      subtitle={editingMaterial ? "Update inventory parameters, thresholds & pricing" : "Register a new construction material into BUILDORA"}
      icon={Package}
      iconClass="bg-blue-100 text-[#1b3b6f]"
      onClose={onClose}
    >
      {error && <div className="mb-3 rounded-xl bg-rose-50 px-3 py-2 text-xs font-bold text-rose-700">{error}</div>}
      <form onSubmit={handleSubmit} className="flex flex-col gap-3">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label className={labelClass}>Material Name *</label>
            <input
              required
              className={inputClass}
              placeholder="e.g. OPC 53 Grade Cement"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
            />
          </div>
          <div>
            <label className={labelClass}>Material Category *</label>
            <select
              className={inputClass}
              value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value })}
            >
              {MATERIAL_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>{cat}</option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label className={labelClass}>Description</label>
          <input
            className={inputClass}
            placeholder="Grade, dimension, or specification notes..."
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
          />
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div>
            <label className={labelClass}>Unit *</label>
            <select
              className={inputClass}
              value={form.unit}
              onChange={(e) => setForm({ ...form, unit: e.target.value })}
            >
              {MATERIAL_UNITS.map((u) => (
                <option key={u} value={u}>{u}</option>
              ))}
            </select>
          </div>
          <div>
            <label className={labelClass}>Available Qty *</label>
            <input
              type="number"
              step="0.01"
              min="0"
              required
              className={inputClass}
              value={form.stock}
              onChange={(e) => setForm({ ...form, stock: e.target.value })}
            />
          </div>
          <div>
            <label className={labelClass}>Min Level *</label>
            <input
              type="number"
              step="0.01"
              min="0"
              required
              className={inputClass}
              value={form.minThreshold}
              onChange={(e) => setForm({ ...form, minThreshold: e.target.value })}
            />
          </div>
          <div>
            <label className={labelClass}>Max Level *</label>
            <input
              type="number"
              step="0.01"
              min="1"
              required
              className={inputClass}
              value={form.maxCapacity}
              onChange={(e) => setForm({ ...form, maxCapacity: e.target.value })}
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div>
            <label className={labelClass}>Unit Purchase Price (₹) *</label>
            <input
              type="number"
              step="0.01"
              min="0"
              required
              className={inputClass}
              value={form.unitPrice}
              onChange={(e) => setForm({ ...form, unitPrice: e.target.value })}
            />
          </div>
          <div>
            <label className={labelClass}>Supplier</label>
            <select
              className={inputClass}
              value={form.supplierId}
              onChange={(e) => setForm({ ...form, supplierId: e.target.value })}
            >
              {form.supplierId && !suppliers.some((s) => s.id === form.supplierId) && (
                <option value={form.supplierId}>
                  {editingMaterial?.supplier || form.supplierId} (Archived)
                </option>
              )}
              {suppliers.map((s) => (
                <option key={s.id} value={s.id}>{s.companyName}</option>
              ))}
            </select>
          </div>
          <div>
            <label className={labelClass}>Project Association *</label>
            <select
              className={inputClass}
              value={form.projectId}
              onChange={(e) => setForm({ ...form, projectId: e.target.value })}
            >
              {projects.map((p) => (
                <option key={p.id} value={p.id}>{p.name}</option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label className={labelClass}>Storage Location</label>
            <input
              className={inputClass}
              placeholder="e.g. Covered Shed A-1"
              value={form.storageLocation}
              onChange={(e) => setForm({ ...form, storageLocation: e.target.value })}
            />
          </div>
          <div className="flex items-end">
            <div className="flex w-full items-center justify-between rounded-xl bg-blue-50/90 px-3.5 py-2.5 text-xs">
              <span className="font-semibold text-slate-600">Total Stock Value:</span>
              <span className="font-display text-sm font-extrabold text-[#1b3b6f]">{formatINR(previewVal)}</span>
            </div>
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
            {editingMaterial ? "Save Changes" : "Add Material"}
          </button>
        </div>
      </form>
    </ModalShell>
  );
}

export function MaterialDetailModal({ material, onClose, onEdit, onInward, onOutward, onReorder }) {
  const { materialTransactions } = useBuildWise();
  if (!material) return null;

  const status = getMaterialStockStatus(material);
  const totalValue = getMaterialTotalValue(material);
  const reorderQty = getRecommendedReorderQty(material);
  const pct = Math.min(100, Math.round((material.stock / Math.max(1, material.maxCapacity)) * 100));
  const relatedTxns = materialTransactions.filter((t) => t.materialId === material.id).slice(0, 5);

  const badgeStyle =
    status.tone === "rose"
      ? "bg-rose-100 text-rose-700"
      : status.tone === "amber"
      ? "bg-amber-100 text-amber-700"
      : "bg-emerald-100 text-emerald-700";

  return (
    <ModalShell
      title={material.name}
      subtitle={`${material.id} • ${material.category} • ${material.projectName}`}
      icon={Package}
      iconClass="bg-blue-100 text-[#1b3b6f]"
      maxWidth="max-w-2xl"
      onClose={onClose}
    >
      <div className="flex flex-col gap-4">
        {material.description && (
          <p className="rounded-xl bg-slate-50 px-3.5 py-2.5 text-xs font-medium text-slate-600">
            {material.description}
          </p>
        )}

        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
          <div className="rounded-2xl bg-blue-50/75 p-3">
            <div className="text-[11px] font-bold text-slate-500">Available Qty</div>
            <div className="font-display mt-0.5 text-lg font-extrabold text-slate-900">
              {material.stock.toLocaleString()} {material.unit}
            </div>
          </div>
          <div className="rounded-2xl bg-slate-50 p-3">
            <div className="text-[11px] font-bold text-slate-500">Min / Max Level</div>
            <div className="font-display mt-0.5 text-sm font-extrabold text-slate-800">
              {material.minThreshold} / {material.maxCapacity} {material.unit}
            </div>
          </div>
          <div className="rounded-2xl bg-emerald-50/75 p-3">
            <div className="text-[11px] font-bold text-slate-500">Unit Price</div>
            <div className="font-display mt-0.5 text-lg font-extrabold text-emerald-800">
              {formatINR(material.unitPrice)}
            </div>
          </div>
          <div className="rounded-2xl bg-indigo-50/75 p-3">
            <div className="text-[11px] font-bold text-slate-500">Total Stock Value</div>
            <div className="font-display mt-0.5 text-lg font-extrabold text-indigo-900">
              {formatINR(totalValue)}
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-100 bg-slate-50/70 p-3.5">
          <div className="mb-1.5 flex items-center justify-between text-xs">
            <span className="font-bold text-slate-700">Yard Capacity ({pct}%)</span>
            <span className={`rounded-lg px-2.5 py-0.5 text-[11px] font-bold ${badgeStyle}`}>
              {status.label}
            </span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200">
            <div
              className={`h-full rounded-full ${
                status.tone === "rose"
                  ? "bg-rose-500"
                  : status.tone === "amber"
                  ? "bg-amber-500"
                  : "bg-blue-600"
              }`}
              style={{ width: `${pct}%` }}
            />
          </div>
          <div className="mt-2.5 grid grid-cols-1 gap-1.5 text-xs text-slate-600 sm:grid-cols-3">
            <div><strong>Supplier:</strong> {material.supplier}</div>
            <div><strong>Location:</strong> {material.storageLocation}</div>
            <div><strong>Last Updated:</strong> {material.lastUpdated}</div>
          </div>
        </div>

        <div>
          <h4 className="mb-2 text-xs font-bold tracking-wider text-slate-400 uppercase">
            Recent Stock Movements ({relatedTxns.length})
          </h4>
          {relatedTxns.length === 0 ? (
            <div className="rounded-xl bg-slate-50 p-3 text-center text-xs text-slate-500">
              No inward/outward transactions recorded yet for this item.
            </div>
          ) : (
            <div className="flex flex-col gap-1.5">
              {relatedTxns.map((txn) => (
                <div
                  key={txn.id}
                  className="flex items-center justify-between rounded-xl border border-slate-100 bg-white px-3 py-2 text-xs"
                >
                  <div className="flex items-center gap-2">
                    <span
                      className={`rounded-md px-2 py-0.5 text-[10px] font-bold ${
                        txn.type === "Inward"
                          ? "bg-emerald-100 text-emerald-700"
                          : txn.type === "Outward"
                          ? "bg-amber-100 text-amber-700"
                          : "bg-sky-100 text-sky-700"
                      }`}
                    >
                      {txn.type}
                    </span>
                    <span className="font-bold text-slate-800">
                      {txn.type === "Outward" ? "-" : "+"}
                      {txn.quantity} {txn.unit}
                    </span>
                    <span className="text-slate-500">
                      {txn.type === "Inward"
                        ? `from ${txn.supplier}`
                        : txn.type === "Outward"
                        ? `to ${txn.issuedTo}`
                        : `by ${txn.returnedBy}`}
                    </span>
                  </div>
                  <span className="text-[11px] font-medium text-slate-400">{txn.date}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => { onClose(); onInward(material); }}
              className="inline-flex items-center gap-1 rounded-xl bg-emerald-600 px-3 py-2 text-xs font-bold text-white hover:bg-emerald-700"
            >
              <ArrowDownLeft className="h-3.5 w-3.5" /> Record Inward
            </button>
            <button
              type="button"
              onClick={() => { onClose(); onOutward(material); }}
              disabled={material.stock <= 0}
              className="inline-flex items-center gap-1 rounded-xl bg-amber-600 px-3 py-2 text-xs font-bold text-white hover:bg-amber-700 disabled:opacity-50"
            >
              <ArrowUpRight className="h-3.5 w-3.5" /> Issue Outward
            </button>
            {status.level > 0 && (
              <button
                type="button"
                onClick={() => { onClose(); onReorder(material, reorderQty); }}
                className="inline-flex items-center gap-1 rounded-xl bg-orange-500 px-3 py-2 text-xs font-bold text-white hover:bg-orange-600"
              >
                <ShoppingCart className="h-3.5 w-3.5" /> Reorder ({reorderQty} {material.unit})
              </button>
            )}
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => { onClose(); onEdit(material); }}
              className="rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-bold text-[#1b3b6f] hover:bg-blue-50"
            >
              Edit Material
            </button>
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-bold text-slate-600 hover:bg-slate-50"
            >
              Close
            </button>
          </div>
        </div>
      </div>
    </ModalShell>
  );
}

export function StockMovementModal({
  open,
  mode,
  preselectedMaterial,
  defaultProjectId,
  onClose,
}) {
  const {
    user,
    materials,
    suppliers,
    projects,
    purchaseOrders,
    selectedProjectId,
    recordStockInward,
    recordStockOutward,
    recordMaterialReturn,
  } = useBuildWise();

  const [activeMode, setActiveMode] = useState(mode || "Inward");
  const [error, setError] = useState("");
  const todayStr = new Date().toISOString().slice(0, 10);

  const [form, setForm] = useState({
    materialId: materials[0]?.id || "",
    projectId: defaultProjectId && defaultProjectId !== "ALL" ? defaultProjectId : selectedProjectId,
    supplierId: suppliers[0]?.id || "",
    poNumber: "",
    invoiceNumber: "",
    quantity: "",
    unitPrice: "",
    date: todayStr,
    receivedBy: user.name,
    issuedTo: "",
    responsibleEngineer: user.name,
    purpose: "",
    returnedBy: user.name,
    returnCondition: "Good / Reusable",
    remarks: "",
  });

  useEffect(() => {
    if (!open) return;
    setError("");
    const mMode = mode || "Inward";
    setActiveMode(mMode);
    const mat = preselectedMaterial || materials[0];
    setForm({
      materialId: mat?.id || "",
      projectId:
        defaultProjectId && defaultProjectId !== "ALL"
          ? defaultProjectId
          : mat?.projectId || selectedProjectId,
      supplierId: mat?.supplierId || suppliers[0]?.id || "",
      poNumber: "",
      invoiceNumber: "",
      quantity: "",
      unitPrice: mat?.unitPrice !== undefined ? String(mat.unitPrice) : "",
      date: new Date().toISOString().slice(0, 10),
      receivedBy: user.name,
      issuedTo: "",
      responsibleEngineer: user.name,
      purpose: "",
      returnedBy: user.name,
      returnCondition: "Good / Reusable",
      remarks: "",
    });
  }, [open, mode, preselectedMaterial, defaultProjectId, selectedProjectId, materials, suppliers, user.name]);

  if (!open) return null;

  const selectedMat = materials.find((m) => m.id === form.materialId) || materials[0];
  const openPOsForMat = purchaseOrders.filter(
    (po) => po.materialId === form.materialId && po.status !== "Completed" && po.status !== "Cancelled"
  );
  const autoTotal = (Number(form.quantity || 0) * Number(form.unitPrice || 0)).toFixed(2);

  const handleMaterialChange = (newId) => {
    const mat = materials.find((m) => m.id === newId);
    setForm((prev) => ({
      ...prev,
      materialId: newId,
      supplierId: mat?.supplierId || prev.supplierId,
      unitPrice: mat ? String(mat.unitPrice) : prev.unitPrice,
      projectId: mat?.projectId || prev.projectId,
    }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    setError("");
    const qty = Number(form.quantity);
    if (!Number.isFinite(qty) || qty <= 0) {
      return setError("Quantity must be greater than zero.");
    }

    if (activeMode === "Inward") {
      if (!form.invoiceNumber.trim() || !form.receivedBy.trim()) {
        return setError("Invoice number and Received By are required.");
      }
      const res = recordStockInward({
        materialId: form.materialId,
        supplierId: form.supplierId,
        poNumber: form.poNumber,
        invoiceNumber: form.invoiceNumber,
        quantity: qty,
        unitPrice: form.unitPrice,
        deliveryDate: form.date,
        receivedBy: form.receivedBy,
        projectId: form.projectId,
        remarks: form.remarks,
      });
      if (!res.ok) return setError(res.error);
      onClose();
    } else if (activeMode === "Outward") {
      if (!form.issuedTo.trim() || !form.responsibleEngineer.trim() || !form.purpose.trim()) {
        return setError("Issued To, Responsible Engineer, and Purpose are required.");
      }
      const res = recordStockOutward({
        materialId: form.materialId,
        projectId: form.projectId,
        quantity: qty,
        issueDate: form.date,
        issuedTo: form.issuedTo,
        responsibleEngineer: form.responsibleEngineer,
        purpose: form.purpose,
        remarks: form.remarks,
      });
      if (!res.ok) return setError(res.error);
      onClose();
    } else {
      if (!form.returnedBy.trim()) {
        return setError("Returned By is required.");
      }
      const res = recordMaterialReturn({
        materialId: form.materialId,
        projectId: form.projectId,
        quantity: qty,
        returnDate: form.date,
        returnedBy: form.returnedBy,
        returnCondition: form.returnCondition,
        remarks: form.remarks,
      });
      if (!res.ok) return setError(res.error);
      onClose();
    }
  };

  const modeMeta = {
    Inward: { title: "Record Stock Inward", icon: ArrowDownLeft, cls: "bg-emerald-100 text-emerald-700", btn: "bg-emerald-600 hover:bg-emerald-700" },
    Outward: { title: "Issue Stock Outward", icon: ArrowUpRight, cls: "bg-amber-100 text-amber-700", btn: "bg-amber-600 hover:bg-amber-700" },
    Return: { title: "Record Material Return", icon: RotateCcw, cls: "bg-sky-100 text-sky-700", btn: "bg-sky-600 hover:bg-sky-700" },
  }[activeMode];

  return (
    <ModalShell
      title={modeMeta.title}
      subtitle="Inventory updates immediately and logs an auditable transaction"
      icon={modeMeta.icon}
      iconClass={modeMeta.cls}
      onClose={onClose}
    >
      <div className="mb-3 flex gap-1.5 rounded-xl bg-slate-100 p-1">
        {["Inward", "Outward", "Return"].map((m) => (
          <button
            key={m}
            type="button"
            onClick={() => { setActiveMode(m); setError(""); }}
            className={`flex-1 rounded-lg py-1.5 text-xs font-bold transition ${
              activeMode === m ? "bg-white text-[#1b3b6f] shadow-xs" : "text-slate-600 hover:text-slate-900"
            }`}
          >
            {m === "Inward" ? "Stock Inward (+)" : m === "Outward" ? "Stock Outward (-)" : "Return (+)"}
          </button>
        ))}
      </div>

      {error && <div className="mb-3 rounded-xl bg-rose-50 px-3 py-2 text-xs font-bold text-rose-700">{error}</div>}

      <form onSubmit={handleSubmit} className="flex flex-col gap-3">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label className={labelClass}>Material *</label>
            <select
              className={inputClass}
              value={form.materialId}
              onChange={(e) => handleMaterialChange(e.target.value)}
            >
              {materials.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name} ({m.stock} {m.unit})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className={labelClass}>Project *</label>
            <select
              className={inputClass}
              value={form.projectId}
              onChange={(e) => setForm({ ...form, projectId: e.target.value })}
            >
              {projects.map((p) => (
                <option key={p.id} value={p.id}>{p.name}</option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex items-center justify-between rounded-xl bg-slate-50 px-3.5 py-2 text-xs">
          <span className="font-semibold text-slate-600">Current Yard Stock:</span>
          <span className="font-bold text-slate-900">
            {selectedMat?.stock ?? 0} {selectedMat?.unit} (Min: {selectedMat?.minThreshold} {selectedMat?.unit})
          </span>
        </div>

        {activeMode === "Inward" && (
          <>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div>
                <label className={labelClass}>Supplier *</label>
                <select
                  className={inputClass}
                  value={form.supplierId}
                  onChange={(e) => setForm({ ...form, supplierId: e.target.value })}
                >
                  {suppliers.map((s) => (
                    <option key={s.id} value={s.id}>{s.companyName}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className={labelClass}>Purchase Order No.</label>
                <input
                  list="open-po-list"
                  className={inputClass}
                  placeholder="Optional or select PO"
                  value={form.poNumber}
                  onChange={(e) => setForm({ ...form, poNumber: e.target.value })}
                />
                <datalist id="open-po-list">
                  {openPOsForMat.map((po) => (
                    <option key={po.id} value={po.id} />
                  ))}
                </datalist>
              </div>
              <div>
                <label className={labelClass}>Invoice / Challan No. *</label>
                <input
                  required
                  className={inputClass}
                  placeholder="e.g. INV-2026-441"
                  value={form.invoiceNumber}
                  onChange={(e) => setForm({ ...form, invoiceNumber: e.target.value })}
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              <div>
                <label className={labelClass}>Received Qty ({selectedMat?.unit}) *</label>
                <input
                  type="number"
                  step="0.01"
                  min="0.01"
                  required
                  className={inputClass}
                  value={form.quantity}
                  onChange={(e) => setForm({ ...form, quantity: e.target.value })}
                />
              </div>
              <div>
                <label className={labelClass}>Unit Price (₹) *</label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  required
                  className={inputClass}
                  value={form.unitPrice}
                  onChange={(e) => setForm({ ...form, unitPrice: e.target.value })}
                />
              </div>
              <div>
                <label className={labelClass}>Delivery Date *</label>
                <input
                  type="date"
                  required
                  className={inputClass}
                  value={form.date}
                  onChange={(e) => setForm({ ...form, date: e.target.value })}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className={labelClass}>Received By *</label>
                <input
                  required
                  className={inputClass}
                  value={form.receivedBy}
                  onChange={(e) => setForm({ ...form, receivedBy: e.target.value })}
                />
              </div>
              <div className="flex items-end">
                <div className="flex w-full items-center justify-between rounded-xl bg-emerald-50 px-3.5 py-2.5 text-xs">
                  <span className="font-semibold text-emerald-800">Total Amount:</span>
                  <span className="font-display text-sm font-extrabold text-emerald-900">
                    {formatINR(autoTotal)}
                  </span>
                </div>
              </div>
            </div>
          </>
        )}

        {activeMode === "Outward" && (
          <>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className={labelClass}>Issue Qty ({selectedMat?.unit}) *</label>
                <input
                  type="number"
                  step="0.01"
                  min="0.01"
                  max={selectedMat?.stock || undefined}
                  required
                  className={inputClass}
                  placeholder={`Max ${selectedMat?.stock ?? 0}`}
                  value={form.quantity}
                  onChange={(e) => setForm({ ...form, quantity: e.target.value })}
                />
              </div>
              <div>
                <label className={labelClass}>Issue Date *</label>
                <input
                  type="date"
                  required
                  className={inputClass}
                  value={form.date}
                  onChange={(e) => setForm({ ...form, date: e.target.value })}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className={labelClass}>Issued To (Crew / Zone) *</label>
                <input
                  required
                  className={inputClass}
                  placeholder="e.g. Masonry Crew B / 2nd Floor"
                  value={form.issuedTo}
                  onChange={(e) => setForm({ ...form, issuedTo: e.target.value })}
                />
              </div>
              <div>
                <label className={labelClass}>Responsible Engineer *</label>
                <input
                  required
                  className={inputClass}
                  value={form.responsibleEngineer}
                  onChange={(e) => setForm({ ...form, responsibleEngineer: e.target.value })}
                />
              </div>
            </div>

            <div>
              <label className={labelClass}>Purpose *</label>
              <input
                required
                className={inputClass}
                placeholder="e.g. Slab concreting at Grid A1-D4"
                value={form.purpose}
                onChange={(e) => setForm({ ...form, purpose: e.target.value })}
              />
            </div>
          </>
        )}

        {activeMode === "Return" && (
          <>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div>
                <label className={labelClass}>Returned Qty ({selectedMat?.unit}) *</label>
                <input
                  type="number"
                  step="0.01"
                  min="0.01"
                  required
                  className={inputClass}
                  value={form.quantity}
                  onChange={(e) => setForm({ ...form, quantity: e.target.value })}
                />
              </div>
              <div>
                <label className={labelClass}>Return Date *</label>
                <input
                  type="date"
                  required
                  className={inputClass}
                  value={form.date}
                  onChange={(e) => setForm({ ...form, date: e.target.value })}
                />
              </div>
              <div>
                <label className={labelClass}>Condition</label>
                <select
                  className={inputClass}
                  value={form.returnCondition}
                  onChange={(e) => setForm({ ...form, returnCondition: e.target.value })}
                >
                  <option>Good / Reusable</option>
                  <option>Partial / Repackaged</option>
                  <option>Inspect Before Reuse</option>
                </select>
              </div>
            </div>
            <div>
              <label className={labelClass}>Returned By *</label>
              <input
                required
                className={inputClass}
                value={form.returnedBy}
                onChange={(e) => setForm({ ...form, returnedBy: e.target.value })}
              />
            </div>
          </>
        )}

        <div>
          <label className={labelClass}>Remarks</label>
          <input
            className={inputClass}
            placeholder="Delivery slip, quality check, or site notes..."
            value={form.remarks}
            onChange={(e) => setForm({ ...form, remarks: e.target.value })}
          />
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
            className={`rounded-xl px-4 py-2 text-xs font-bold text-white shadow-sm ${modeMeta.btn}`}
          >
            Save {activeMode}
          </button>
        </div>
      </form>
    </ModalShell>
  );
}

export function PurchaseOrderModal({ open, editingPO, prefill, onClose }) {
  const { materials, suppliers, projects, selectedProjectId, createPurchaseOrder, updatePurchaseOrder } =
    useBuildWise();
  const [error, setError] = useState("");
  const [form, setForm] = useState({
    materialId: materials[0]?.id || "",
    supplierId: suppliers[0]?.id || "",
    projectId: selectedProjectId,
    orderedQty: "100",
    unitPrice: "0",
    expectedDate: new Date().toISOString().slice(0, 10),
    status: "Pending",
    notes: "",
  });

  useEffect(() => {
    if (!open) return;
    setError("");
    if (editingPO) {
      setForm({
        materialId: editingPO.materialId,
        supplierId: editingPO.supplierId || "",
        projectId: editingPO.projectId,
        orderedQty: String(editingPO.orderedQty),
        unitPrice: String(editingPO.unitPrice),
        expectedDate: editingPO.expectedDate,
        status: editingPO.status,
        notes: editingPO.notes || "",
      });
    } else {
      const mat = prefill?.material || materials[0];
      setForm({
        materialId: mat?.id || "",
        supplierId: mat?.supplierId || suppliers[0]?.id || "",
        projectId: prefill?.projectId || mat?.projectId || selectedProjectId,
        orderedQty: String(prefill?.qty || getRecommendedReorderQty(mat) || 50),
        unitPrice: String(mat?.unitPrice ?? 0),
        expectedDate: new Date(Date.now() + 3 * 86400000).toISOString().slice(0, 10),
        status: "Pending",
        notes: prefill?.notes || "",
      });
    }
  }, [open, editingPO, prefill, materials, suppliers, selectedProjectId]);

  if (!open) return null;

  const selectedMat = materials.find((m) => m.id === form.materialId);
  const totalAmount = Number(form.orderedQty || 0) * Number(form.unitPrice || 0);

  const handleMaterialChange = (id) => {
    const mat = materials.find((m) => m.id === id);
    setForm((prev) => ({
      ...prev,
      materialId: id,
      supplierId: mat?.supplierId || prev.supplierId,
      unitPrice: mat ? String(mat.unitPrice) : prev.unitPrice,
      projectId: mat?.projectId || prev.projectId,
    }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const qty = Number(form.orderedQty);
    const price = Number(form.unitPrice);
    if (!Number.isFinite(qty) || qty <= 0) return setError("Order quantity must be greater than zero.");
    if (!Number.isFinite(price) || price < 0) return setError("Unit price cannot be negative.");

    if (editingPO) {
      const res = updatePurchaseOrder(editingPO.id, { ...form, orderedQty: qty, unitPrice: price });
      if (res && res.ok === false) {
        return setError(res.error || "Unable to update purchase order.");
      }
    } else {
      createPurchaseOrder({ ...form, orderedQty: qty, unitPrice: price });
    }
    onClose();
  };

  return (
    <ModalShell
      title={editingPO ? `Edit Purchase Order · ${editingPO.id}` : "Create Purchase Order"}
      subtitle="Inventory stock increases only when actual material receipt is recorded"
      icon={ShoppingCart}
      iconClass="bg-indigo-100 text-indigo-700"
      onClose={onClose}
    >
      {error && <div className="mb-3 rounded-xl bg-rose-50 px-3 py-2 text-xs font-bold text-rose-700">{error}</div>}
      <form onSubmit={handleSubmit} className="flex flex-col gap-3">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label className={labelClass}>Material *</label>
            <select
              className={inputClass}
              value={form.materialId}
              onChange={(e) => handleMaterialChange(e.target.value)}
            >
              {materials.map((m) => (
                <option key={m.id} value={m.id}>{m.name} ({m.unit})</option>
              ))}
            </select>
          </div>
          <div>
            <label className={labelClass}>Supplier *</label>
            <select
              className={inputClass}
              value={form.supplierId}
              onChange={(e) => setForm({ ...form, supplierId: e.target.value })}
            >
              {form.supplierId && !suppliers.some((s) => s.id === form.supplierId) && (
                <option value={form.supplierId}>
                  {editingPO?.supplier || form.supplierId} (Archived)
                </option>
              )}
              {suppliers.map((s) => (
                <option key={s.id} value={s.id}>{s.companyName}</option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div>
            <label className={labelClass}>Order Qty ({selectedMat?.unit}) *</label>
            <input
              type="number"
              step="0.01"
              min="0.01"
              required
              className={inputClass}
              value={form.orderedQty}
              onChange={(e) => setForm({ ...form, orderedQty: e.target.value })}
            />
          </div>
          <div>
            <label className={labelClass}>Unit Price (₹) *</label>
            <input
              type="number"
              step="0.01"
              min="0"
              required
              className={inputClass}
              value={form.unitPrice}
              onChange={(e) => setForm({ ...form, unitPrice: e.target.value })}
            />
          </div>
          <div>
            <label className={labelClass}>Expected Delivery *</label>
            <input
              type="date"
              required
              className={inputClass}
              value={form.expectedDate}
              onChange={(e) => setForm({ ...form, expectedDate: e.target.value })}
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label className={labelClass}>Project *</label>
            <select
              className={inputClass}
              value={form.projectId}
              onChange={(e) => setForm({ ...form, projectId: e.target.value })}
            >
              {projects.map((p) => (
                <option key={p.id} value={p.id}>{p.name}</option>
              ))}
            </select>
          </div>
          <div>
            <label className={labelClass}>PO Status</label>
            <select
              className={inputClass}
              value={form.status}
              onChange={(e) => setForm({ ...form, status: e.target.value })}
            >
              {PURCHASE_ORDER_STATUSES.map((st) => (
                <option key={st} value={st}>{st}</option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex items-center justify-between rounded-xl bg-indigo-50/80 px-3.5 py-2.5 text-xs">
          <span className="font-semibold text-indigo-900">Estimated PO Total Value:</span>
          <span className="font-display text-sm font-extrabold text-indigo-950">{formatINR(totalAmount)}</span>
        </div>

        <div>
          <label className={labelClass}>Notes / Delivery Terms</label>
          <input
            className={inputClass}
            placeholder="Delivery gate, payment terms, or quality grade notes..."
            value={form.notes}
            onChange={(e) => setForm({ ...form, notes: e.target.value })}
          />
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
            {editingPO ? "Update Purchase Order" : "Create Purchase Order"}
          </button>
        </div>
      </form>
    </ModalShell>
  );
}

export function ReceivePOModal({ po, onClose }) {
  const { user, receivePurchaseOrderMaterial } = useBuildWise();
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState({
    receivedQty: "0",
    invoiceNumber: "",
    deliveryDate: new Date().toISOString().slice(0, 10),
    receivedBy: user.name,
    unitPrice: "0",
    remarks: "",
  });

  useEffect(() => {
    if (!po) return;
    setError("");
    setSubmitting(false);
    const remaining = Math.max(0, Number((po.orderedQty - po.receivedQty).toFixed(2)));
    setForm({
      receivedQty: String(remaining),
      invoiceNumber: "",
      deliveryDate: new Date().toISOString().slice(0, 10),
      receivedBy: user.name,
      unitPrice: String(po.unitPrice ?? 0),
      remarks: `Receipt against ${po.id}`,
    });
  }, [po, user.name]);

  if (!po) return null;
  const remaining = Math.max(0, Number((po.orderedQty - po.receivedQty).toFixed(2)));

  const handleSubmit = (e) => {
    e.preventDefault();
    if (submitting) return;
    const qty = Number(form.receivedQty);
    if (!Number.isFinite(qty) || qty <= 0) {
      return setError("Received quantity must be greater than zero.");
    }
    if (!form.invoiceNumber.trim() || !form.receivedBy.trim()) {
      return setError("Invoice number and Received By are required.");
    }
    setSubmitting(true);
    const res = receivePurchaseOrderMaterial(po.id, form);
    if (!res.ok) {
      setSubmitting(false);
      return setError(res.error);
    }
    onClose();
  };

  return (
    <ModalShell
      title={`Record Receipt · ${po.id}`}
      subtitle={`${po.materialName} from ${po.supplier}`}
      icon={Truck}
      iconClass="bg-emerald-100 text-emerald-700"
      onClose={onClose}
    >
      {error && <div className="mb-3 rounded-xl bg-rose-50 px-3 py-2 text-xs font-bold text-rose-700">{error}</div>}
      <div className="mb-3 grid grid-cols-3 gap-2 rounded-xl bg-slate-50 p-3 text-center text-xs">
        <div>
          <div className="text-slate-500">Ordered</div>
          <div className="font-bold text-slate-900">{po.orderedQty} {po.unit}</div>
        </div>
        <div>
          <div className="text-slate-500">Received</div>
          <div className="font-bold text-emerald-700">{po.receivedQty} {po.unit}</div>
        </div>
        <div>
          <div className="text-slate-500">Pending</div>
          <div className="font-bold text-amber-700">{remaining} {po.unit}</div>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="flex flex-col gap-3">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label className={labelClass}>Received Quantity ({po.unit}) *</label>
            <input
              type="number"
              step="0.01"
              min="0.01"
              max={remaining}
              required
              className={inputClass}
              value={form.receivedQty}
              onChange={(e) => setForm({ ...form, receivedQty: e.target.value })}
            />
          </div>
          <div>
            <label className={labelClass}>Invoice / Challan Number *</label>
            <input
              required
              className={inputClass}
              placeholder="e.g. INV-9942"
              value={form.invoiceNumber}
              onChange={(e) => setForm({ ...form, invoiceNumber: e.target.value })}
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div>
            <label className={labelClass}>Unit Price (₹)</label>
            <input
              type="number"
              step="0.01"
              min="0"
              className={inputClass}
              value={form.unitPrice}
              onChange={(e) => setForm({ ...form, unitPrice: e.target.value })}
            />
          </div>
          <div>
            <label className={labelClass}>Delivery Date *</label>
            <input
              type="date"
              required
              className={inputClass}
              value={form.deliveryDate}
              onChange={(e) => setForm({ ...form, deliveryDate: e.target.value })}
            />
          </div>
          <div>
            <label className={labelClass}>Received By *</label>
            <input
              required
              className={inputClass}
              value={form.receivedBy}
              onChange={(e) => setForm({ ...form, receivedBy: e.target.value })}
            />
          </div>
        </div>

        <div>
          <label className={labelClass}>Remarks</label>
          <input
            className={inputClass}
            value={form.remarks}
            onChange={(e) => setForm({ ...form, remarks: e.target.value })}
          />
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
            Confirm Receipt &amp; Add Stock
          </button>
        </div>
      </form>
    </ModalShell>
  );
}

export function SupplierFormModal({ open, editingSupplier, onClose }) {
  const { addSupplier, updateSupplier } = useBuildWise();
  const [error, setError] = useState("");
  const [form, setForm] = useState({
    name: "",
    companyName: "",
    phone: "",
    email: "",
    address: "",
    categories: ["Cement"],
    status: "Active",
  });

  useEffect(() => {
    if (!open) return;
    setError("");
    if (editingSupplier) {
      setForm({
        name: editingSupplier.name || "",
        companyName: editingSupplier.companyName || "",
        phone: editingSupplier.phone || "",
        email: editingSupplier.email || "",
        address: editingSupplier.address || "",
        categories: Array.isArray(editingSupplier.categories) ? editingSupplier.categories : [],
        status: editingSupplier.status || "Active",
      });
    } else {
      setForm({
        name: "",
        companyName: "",
        phone: "",
        email: "",
        address: "",
        categories: ["Cement"],
        status: "Active",
      });
    }
  }, [open, editingSupplier]);

  if (!open) return null;

  const toggleCategory = (cat) => {
    setForm((prev) => ({
      ...prev,
      categories: prev.categories.includes(cat)
        ? prev.categories.filter((c) => c !== cat)
        : [...prev.categories, cat],
    }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!form.name.trim() || !form.companyName.trim() || !form.phone.trim()) {
      return setError("Supplier contact name, company name, and phone are required.");
    }
    if (editingSupplier) {
      updateSupplier(editingSupplier.id, form);
    } else {
      addSupplier(form);
    }
    onClose();
  };

  return (
    <ModalShell
      title={editingSupplier ? `Edit Supplier · ${editingSupplier.id}` : "Add New Supplier"}
      subtitle="Maintain approved vendor contacts & material categories"
      icon={Building2}
      iconClass="bg-blue-100 text-[#1b3b6f]"
      onClose={onClose}
    >
      {error && <div className="mb-3 rounded-xl bg-rose-50 px-3 py-2 text-xs font-bold text-rose-700">{error}</div>}
      <form onSubmit={handleSubmit} className="flex flex-col gap-3">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label className={labelClass}>Company Name *</label>
            <input
              required
              className={inputClass}
              placeholder="e.g. UltraTech Bulk Depot"
              value={form.companyName}
              onChange={(e) => setForm({ ...form, companyName: e.target.value })}
            />
          </div>
          <div>
            <label className={labelClass}>Contact Person *</label>
            <input
              required
              className={inputClass}
              placeholder="e.g. Rajesh Agarwal"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div>
            <label className={labelClass}>Contact Number *</label>
            <input
              required
              className={inputClass}
              placeholder="+91 98260 ..."
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
            />
          </div>
          <div>
            <label className={labelClass}>Email</label>
            <input
              type="email"
              className={inputClass}
              placeholder="orders@supplier.in"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
            />
          </div>
          <div>
            <label className={labelClass}>Status</label>
            <select
              className={inputClass}
              value={form.status}
              onChange={(e) => setForm({ ...form, status: e.target.value })}
            >
              <option>Preferred</option>
              <option>Active</option>
              <option>On Hold</option>
              <option>Inactive</option>
            </select>
          </div>
        </div>

        <div>
          <label className={labelClass}>Yard / Office Address</label>
          <input
            className={inputClass}
            placeholder="Industrial area, city, state..."
            value={form.address}
            onChange={(e) => setForm({ ...form, address: e.target.value })}
          />
        </div>

        <div>
          <label className={labelClass}>Material Categories Supplied</label>
          <div className="mt-1.5 flex flex-wrap gap-1.5">
            {MATERIAL_CATEGORIES.map((cat) => {
              const selected = form.categories.includes(cat);
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => toggleCategory(cat)}
                  className={`rounded-lg px-2.5 py-1 text-[11px] font-bold transition ${
                    selected
                      ? "bg-[#1b3b6f] text-white"
                      : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                  }`}
                >
                  {cat}
                </button>
              );
            })}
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
            {editingSupplier ? "Save Supplier" : "Add Supplier"}
          </button>
        </div>
      </form>
    </ModalShell>
  );
}

export function SupplierDetailModal({ supplier, onClose, onEdit }) {
  const { materials, purchaseOrders } = useBuildWise();
  if (!supplier) return null;

  const suppliedMats = materials.filter(
    (m) => m.supplierId === supplier.id || m.supplier === supplier.companyName
  );
  const supPOs = purchaseOrders.filter(
    (po) => po.supplierId === supplier.id || po.supplier === supplier.companyName
  );

  return (
    <ModalShell
      title={supplier.companyName}
      subtitle={`${supplier.id} • Contact: ${supplier.name}`}
      icon={Building2}
      iconClass="bg-blue-100 text-[#1b3b6f]"
      onClose={onClose}
    >
      <div className="flex flex-col gap-3 text-xs">
        <div className="grid grid-cols-1 gap-2 rounded-2xl bg-slate-50 p-3.5 sm:grid-cols-2">
          <div><strong>Phone:</strong> {supplier.phone}</div>
          <div><strong>Email:</strong> {supplier.email || "—"}</div>
          <div className="sm:col-span-2"><strong>Address:</strong> {supplier.address || "—"}</div>
          <div className="sm:col-span-2 flex flex-wrap items-center gap-1.5 pt-1">
            <strong>Categories:</strong>
            {(supplier.categories || []).map((c) => (
              <span key={c} className="rounded-md bg-blue-100 px-2 py-0.5 text-[10.5px] font-bold text-[#1b3b6f]">
                {c}
              </span>
            ))}
          </div>
        </div>

        <div>
          <h4 className="mb-1.5 font-bold text-slate-700">Linked Inventory Items ({suppliedMats.length})</h4>
          {suppliedMats.length === 0 ? (
            <p className="text-slate-500">No inventory items linked yet.</p>
          ) : (
            <div className="flex flex-wrap gap-1.5">
              {suppliedMats.map((m) => (
                <span key={m.id} className="rounded-xl border border-slate-200 bg-white px-2.5 py-1 font-semibold text-slate-700">
                  {m.name} ({m.stock} {m.unit})
                </span>
              ))}
            </div>
          )}
        </div>

        <div>
          <h4 className="mb-1.5 font-bold text-slate-700">Purchase Orders ({supPOs.length})</h4>
          {supPOs.length === 0 ? (
            <p className="text-slate-500">No purchase orders recorded with this supplier.</p>
          ) : (
            <div className="flex flex-col gap-1.5">
              {supPOs.slice(0, 4).map((po) => (
                <div key={po.id} className="flex items-center justify-between rounded-xl border border-slate-100 px-3 py-2">
                  <span className="font-bold text-slate-800">{po.id} · {po.materialName}</span>
                  <span className="font-semibold text-slate-600">{po.orderedQty} {po.unit} ({po.status})</span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="mt-2 flex justify-end gap-2">
          <button
            type="button"
            onClick={() => { onClose(); onEdit(supplier); }}
            className="rounded-xl border border-slate-200 px-3.5 py-2 font-bold text-[#1b3b6f] hover:bg-blue-50"
          >
            Edit Supplier
          </button>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-slate-200 px-3.5 py-2 font-bold text-slate-600 hover:bg-slate-50"
          >
            Close
          </button>
        </div>
      </div>
    </ModalShell>
  );
}

export function UsageWastageModal({ open, defaultType, defaultProjectId, onClose }) {
  const { user, materials, projects, selectedProjectId, recordMaterialUsageOrWastage } = useBuildWise();
  const [error, setError] = useState("");
  const [form, setForm] = useState({
    type: defaultType || "Consumed",
    materialId: materials[0]?.id || "",
    projectId: defaultProjectId && defaultProjectId !== "ALL" ? defaultProjectId : selectedProjectId,
    quantity: "",
    date: new Date().toISOString().slice(0, 10),
    activity: PLANNED_ACTIVITIES[3],
    recordedBy: user.name,
    reason: "",
  });

  useEffect(() => {
    if (!open) return;
    setError("");
    const mat = materials[0];
    setForm({
      type: defaultType || "Consumed",
      materialId: mat?.id || "",
      projectId:
        defaultProjectId && defaultProjectId !== "ALL"
          ? defaultProjectId
          : mat?.projectId || selectedProjectId,
      quantity: "",
      date: new Date().toISOString().slice(0, 10),
      activity: PLANNED_ACTIVITIES[3],
      recordedBy: user.name,
      reason: "",
    });
  }, [open, defaultType, defaultProjectId, selectedProjectId, materials, user.name]);

  if (!open) return null;

  const selectedMat = materials.find((m) => m.id === form.materialId);
  const isWaste = form.type === "Wasted";

  const handleSubmit = (e) => {
    e.preventDefault();
    const res = recordMaterialUsageOrWastage(form);
    if (!res.ok) return setError(res.error);
    onClose();
  };

  return (
    <ModalShell
      title={isWaste ? "Record Material Wastage" : "Record Actual Consumption"}
      subtitle="Tracked independently from warehouse issues for accurate site reconciliation"
      icon={isWaste ? Flame : CheckCircle2}
      iconClass={isWaste ? "bg-amber-100 text-amber-700" : "bg-emerald-100 text-emerald-700"}
      onClose={onClose}
    >
      <div className="mb-3 flex gap-1.5 rounded-xl bg-slate-100 p-1">
        {["Consumed", "Wasted"].map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setForm({ ...form, type: t })}
            className={`flex-1 rounded-lg py-1.5 text-xs font-bold transition ${
              form.type === t ? "bg-white text-[#1b3b6f] shadow-xs" : "text-slate-600"
            }`}
          >
            {t === "Consumed" ? "Actual Consumption" : "Material Wastage"}
          </button>
        ))}
      </div>

      {error && <div className="mb-3 rounded-xl bg-rose-50 px-3 py-2 text-xs font-bold text-rose-700">{error}</div>}

      <form onSubmit={handleSubmit} className="flex flex-col gap-3">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label className={labelClass}>Material *</label>
            <select
              className={inputClass}
              value={form.materialId}
              onChange={(e) => setForm({ ...form, materialId: e.target.value })}
            >
              {materials.map((m) => (
                <option key={m.id} value={m.id}>{m.name} ({m.unit})</option>
              ))}
            </select>
          </div>
          <div>
            <label className={labelClass}>Project *</label>
            <select
              className={inputClass}
              value={form.projectId}
              onChange={(e) => setForm({ ...form, projectId: e.target.value })}
            >
              {projects.map((p) => (
                <option key={p.id} value={p.id}>{p.name}</option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div>
            <label className={labelClass}>
              {isWaste ? "Wasted Qty" : "Consumed Qty"} ({selectedMat?.unit}) *
            </label>
            <input
              type="number"
              step="0.01"
              min="0.01"
              required
              className={inputClass}
              value={form.quantity}
              onChange={(e) => setForm({ ...form, quantity: e.target.value })}
            />
          </div>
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
            <label className={labelClass}>Construction Activity</label>
            <select
              className={inputClass}
              value={form.activity}
              onChange={(e) => setForm({ ...form, activity: e.target.value })}
            >
              {PLANNED_ACTIVITIES.map((a) => (
                <option key={a} value={a}>{a}</option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label className={labelClass}>Recorded By *</label>
            <input
              required
              className={inputClass}
              value={form.recordedBy}
              onChange={(e) => setForm({ ...form, recordedBy: e.target.value })}
            />
          </div>
          <div>
            <label className={labelClass}>{isWaste ? "Wastage Cause / Reason *" : "Work Zone / Remarks"}</label>
            <input
              required={isWaste}
              className={inputClass}
              placeholder={isWaste ? "e.g. Bag damage, cutoffs, mortar spill" : "e.g. 2nd floor North Wing pour"}
              value={form.reason}
              onChange={(e) => setForm({ ...form, reason: e.target.value })}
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
            className={`rounded-xl px-4 py-2 text-xs font-bold text-white shadow-sm ${
              isWaste ? "bg-amber-600 hover:bg-amber-700" : "bg-emerald-600 hover:bg-emerald-700"
            }`}
          >
            Save {isWaste ? "Wastage" : "Consumption"}
          </button>
        </div>
      </form>
    </ModalShell>
  );
}

export function MaterialPlanModal({ open, editingPlan, defaultProjectId, onClose }) {
  const { materials, projects, selectedProjectId, addMaterialPlan, updateMaterialPlan } = useBuildWise();
  const [error, setError] = useState("");
  const [form, setForm] = useState({
    projectId: defaultProjectId && defaultProjectId !== "ALL" ? defaultProjectId : selectedProjectId,
    activityName: PLANNED_ACTIVITIES[3],
    plannedDate: new Date(Date.now() + 5 * 86400000).toISOString().slice(0, 10),
    materialId: materials[0]?.id || "",
    requiredQty: "50",
    remarks: "",
  });

  useEffect(() => {
    if (!open) return;
    setError("");
    if (editingPlan) {
      setForm({
        projectId: editingPlan.projectId,
        activityName: editingPlan.activityName,
        plannedDate: editingPlan.plannedDate,
        materialId: editingPlan.materialId,
        requiredQty: String(editingPlan.requiredQty),
        remarks: editingPlan.remarks || "",
      });
    } else {
      setForm({
        projectId: defaultProjectId && defaultProjectId !== "ALL" ? defaultProjectId : selectedProjectId,
        activityName: PLANNED_ACTIVITIES[3],
        plannedDate: new Date(Date.now() + 5 * 86400000).toISOString().slice(0, 10),
        materialId: materials[0]?.id || "",
        requiredQty: "100",
        remarks: "",
      });
    }
  }, [open, editingPlan, defaultProjectId, selectedProjectId, materials]);

  if (!open) return null;

  const selectedMat = materials.find((m) => m.id === form.materialId);
  const avail = selectedMat?.stock ?? 0;
  const planCheck = getPlanAvailability({ requiredQty: Number(form.requiredQty || 0) }, avail);

  const handleSubmit = (e) => {
    e.preventDefault();
    const req = Number(form.requiredQty);
    if (!Number.isFinite(req) || req <= 0) {
      return setError("Required quantity must be greater than zero.");
    }
    if (!form.plannedDate) return setError("Planned date is required.");

    if (editingPlan) {
      updateMaterialPlan(editingPlan.id, { ...form, requiredQty: req });
    } else {
      addMaterialPlan({ ...form, requiredQty: req });
    }
    onClose();
  };

  return (
    <ModalShell
      title={editingPlan ? `Edit Material Plan · ${editingPlan.id}` : "Plan Activity Material Requirement"}
      subtitle="Automatically checks live stock availability and computes shortages"
      icon={CalendarClock}
      iconClass="bg-sky-100 text-sky-700"
      onClose={onClose}
    >
      {error && <div className="mb-3 rounded-xl bg-rose-50 px-3 py-2 text-xs font-bold text-rose-700">{error}</div>}
      <form onSubmit={handleSubmit} className="flex flex-col gap-3">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label className={labelClass}>Project *</label>
            <select
              className={inputClass}
              value={form.projectId}
              onChange={(e) => setForm({ ...form, projectId: e.target.value })}
            >
              {projects.map((p) => (
                <option key={p.id} value={p.id}>{p.name}</option>
              ))}
            </select>
          </div>
          <div>
            <label className={labelClass}>Construction Activity *</label>
            <select
              className={inputClass}
              value={form.activityName}
              onChange={(e) => setForm({ ...form, activityName: e.target.value })}
            >
              {PLANNED_ACTIVITIES.map((a) => (
                <option key={a} value={a}>{a}</option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div>
            <label className={labelClass}>Required Material *</label>
            <select
              className={inputClass}
              value={form.materialId}
              onChange={(e) => setForm({ ...form, materialId: e.target.value })}
            >
              {materials.map((m) => (
                <option key={m.id} value={m.id}>{m.name} ({m.unit})</option>
              ))}
            </select>
          </div>
          <div>
            <label className={labelClass}>Required Qty ({selectedMat?.unit}) *</label>
            <input
              type="number"
              step="0.01"
              min="0.01"
              required
              className={inputClass}
              value={form.requiredQty}
              onChange={(e) => setForm({ ...form, requiredQty: e.target.value })}
            />
          </div>
          <div>
            <label className={labelClass}>Planned Date *</label>
            <input
              type="date"
              required
              className={inputClass}
              value={form.plannedDate}
              onChange={(e) => setForm({ ...form, plannedDate: e.target.value })}
            />
          </div>
        </div>

        <div className="grid grid-cols-3 gap-2 rounded-2xl bg-slate-50 p-3 text-center text-xs">
          <div>
            <div className="text-slate-500">Available</div>
            <div className="font-bold text-slate-900">{avail} {selectedMat?.unit}</div>
          </div>
          <div>
            <div className="text-slate-500">Shortage</div>
            <div className={`font-bold ${planCheck.shortageQty > 0 ? "text-rose-700" : "text-emerald-700"}`}>
              {planCheck.shortageQty} {selectedMat?.unit}
            </div>
          </div>
          <div>
            <div className="text-slate-500">Availability</div>
            <div className={`font-bold ${
              planCheck.tone === "rose"
                ? "text-rose-700"
                : planCheck.tone === "amber"
                ? "text-amber-700"
                : "text-emerald-700"
            }`}>
              {planCheck.status}
            </div>
          </div>
        </div>

        <div>
          <label className={labelClass}>Remarks</label>
          <input
            className={inputClass}
            placeholder="Zone, structural grid, or delivery schedule notes..."
            value={form.remarks}
            onChange={(e) => setForm({ ...form, remarks: e.target.value })}
          />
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
            {editingPlan ? "Save Plan" : "Create Plan"}
          </button>
        </div>
      </form>
    </ModalShell>
  );
}

export function ConfirmDeleteModal({ target, onCancel, onConfirm }) {
  if (!target) return null;

  return (
    <ModalShell
      title={target.title || "Confirm Deletion"}
      subtitle={target.subtitle || "This action cannot be undone"}
      icon={AlertTriangle}
      iconClass="bg-rose-100 text-rose-600"
      maxWidth="max-w-md"
      onClose={onCancel}
    >
      <p className="text-xs font-medium text-slate-600">{target.message}</p>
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
          Delete Permanently
        </button>
      </div>
    </ModalShell>
  );
}
