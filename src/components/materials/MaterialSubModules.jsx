import React, { useMemo, useState } from "react";
import {
  AlertTriangle,
  ArrowDownLeft,
  ArrowUpDown,
  ArrowUpRight,
  Building2,
  CalendarClock,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Download,
  Edit3,
  Eye,
  Flame,
  Package,
  Phone,
  Plus,
  Printer,
  RotateCcw,
  Search,
  ShoppingCart,
  Trash2,
  Truck,
  XCircle,
} from "lucide-react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  MATERIAL_CATEGORIES,
  PURCHASE_ORDER_STATUSES,
} from "../../data/buildwiseData";
import { useBuildWise } from "../../context/BuildWiseContext";
import {
  formatCompactINR,
  formatINR,
  getMaterialStockStatus,
  getMaterialTotalValue,
  getPlanAvailability,
  getRecommendedReorderQty,
} from "../../utils/materialHelpers";
import { addDaysStr, getLocalDateStr } from "../../utils/workerHelpers";
import { MaterialCategoryThumbnail } from "./MaterialArtwork";

function downloadCsv(filename, headers, rows) {
  const esc = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;
  const csv = "\uFEFF" + [headers.map(esc).join(","), ...rows.map((r) => r.map(esc).join(","))].join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

function StatusBadge({ status }) {
  const cls =
    status.tone === "rose"
      ? "bg-rose-100 text-rose-700 border-rose-200/70"
      : status.tone === "amber"
      ? "bg-amber-100 text-amber-800 border-amber-200/70"
      : "bg-emerald-100 text-emerald-700 border-emerald-200/70";
  return (
    <span className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${cls}`}>
      {status.label}
    </span>
  );
}

/* ============================================================================
   MODULE 1: MATERIAL INVENTORY
   ============================================================================ */
export function InventorySection({
  scopedMaterials,
  onAddMaterial,
  onEditMaterial,
  onViewMaterial,
  onDeleteMaterial,
  onInward,
  onOutward,
}) {
  const { showToast } = useBuildWise();
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("All");
  const [statusFilter, setStatusFilter] = useState("All");
  const [sortBy, setSortBy] = useState({ key: "lastUpdated", dir: "desc" });
  const [page, setPage] = useState(1);
  const pageSize = 6;

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return scopedMaterials
      .filter((m) => {
        const st = getMaterialStockStatus(m).label;
        const matchSearch =
          !q ||
          m.id.toLowerCase().includes(q) ||
          m.name.toLowerCase().includes(q) ||
          m.category.toLowerCase().includes(q) ||
          m.supplier.toLowerCase().includes(q) ||
          m.storageLocation.toLowerCase().includes(q);
        const matchCat = categoryFilter === "All" || m.category === categoryFilter;
        const matchStatus = statusFilter === "All" || st === statusFilter;
        return matchSearch && matchCat && matchStatus;
      })
      .sort((a, b) => {
        const dir = sortBy.dir === "asc" ? 1 : -1;
        if (sortBy.key === "name") return a.name.localeCompare(b.name) * dir;
        if (sortBy.key === "stock") return (a.stock - b.stock) * dir;
        if (sortBy.key === "value") return (getMaterialTotalValue(a) - getMaterialTotalValue(b)) * dir;
        if (sortBy.key === "status") {
          return (getMaterialStockStatus(a).level - getMaterialStockStatus(b).level) * dir;
        }
        return (a.lastUpdated || "").localeCompare(b.lastUpdated || "") * dir;
      });
  }, [scopedMaterials, search, categoryFilter, statusFilter, sortBy]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const paged = filtered.slice((safePage - 1) * pageSize, safePage * pageSize);

  const toggleSort = (key) => {
    setSortBy((prev) =>
      prev.key === key ? { key, dir: prev.dir === "asc" ? "desc" : "asc" } : { key, dir: "desc" }
    );
  };

  const handleExport = () => {
    if (!filtered.length) return showToast("No materials match filter.", "warning");
    downloadCsv(
      `buildwise-material-inventory-${new Date().toISOString().slice(0, 10)}.csv`,
      [
        "Material ID",
        "Material Name",
        "Category",
        "Available Qty",
        "Min Level",
        "Max Level",
        "Unit",
        "Unit Price (INR)",
        "Total Value (INR)",
        "Status",
        "Supplier",
        "Storage Location",
        "Project",
        "Last Updated",
      ],
      filtered.map((m) => [
        m.id,
        m.name,
        m.category,
        m.stock,
        m.minThreshold,
        m.maxCapacity,
        m.unit,
        m.unitPrice,
        getMaterialTotalValue(m),
        getMaterialStockStatus(m).label,
        m.supplier,
        m.storageLocation,
        m.projectName,
        m.lastUpdated,
      ])
    );
    showToast("Material Inventory CSV exported.");
  };

  return (
    <section className="bw-glass-card rounded-[24px] p-5">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-lg font-bold text-slate-900">
            Material Inventory Register
          </h2>
          <p className="text-xs font-medium text-slate-500">
            {filtered.length} material record{filtered.length === 1 ? "" : "s"} &bull; Total valuation{" "}
            <strong className="text-[#1b3b6f]">
              {formatINR(filtered.reduce((s, m) => s + getMaterialTotalValue(m), 0))}
            </strong>
          </p>
        </div>

        <div className="no-print flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleExport}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
          >
            <Download className="h-3.5 w-3.5" /> Export CSV
          </button>
          <button
            type="button"
            onClick={onAddMaterial}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#1b3b6f] px-3.5 py-2 text-xs font-bold text-white shadow-sm hover:bg-[#234b8e]"
          >
            <Plus className="h-3.5 w-3.5" /> Add Material
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="mb-4 flex flex-wrap items-center gap-2.5">
        <div className="flex min-w-[220px] flex-1 items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2">
          <Search className="h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
            placeholder="Search ID, name, supplier, or yard bay..."
            className="w-full bg-transparent text-xs font-medium text-slate-800 outline-none"
          />
        </div>
        <select
          value={categoryFilter}
          onChange={(e) => { setCategoryFilter(e.target.value); setPage(1); }}
          className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700 outline-none"
          aria-label="Filter by category"
        >
          <option value="All">All Categories</option>
          {MATERIAL_CATEGORIES.map((c) => (
            <option key={c} value={c}>{c}</option>
          ))}
        </select>
        <select
          value={statusFilter}
          onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}
          className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700 outline-none"
          aria-label="Filter by stock status"
        >
          <option value="All">All Statuses</option>
          <option value="In Stock">In Stock</option>
          <option value="Low Stock">Low Stock</option>
          <option value="Critical Stock">Critical Stock</option>
          <option value="Out of Stock">Out of Stock</option>
        </select>
      </div>

      {/* Table */}
      <div className="overflow-x-auto">
        <table className="w-full min-w-[920px] border-collapse text-left">
          <thead>
            <tr className="border-b border-slate-200/80 text-[11px] font-bold tracking-wider text-slate-400 uppercase">
              <th className="py-2.5 pr-3">
                <button type="button" onClick={() => toggleSort("name")} className="inline-flex items-center gap-1 hover:text-slate-700">
                  Material <ArrowUpDown className="h-3 w-3" />
                </button>
              </th>
              <th className="py-2.5 pr-3">Category</th>
              <th className="py-2.5 pr-3">
                <button type="button" onClick={() => toggleSort("stock")} className="inline-flex items-center gap-1 hover:text-slate-700">
                  Available / Min <ArrowUpDown className="h-3 w-3" />
                </button>
              </th>
              <th className="py-2.5 pr-3">
                <button type="button" onClick={() => toggleSort("value")} className="inline-flex items-center gap-1 hover:text-slate-700">
                  Stock Value <ArrowUpDown className="h-3 w-3" />
                </button>
              </th>
              <th className="py-2.5 pr-3">Supplier &amp; Bay</th>
              <th className="py-2.5 pr-3">Project</th>
              <th className="py-2.5 pr-3">
                <button type="button" onClick={() => toggleSort("status")} className="inline-flex items-center gap-1 hover:text-slate-700">
                  Status <ArrowUpDown className="h-3 w-3" />
                </button>
              </th>
              <th className="py-2.5 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 text-xs">
            {paged.length === 0 ? (
              <tr>
                <td colSpan={8} className="py-10 text-center font-semibold text-slate-500">
                  No materials match the active search or filters.
                </td>
              </tr>
            ) : (
              paged.map((mat) => {
                const st = getMaterialStockStatus(mat);
                const val = getMaterialTotalValue(mat);
                return (
                  <tr key={mat.id} className="transition hover:bg-blue-50/40">
                    <td className="py-3 pr-3">
                      <div className="flex items-center gap-2.5">
                        <MaterialCategoryThumbnail category={mat.category} />
                        <div>
                          <div className="font-bold text-slate-900">{mat.name}</div>
                          <div className="text-[11px] font-medium text-slate-400">
                            {mat.id} &bull; Updated {mat.lastUpdated}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="py-3 pr-3 font-semibold text-slate-600">{mat.category}</td>
                    <td className="py-3 pr-3">
                      <div className="font-extrabold text-slate-900">
                        {mat.stock.toLocaleString()} {mat.unit}
                      </div>
                      <div className="text-[11px] text-slate-400">
                        Min: {mat.minThreshold} &bull; Max: {mat.maxCapacity}
                      </div>
                    </td>
                    <td className="py-3 pr-3">
                      <div className="font-bold text-slate-900">{formatINR(val)}</div>
                      <div className="text-[11px] text-slate-400">
                        @ {formatINR(mat.unitPrice)}/{mat.unit}
                      </div>
                    </td>
                    <td className="py-3 pr-3">
                      <div className="font-semibold text-slate-700">{mat.supplier}</div>
                      <div className="text-[11px] text-slate-400">{mat.storageLocation}</div>
                    </td>
                    <td className="py-3 pr-3 font-semibold text-slate-600">{mat.projectName}</td>
                    <td className="py-3 pr-3">
                      <StatusBadge status={st} />
                    </td>
                    <td className="py-3 text-right">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => onInward(mat)}
                          title="Record Stock Inward"
                          className="rounded-lg bg-emerald-50 p-1.5 text-emerald-700 hover:bg-emerald-100"
                        >
                          <ArrowDownLeft className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onOutward(mat)}
                          disabled={mat.stock <= 0}
                          title="Issue Stock Outward"
                          className="rounded-lg bg-amber-50 p-1.5 text-amber-700 hover:bg-amber-100 disabled:opacity-40"
                        >
                          <ArrowUpRight className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onViewMaterial(mat)}
                          title="View Details"
                          className="rounded-lg bg-slate-100 p-1.5 text-slate-700 hover:bg-blue-100 hover:text-[#1b3b6f]"
                        >
                          <Eye className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onEditMaterial(mat)}
                          title="Edit Material"
                          className="rounded-lg bg-slate-100 p-1.5 text-slate-700 hover:bg-blue-100 hover:text-[#1b3b6f]"
                        >
                          <Edit3 className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteMaterial(mat)}
                          title="Delete Material"
                          className="rounded-lg bg-rose-50 p-1.5 text-rose-600 hover:bg-rose-100"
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

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 text-xs">
          <span className="font-medium text-slate-500">
            Showing {(safePage - 1) * pageSize + 1}–{Math.min(safePage * pageSize, filtered.length)} of {filtered.length}
          </span>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={safePage <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 font-bold text-slate-700 disabled:opacity-40"
            >
              <ChevronLeft className="h-3.5 w-3.5" /> Prev
            </button>
            <span className="px-2 font-bold text-slate-700">
              Page {safePage} / {totalPages}
            </span>
            <button
              type="button"
              disabled={safePage >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 font-bold text-slate-700 disabled:opacity-40"
            >
              Next <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}
    </section>
  );
}

/* ============================================================================
   MODULE 2: INWARD / OUTWARD & RETURNS
   ============================================================================ */
export function InwardOutwardSection({ scopedTransactions, onOpenMovement }) {
  const { showToast } = useBuildWise();
  const [typeFilter, setTypeFilter] = useState("All");
  const [search, setSearch] = useState("");

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return scopedTransactions.filter((t) => {
      const matchType = typeFilter === "All" || t.type === typeFilter;
      const matchQuery =
        !q ||
        t.id.toLowerCase().includes(q) ||
        t.materialName.toLowerCase().includes(q) ||
        (t.supplier || "").toLowerCase().includes(q) ||
        (t.issuedTo || "").toLowerCase().includes(q) ||
        (t.invoiceNumber || "").toLowerCase().includes(q);
      return matchType && matchQuery;
    });
  }, [scopedTransactions, typeFilter, search]);

  const counts = useMemo(() => {
    const inward = scopedTransactions.filter((t) => t.type === "Inward");
    const outward = scopedTransactions.filter((t) => t.type === "Outward");
    const ret = scopedTransactions.filter((t) => t.type === "Return");
    const inwardSpend = inward.reduce((s, t) => s + Number(t.totalAmount || 0), 0);
    return { inward: inward.length, outward: outward.length, ret: ret.length, inwardSpend };
  }, [scopedTransactions]);

  const handleExport = () => {
    if (!filtered.length) return showToast("No transactions to export.", "warning");
    downloadCsv(
      `buildwise-material-transactions-${new Date().toISOString().slice(0, 10)}.csv`,
      ["Transaction ID", "Type", "Date", "Material", "Qty", "Unit", "Project", "Party / Details", "Amount (INR)", "Remarks"],
      filtered.map((t) => [
        t.id,
        t.type,
        t.date,
        t.materialName,
        t.quantity,
        t.unit,
        t.projectName,
        t.type === "Inward" ? `${t.supplier} (${t.invoiceNumber})` : t.type === "Outward" ? `${t.issuedTo} · ${t.purpose}` : `${t.returnedBy} (${t.returnCondition})`,
        t.totalAmount || 0,
        t.remarks,
      ])
    );
    showToast("Transactions CSV exported.");
  };

  return (
    <section className="flex flex-col gap-5">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
        <div className="bw-glass-card rounded-[20px] p-4">
          <div className="text-xs font-bold text-slate-500">Stock Inward Receipts</div>
          <div className="font-display mt-1 text-2xl font-extrabold text-emerald-700">{counts.inward}</div>
          <div className="text-[11px] font-semibold text-slate-400">Spend: {formatCompactINR(counts.inwardSpend)}</div>
        </div>
        <div className="bw-glass-card rounded-[20px] p-4">
          <div className="text-xs font-bold text-slate-500">Outward Site Issues</div>
          <div className="font-display mt-1 text-2xl font-extrabold text-amber-700">{counts.outward}</div>
          <div className="text-[11px] font-semibold text-slate-400">Dispatched to crews</div>
        </div>
        <div className="bw-glass-card rounded-[20px] p-4">
          <div className="text-xs font-bold text-slate-500">Material Returns</div>
          <div className="font-display mt-1 text-2xl font-extrabold text-sky-700">{counts.ret}</div>
          <div className="text-[11px] font-semibold text-slate-400">Unused stock restocked</div>
        </div>
        <div className="bw-glass-card flex flex-col justify-center gap-2 rounded-[20px] p-4">
          <button
            type="button"
            onClick={() => onOpenMovement("Inward")}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-3 py-2 text-xs font-bold text-white hover:bg-emerald-700"
          >
            <ArrowDownLeft className="h-3.5 w-3.5" /> Record Stock Inward
          </button>
          <div className="grid grid-cols-2 gap-1.5">
            <button
              type="button"
              onClick={() => onOpenMovement("Outward")}
              className="inline-flex items-center justify-center gap-1 rounded-xl bg-amber-600 px-2.5 py-1.5 text-[11px] font-bold text-white hover:bg-amber-700"
            >
              <ArrowUpRight className="h-3 w-3" /> Issue Outward
            </button>
            <button
              type="button"
              onClick={() => onOpenMovement("Return")}
              className="inline-flex items-center justify-center gap-1 rounded-xl bg-sky-600 px-2.5 py-1.5 text-[11px] font-bold text-white hover:bg-sky-700"
            >
              <RotateCcw className="h-3 w-3" /> Return
            </button>
          </div>
        </div>
      </div>

      <div className="bw-glass-card rounded-[24px] p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-lg font-bold text-slate-900">Stock Movement History</h2>
            <p className="text-xs font-medium text-slate-500">Complete audit log of inward receipts, outward issues, and site returns</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-1.5">
              <Search className="h-3.5 w-3.5 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search ID, material, invoice..."
                className="w-44 bg-transparent text-xs font-medium text-slate-800 outline-none"
              />
            </div>
            <div className="flex rounded-xl border border-slate-200 bg-white p-0.5 text-xs font-bold">
              {["All", "Inward", "Outward", "Return"].map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setTypeFilter(t)}
                  className={`rounded-lg px-2.5 py-1 transition ${
                    typeFilter === t ? "bg-[#1b3b6f] text-white" : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={handleExport}
              className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-50"
            >
              <Download className="h-3.5 w-3.5" /> CSV
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[820px] border-collapse text-left">
            <thead>
              <tr className="border-b border-slate-200/80 text-[11px] font-bold tracking-wider text-slate-400 uppercase">
                <th className="py-2.5 pr-3">Txn ID &amp; Date</th>
                <th className="py-2.5 pr-3">Type</th>
                <th className="py-2.5 pr-3">Material</th>
                <th className="py-2.5 pr-3">Quantity</th>
                <th className="py-2.5 pr-3">Project</th>
                <th className="py-2.5 pr-3">Party / Reference</th>
                <th className="py-2.5 text-right">Amount</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center font-semibold text-slate-500">
                    No matching stock transactions found.
                  </td>
                </tr>
              ) : (
                filtered.map((txn) => (
                  <tr key={txn.id} className="hover:bg-blue-50/35">
                    <td className="py-3 pr-3">
                      <div className="font-bold text-slate-900">{txn.id}</div>
                      <div className="text-[11px] text-slate-400">{txn.date}</div>
                    </td>
                    <td className="py-3 pr-3">
                      <span
                        className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                          txn.type === "Inward"
                            ? "bg-emerald-100 text-emerald-700"
                            : txn.type === "Outward"
                            ? "bg-amber-100 text-amber-800"
                            : "bg-sky-100 text-sky-700"
                        }`}
                      >
                        {txn.type}
                      </span>
                    </td>
                    <td className="py-3 pr-3 font-bold text-slate-800">{txn.materialName}</td>
                    <td className="py-3 pr-3 font-extrabold text-slate-900">
                      {txn.type === "Outward" ? "-" : "+"}
                      {txn.quantity} {txn.unit}
                    </td>
                    <td className="py-3 pr-3 font-medium text-slate-600">{txn.projectName}</td>
                    <td className="py-3 pr-3">
                      {txn.type === "Inward" ? (
                        <>
                          <div className="font-semibold text-slate-700">{txn.supplier}</div>
                          <div className="text-[11px] text-slate-400">
                            {txn.poNumber} &bull; Inv: {txn.invoiceNumber} &bull; By {txn.receivedBy}
                          </div>
                        </>
                      ) : txn.type === "Outward" ? (
                        <>
                          <div className="font-semibold text-slate-700">{txn.issuedTo}</div>
                          <div className="text-[11px] text-slate-400">
                            {txn.purpose} &bull; Eng: {txn.responsibleEngineer}
                          </div>
                        </>
                      ) : (
                        <>
                          <div className="font-semibold text-slate-700">Returned by {txn.returnedBy}</div>
                          <div className="text-[11px] text-slate-400">{txn.returnCondition}</div>
                        </>
                      )}
                    </td>
                    <td className="py-3 text-right font-bold text-slate-800">
                      {txn.totalAmount ? formatINR(txn.totalAmount) : "—"}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}

/* ============================================================================
   MODULE 3: STOCK ALERTS
   ============================================================================ */
export function StockAlertsSection({ scopedMaterials, onCreateReorder, onQuickInward }) {
  const [filter, setFilter] = useState("Alerts");

  const classified = useMemo(() => {
    return scopedMaterials
      .map((m) => ({
        material: m,
        status: getMaterialStockStatus(m),
        reorderQty: getRecommendedReorderQty(m),
      }))
      .sort((a, b) => b.status.level - a.status.level);
  }, [scopedMaterials]);

  const counts = useMemo(() => {
    return {
      out: classified.filter((c) => c.status.level === 3).length,
      critical: classified.filter((c) => c.status.level === 2).length,
      low: classified.filter((c) => c.status.level === 1).length,
      good: classified.filter((c) => c.status.level === 0).length,
    };
  }, [classified]);

  const visible = classified.filter((item) => {
    if (filter === "Alerts") return item.status.level > 0;
    if (filter === "Out of Stock") return item.status.level === 3;
    if (filter === "Critical Stock") return item.status.level === 2;
    if (filter === "Low Stock") return item.status.level === 1;
    return true;
  });

  return (
    <section className="flex flex-col gap-5">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="bw-glass-card rounded-[20px] border-l-4 border-l-rose-500 p-4">
          <div className="text-xs font-bold text-slate-500">Out of Stock</div>
          <div className="font-display mt-1 text-2xl font-extrabold text-rose-700">{counts.out}</div>
        </div>
        <div className="bw-glass-card rounded-[20px] border-l-4 border-l-orange-500 p-4">
          <div className="text-xs font-bold text-slate-500">Critical Stock</div>
          <div className="font-display mt-1 text-2xl font-extrabold text-orange-700">{counts.critical}</div>
        </div>
        <div className="bw-glass-card rounded-[20px] border-l-4 border-l-amber-400 p-4">
          <div className="text-xs font-bold text-slate-500">Low Stock</div>
          <div className="font-display mt-1 text-2xl font-extrabold text-amber-700">{counts.low}</div>
        </div>
        <div className="bw-glass-card rounded-[20px] border-l-4 border-l-emerald-500 p-4">
          <div className="text-xs font-bold text-slate-500">Healthy In Stock</div>
          <div className="font-display mt-1 text-2xl font-extrabold text-emerald-700">{counts.good}</div>
        </div>
      </div>

      <div className="bw-glass-card rounded-[24px] p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-lg font-bold text-slate-900">
              Automated Stock Threshold Monitor
            </h2>
            <p className="text-xs font-medium text-slate-500">
              Live replenishment recommendations updated automatically with every inward or outward entry
            </p>
          </div>
          <div className="flex flex-wrap gap-1 rounded-xl border border-slate-200 bg-white p-1 text-xs font-bold">
            {["Alerts", "Out of Stock", "Critical Stock", "Low Stock", "All"].map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setFilter(tab)}
                className={`rounded-lg px-2.5 py-1 transition ${
                  filter === tab ? "bg-[#1b3b6f] text-white" : "text-slate-600 hover:text-slate-900"
                }`}
              >
                {tab}
              </button>
            ))}
          </div>
        </div>

        {visible.length === 0 ? (
          <div className="flex flex-col items-center rounded-2xl bg-emerald-50/70 py-10 text-center">
            <CheckCircle2 className="mb-2 h-8 w-8 text-emerald-600" />
            <div className="font-display text-sm font-bold text-emerald-900">
              No shortages in this category
            </div>
            <p className="mt-0.5 text-xs text-emerald-700">
              All monitored materials meet minimum site reserve thresholds.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {visible.map(({ material: m, status, reorderQty }) => (
              <div
                key={m.id}
                className={`flex flex-col justify-between gap-3 rounded-2xl border p-4 ${
                  status.level >= 2
                    ? "border-rose-200 bg-rose-50/55"
                    : status.level === 1
                    ? "border-amber-200 bg-amber-50/55"
                    : "border-slate-100 bg-white/90"
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <MaterialCategoryThumbnail category={m.category} />
                    <div>
                      <div className="text-sm font-bold text-slate-900">{m.name}</div>
                      <div className="text-[11px] font-medium text-slate-500">
                        {m.projectName} &bull; Supplier: {m.supplier}
                      </div>
                    </div>
                  </div>
                  <StatusBadge status={status} />
                </div>

                <div className="grid grid-cols-3 gap-2 rounded-xl bg-white/90 p-2.5 text-center text-xs">
                  <div>
                    <div className="text-[10.5px] font-medium text-slate-400">Available</div>
                    <div className="font-extrabold text-slate-900">
                      {m.stock} {m.unit}
                    </div>
                  </div>
                  <div>
                    <div className="text-[10.5px] font-medium text-slate-400">Minimum Req</div>
                    <div className="font-bold text-slate-700">
                      {m.minThreshold} {m.unit}
                    </div>
                  </div>
                  <div>
                    <div className="text-[10.5px] font-medium text-slate-400">Rec. Reorder</div>
                    <div className="font-extrabold text-[#1b3b6f]">
                      {reorderQty} {m.unit}
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => onQuickInward(m)}
                    className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-50"
                  >
                    Quick Inward
                  </button>
                  {status.level > 0 && (
                    <button
                      type="button"
                      onClick={() => onCreateReorder(m, reorderQty)}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-orange-500 px-3.5 py-1.5 text-xs font-bold text-white shadow-xs hover:bg-orange-600"
                    >
                      <ShoppingCart className="h-3.5 w-3.5" />
                      Create Reorder Request
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

/* ============================================================================
   MODULE 4: PURCHASE & SUPPLIER MANAGEMENT
   ============================================================================ */
export function PurchaseSupplierSection({
  scopedPOs,
  onCreatePO,
  onEditPO,
  onReceivePO,
  onAddSupplier,
  onEditSupplier,
  onViewSupplier,
  onDeleteSupplier,
}) {
  const { suppliers, updatePurchaseOrder } = useBuildWise();
  const [subTab, setSubTab] = useState("orders");
  const [poSearch, setPoSearch] = useState("");
  const [poStatusFilter, setPoStatusFilter] = useState("All");
  const [supSearch, setSupSearch] = useState("");

  const filteredPOs = useMemo(() => {
    const q = poSearch.trim().toLowerCase();
    return scopedPOs.filter((po) => {
      const matchSt = poStatusFilter === "All" || po.status === poStatusFilter;
      const matchQ =
        !q ||
        po.id.toLowerCase().includes(q) ||
        po.materialName.toLowerCase().includes(q) ||
        po.supplier.toLowerCase().includes(q);
      return matchSt && matchQ;
    });
  }, [scopedPOs, poStatusFilter, poSearch]);

  const filteredSuppliers = useMemo(() => {
    const q = supSearch.trim().toLowerCase();
    return suppliers.filter(
      (s) =>
        !q ||
        s.name.toLowerCase().includes(q) ||
        s.companyName.toLowerCase().includes(q) ||
        (s.categories || []).some((c) => c.toLowerCase().includes(q))
    );
  }, [suppliers, supSearch]);

  const poBadge = (status) => {
    switch (status) {
      case "Completed":
        return "bg-emerald-100 text-emerald-700";
      case "Partially Received":
        return "bg-sky-100 text-sky-700";
      case "Approved":
        return "bg-blue-100 text-blue-700";
      case "Pending":
        return "bg-amber-100 text-amber-800";
      case "Cancelled":
        return "bg-rose-100 text-rose-700";
      default:
        return "bg-slate-100 text-slate-600";
    }
  };

  return (
    <section className="flex flex-col gap-5">
      <div className="bw-glass-card rounded-[24px] p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex gap-1.5 rounded-xl bg-slate-100 p-1">
            <button
              type="button"
              onClick={() => setSubTab("orders")}
              className={`rounded-lg px-4 py-1.5 text-xs font-bold transition ${
                subTab === "orders" ? "bg-white text-[#1b3b6f] shadow-xs" : "text-slate-600"
              }`}
            >
              Purchase Orders ({scopedPOs.length})
            </button>
            <button
              type="button"
              onClick={() => setSubTab("suppliers")}
              className={`rounded-lg px-4 py-1.5 text-xs font-bold transition ${
                subTab === "suppliers" ? "bg-white text-[#1b3b6f] shadow-xs" : "text-slate-600"
              }`}
            >
              Suppliers Directory ({suppliers.length})
            </button>
          </div>

          {subTab === "orders" ? (
            <button
              type="button"
              onClick={() => onCreatePO()}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#1b3b6f] px-3.5 py-2 text-xs font-bold text-white shadow-sm hover:bg-[#234b8e]"
            >
              <Plus className="h-3.5 w-3.5" /> Create Purchase Order
            </button>
          ) : (
            <button
              type="button"
              onClick={onAddSupplier}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#1b3b6f] px-3.5 py-2 text-xs font-bold text-white shadow-sm hover:bg-[#234b8e]"
            >
              <Plus className="h-3.5 w-3.5" /> Add Supplier
            </button>
          )}
        </div>

        {subTab === "orders" ? (
          <>
            <div className="mb-4 flex flex-wrap items-center gap-2.5">
              <div className="flex min-w-[220px] flex-1 items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2">
                <Search className="h-4 w-4 text-slate-400" />
                <input
                  type="text"
                  value={poSearch}
                  onChange={(e) => setPoSearch(e.target.value)}
                  placeholder="Search PO number, material, or supplier..."
                  className="w-full bg-transparent text-xs font-medium text-slate-800 outline-none"
                />
              </div>
              <select
                value={poStatusFilter}
                onChange={(e) => setPoStatusFilter(e.target.value)}
                className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700 outline-none"
              >
                <option value="All">All PO Statuses</option>
                {PURCHASE_ORDER_STATUSES.map((st) => (
                  <option key={st} value={st}>{st}</option>
                ))}
              </select>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full min-w-[880px] border-collapse text-left">
                <thead>
                  <tr className="border-b border-slate-200/80 text-[11px] font-bold tracking-wider text-slate-400 uppercase">
                    <th className="py-2.5 pr-3">PO Number</th>
                    <th className="py-2.5 pr-3">Material &amp; Project</th>
                    <th className="py-2.5 pr-3">Supplier</th>
                    <th className="py-2.5 pr-3">Ordered / Recv</th>
                    <th className="py-2.5 pr-3">Total Value</th>
                    <th className="py-2.5 pr-3">Expected Date</th>
                    <th className="py-2.5 pr-3">Status</th>
                    <th className="py-2.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs">
                  {filteredPOs.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="py-8 text-center font-semibold text-slate-500">
                        No purchase orders match the selected filter.
                      </td>
                    </tr>
                  ) : (
                    filteredPOs.map((po) => {
                      const canReceive =
                        po.status !== "Completed" &&
                        po.status !== "Cancelled" &&
                        po.receivedQty < po.orderedQty;
                      return (
                        <tr key={po.id} className="hover:bg-blue-50/35">
                          <td className="py-3 pr-3">
                            <div className="font-bold text-slate-900">{po.id}</div>
                            <div className="text-[11px] text-slate-400">Issued {po.createdDate}</div>
                          </td>
                          <td className="py-3 pr-3">
                            <div className="font-bold text-slate-800">{po.materialName}</div>
                            <div className="text-[11px] text-slate-400">{po.projectName}</div>
                          </td>
                          <td className="py-3 pr-3 font-semibold text-slate-700">{po.supplier}</td>
                          <td className="py-3 pr-3">
                            <div className="font-extrabold text-slate-900">
                              {po.receivedQty} / {po.orderedQty} {po.unit}
                            </div>
                          </td>
                          <td className="py-3 pr-3 font-bold text-slate-800">{formatINR(po.totalAmount)}</td>
                          <td className="py-3 pr-3 font-medium text-slate-600">{po.expectedDate}</td>
                          <td className="py-3 pr-3">
                            <span className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-bold ${poBadge(po.status)}`}>
                              {po.status}
                            </span>
                          </td>
                          <td className="py-3 text-right">
                            <div className="inline-flex items-center gap-1.5">
                              {canReceive && (
                                <button
                                  type="button"
                                  onClick={() => onReceivePO(po)}
                                  className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-emerald-700"
                                >
                                  <Truck className="h-3 w-3" /> Record Receipt
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => onEditPO(po)}
                                title="Edit PO"
                                className="rounded-lg bg-slate-100 p-1.5 text-slate-700 hover:bg-blue-100 hover:text-[#1b3b6f]"
                              >
                                <Edit3 className="h-3.5 w-3.5" />
                              </button>
                              {po.status !== "Completed" && po.status !== "Cancelled" && (
                                <button
                                  type="button"
                                  onClick={() => updatePurchaseOrder(po.id, { status: "Cancelled" })}
                                  title="Cancel PO"
                                  className="rounded-lg bg-rose-50 p-1.5 text-rose-600 hover:bg-rose-100"
                                >
                                  <XCircle className="h-3.5 w-3.5" />
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </>
        ) : (
          <>
            <div className="mb-4 flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2">
              <Search className="h-4 w-4 text-slate-400" />
              <input
                type="text"
                value={supSearch}
                onChange={(e) => setSupSearch(e.target.value)}
                placeholder="Search suppliers by company, contact person, or material category..."
                className="w-full bg-transparent text-xs font-medium text-slate-800 outline-none"
              />
            </div>

            <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
              {filteredSuppliers.map((sup) => (
                <div
                  key={sup.id}
                  className="flex flex-col justify-between rounded-2xl border border-slate-100 bg-white/90 p-4 shadow-2xs"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="text-sm font-bold text-slate-900">{sup.companyName}</div>
                        <div className="text-xs font-semibold text-slate-500">
                          {sup.id} &bull; {sup.name}
                        </div>
                      </div>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[10.5px] font-bold ${
                          sup.status === "Preferred"
                            ? "bg-blue-100 text-[#1b3b6f]"
                            : sup.status === "Active"
                            ? "bg-emerald-100 text-emerald-700"
                            : "bg-amber-100 text-amber-800"
                        }`}
                      >
                        {sup.status}
                      </span>
                    </div>

                    <div className="mt-2.5 flex items-center gap-1.5 text-xs text-slate-600">
                      <Phone className="h-3.5 w-3.5 text-slate-400" />
                      {sup.phone}
                    </div>
                    <div className="mt-1 truncate text-xs text-slate-500">{sup.address}</div>

                    <div className="mt-2.5 flex flex-wrap gap-1">
                      {(sup.categories || []).map((cat) => (
                        <span
                          key={cat}
                          className="rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-600"
                        >
                          {cat}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="mt-3 flex items-center justify-end gap-1.5 border-t border-slate-100 pt-2.5">
                    <button
                      type="button"
                      onClick={() => onViewSupplier(sup)}
                      className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2.5 py-1 text-[11px] font-bold text-slate-700 hover:bg-blue-100 hover:text-[#1b3b6f]"
                    >
                      <Eye className="h-3 w-3" /> View
                    </button>
                    <button
                      type="button"
                      onClick={() => onEditSupplier(sup)}
                      className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2.5 py-1 text-[11px] font-bold text-slate-700 hover:bg-blue-100 hover:text-[#1b3b6f]"
                    >
                      <Edit3 className="h-3 w-3" /> Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteSupplier(sup)}
                      className="rounded-lg bg-rose-50 p-1.5 text-rose-600 hover:bg-rose-100"
                      title="Delete Supplier"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </div>
    </section>
  );
}

/* ============================================================================
   MODULE 5: USAGE & WASTAGE TRACKING
   ============================================================================ */
export function UsageWastageSection({
  scopedMaterials,
  scopedTransactions,
  scopedUsageLogs,
  onRecordUsage,
  onRecordWastage,
}) {
  const { projects, showToast } = useBuildWise();
  const todayStr = getLocalDateStr();
  const [dateRange, setDateRange] = useState("30d");
  const [customStart, setCustomStart] = useState(() => addDaysStr(todayStr, -30));
  const [customEnd, setCustomEnd] = useState(() => todayStr);

  const inSelectedDateRange = useMemo(() => {
    const refDate = new Date(`${todayStr}T23:59:59`);
    return (dateVal) => {
      if (!dateVal) return true;
      if (dateRange === "custom") {
        const start = customStart <= customEnd ? customStart : customEnd;
        const end = customStart <= customEnd ? customEnd : customStart;
        return dateVal >= start && dateVal <= end;
      }
      const d = new Date(`${dateVal}T12:00:00`);
      const diffMs = refDate - d;
      const maxDays = dateRange === "7d" ? 7 : dateRange === "30d" ? 30 : 90;
      return diffMs >= 0 && diffMs <= maxDays * 86400000;
    };
  }, [todayStr, dateRange, customStart, customEnd]);

  const filteredLogs = useMemo(
    () => scopedUsageLogs.filter((log) => inSelectedDateRange(log.date)),
    [scopedUsageLogs, inSelectedDateRange]
  );

  const filteredTxns = useMemo(
    () => scopedTransactions.filter((t) => inSelectedDateRange(t.date)),
    [scopedTransactions, inSelectedDateRange]
  );

  const materialLedger = useMemo(() => {
    return scopedMaterials.map((mat) => {
      const matTxns = filteredTxns.filter((t) => t.materialId === mat.id);
      const matLogs = filteredLogs.filter((u) => u.materialId === mat.id);

      const received = matTxns
        .filter((t) => t.type === "Inward")
        .reduce((s, t) => s + Number(t.quantity || 0), 0);
      const issued = matTxns
        .filter((t) => t.type === "Outward")
        .reduce((s, t) => s + Number(t.quantity || 0), 0);
      const returned = matTxns
        .filter((t) => t.type === "Return")
        .reduce((s, t) => s + Number(t.quantity || 0), 0);
      const consumed = matLogs
        .filter((u) => u.type === "Consumed")
        .reduce((s, u) => s + Number(u.quantity || 0), 0);
      const wasted = matLogs
        .filter((u) => u.type === "Wasted")
        .reduce((s, u) => s + Number(u.quantity || 0), 0);

      const baseDenom = issued > 0 ? issued : consumed + wasted;
      const consumptionPct = baseDenom > 0 ? Math.min(100, Math.round((consumed / baseDenom) * 100)) : 0;
      const wastagePct = baseDenom > 0 ? Number(((wasted / baseDenom) * 100).toFixed(1)) : 0;

      return {
        material: mat,
        received: Number(received.toFixed(2)),
        issued: Number(issued.toFixed(2)),
        consumed: Number(consumed.toFixed(2)),
        returned: Number(returned.toFixed(2)),
        wasted: Number(wasted.toFixed(2)),
        remaining: mat.stock,
        consumptionPct,
        wastagePct,
      };
    });
  }, [scopedMaterials, filteredTxns, filteredLogs]);

  const chartData = useMemo(() => {
    return materialLedger
      .filter((r) => r.consumed > 0 || r.wasted > 0)
      .slice(0, 6)
      .map((r) => ({
        name: r.material.name.split("(")[0].trim().slice(0, 14),
        Used: r.consumed,
        Wasted: r.wasted,
      }));
  }, [materialLedger]);

  const trendData = useMemo(() => {
    const byDate = {};
    filteredLogs.forEach((log) => {
      if (!byDate[log.date]) byDate[log.date] = { date: log.date.slice(5), Consumed: 0, Wasted: 0 };
      if (log.type === "Consumed") byDate[log.date].Consumed += Number(log.quantity || 0);
      else byDate[log.date].Wasted += Number(log.quantity || 0);
    });
    return Object.values(byDate).sort((a, b) => a.date.localeCompare(b.date));
  }, [filteredLogs]);

  const projectBreakdown = useMemo(() => {
    return projects.map((proj) => {
      const pLogs = filteredLogs.filter((l) => l.projectId === proj.id);
      const consumedEntries = pLogs.filter((l) => l.type === "Consumed");
      const wastedEntries = pLogs.filter((l) => l.type === "Wasted");
      const consumedQty = consumedEntries.reduce((s, l) => s + Number(l.quantity || 0), 0);
      const wastedQty = wastedEntries.reduce((s, l) => s + Number(l.quantity || 0), 0);
      return {
        id: proj.id,
        name: proj.name,
        entries: pLogs.length,
        consumedQty: Number(consumedQty.toFixed(2)),
        wastedQty: Number(wastedQty.toFixed(2)),
      };
    });
  }, [projects, filteredLogs]);

  const handleExportReport = () => {
    downloadCsv(
      `buildwise-usage-wastage-${new Date().toISOString().slice(0, 10)}.csv`,
      ["Material", "Project", "Unit", "Received", "Issued", "Actual Consumed", "Returned", "Wasted", "Remaining Stock", "Consumption %", "Wastage %"],
      materialLedger.map((r) => [
        r.material.name,
        r.material.projectName,
        r.material.unit,
        r.received,
        r.issued,
        r.consumed,
        r.returned,
        r.wasted,
        r.remaining,
        `${r.consumptionPct}%`,
        `${r.wastagePct}%`,
      ])
    );
    showToast("Usage & Wastage report exported.");
  };

  return (
    <section className="flex flex-col gap-5">
      {/* Header Controls */}
      <div className="bw-glass-card flex flex-wrap items-center justify-between gap-3 rounded-[24px] p-4">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-bold text-slate-600">Date Filter:</span>
          {[
            { id: "7d", label: "Last 7 Days" },
            { id: "30d", label: "Last 30 Days" },
            { id: "90d", label: "Last 3 Months" },
            { id: "custom", label: "Custom Range" },
          ].map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setDateRange(opt.id)}
              className={`rounded-xl px-3 py-1.5 text-xs font-bold transition ${
                dateRange === opt.id
                  ? "bg-[#1b3b6f] text-white"
                  : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
              }`}
            >
              {opt.label}
            </button>
          ))}
          {dateRange === "custom" && (
            <div className="flex items-center gap-1.5">
              <input
                type="date"
                value={customStart}
                onChange={(e) => setCustomStart(e.target.value)}
                className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs font-semibold"
              />
              <span className="text-xs text-slate-400">to</span>
              <input
                type="date"
                value={customEnd}
                onChange={(e) => setCustomEnd(e.target.value)}
                className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs font-semibold"
              />
            </div>
          )}
        </div>

        <div className="no-print flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onRecordUsage}
            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3 py-2 text-xs font-bold text-white hover:bg-emerald-700"
          >
            <CheckCircle2 className="h-3.5 w-3.5" /> Record Consumption
          </button>
          <button
            type="button"
            onClick={onRecordWastage}
            className="inline-flex items-center gap-1.5 rounded-xl bg-amber-600 px-3 py-2 text-xs font-bold text-white hover:bg-amber-700"
          >
            <Flame className="h-3.5 w-3.5" /> Record Wastage
          </button>
          <button
            type="button"
            onClick={handleExportReport}
            className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
          >
            <Download className="h-3.5 w-3.5" /> CSV
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
          >
            <Printer className="h-3.5 w-3.5" /> Print
          </button>
        </div>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="bw-glass-card rounded-[24px] p-5 lg:col-span-6">
          <h3 className="font-display text-base font-bold text-slate-900">
            Material Consumed vs Wasted
          </h3>
          <p className="mb-3 text-xs font-medium text-slate-500">
            Actual consumption logged separately from wastage across active items
          </p>
          <div className="h-[230px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="name" tick={{ fontSize: 11, fill: "#64748b" }} />
                <YAxis tick={{ fontSize: 11, fill: "#64748b" }} />
                <Tooltip contentStyle={{ borderRadius: "12px", fontSize: "12px" }} />
                <Legend wrapperStyle={{ fontSize: "12px" }} />
                <Bar dataKey="Used" name="Consumed" fill="#3b82f6" radius={[6, 6, 0, 0]} />
                <Bar dataKey="Wasted" name="Wasted" fill="#f59e0b" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bw-glass-card rounded-[24px] p-5 lg:col-span-6">
          <h3 className="font-display text-base font-bold text-slate-900">
            Daily Consumption &amp; Wastage Trend
          </h3>
          <p className="mb-3 text-xs font-medium text-slate-500">
            Chronological site log activity within selected date filter
          </p>
          <div className="h-[230px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={trendData} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="date" tick={{ fontSize: 11, fill: "#64748b" }} />
                <YAxis tick={{ fontSize: 11, fill: "#64748b" }} />
                <Tooltip contentStyle={{ borderRadius: "12px", fontSize: "12px" }} />
                <Legend wrapperStyle={{ fontSize: "12px" }} />
                <Area type="monotone" dataKey="Consumed" stroke="#10b981" fill="#d1fae5" strokeWidth={2.5} />
                <Area type="monotone" dataKey="Wasted" stroke="#f59e0b" fill="#fef3c7" strokeWidth={2} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Material-wise Usage & Wastage Table */}
      <div className="bw-glass-card rounded-[24px] p-5">
        <h3 className="font-display mb-3 text-base font-bold text-slate-900">
          Material-Wise Consumption &amp; Reconciliation Ledger
        </h3>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[900px] border-collapse text-left">
            <thead>
              <tr className="border-b border-slate-200/80 text-[11px] font-bold tracking-wider text-slate-400 uppercase">
                <th className="py-2.5 pr-3">Material</th>
                <th className="py-2.5 pr-3">Project</th>
                <th className="py-2.5 pr-3">Received</th>
                <th className="py-2.5 pr-3">Issued</th>
                <th className="py-2.5 pr-3">Actual Consumed</th>
                <th className="py-2.5 pr-3">Returned</th>
                <th className="py-2.5 pr-3">Wasted</th>
                <th className="py-2.5 pr-3">Remaining Stock</th>
                <th className="py-2.5 text-right">Consumption %</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {materialLedger.map((r) => (
                <tr key={r.material.id} className="hover:bg-blue-50/35">
                  <td className="py-2.5 pr-3 font-bold text-slate-900">{r.material.name}</td>
                  <td className="py-2.5 pr-3 font-medium text-slate-600">{r.material.projectName}</td>
                  <td className="py-2.5 pr-3 font-semibold text-emerald-700">
                    {r.received} {r.material.unit}
                  </td>
                  <td className="py-2.5 pr-3 font-semibold text-slate-800">
                    {r.issued} {r.material.unit}
                  </td>
                  <td className="py-2.5 pr-3 font-bold text-blue-700">
                    {r.consumed} {r.material.unit}
                  </td>
                  <td className="py-2.5 pr-3 font-semibold text-sky-700">
                    {r.returned} {r.material.unit}
                  </td>
                  <td className="py-2.5 pr-3 font-bold text-amber-700">
                    {r.wasted} {r.material.unit} ({r.wastagePct}%)
                  </td>
                  <td className="py-2.5 pr-3 font-extrabold text-slate-900">
                    {r.remaining} {r.material.unit}
                  </td>
                  <td className="py-2.5 text-right font-extrabold text-[#1b3b6f]">
                    {r.consumptionPct}%
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Project-wise & Wastage Log Feed */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="bw-glass-card rounded-[24px] p-5 lg:col-span-5">
          <h3 className="font-display mb-3 text-base font-bold text-slate-900">
            Project-Wise Usage Summary
          </h3>
          <div className="flex flex-col gap-2">
            {projectBreakdown.map((p) => (
              <div
                key={p.id}
                className="flex items-center justify-between rounded-2xl border border-slate-100 bg-white/90 px-3.5 py-2.5 text-xs"
              >
                <div>
                  <div className="font-bold text-slate-800">{p.name}</div>
                  <div className="text-[11px] text-slate-400">{p.entries} usage/waste logs</div>
                </div>
                <div className="text-right">
                  <div className="font-bold text-emerald-700">Consumed: {p.consumedQty} units</div>
                  <div className="text-[11px] font-semibold text-amber-700">Wasted: {p.wastedQty} units</div>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="bw-glass-card rounded-[24px] p-5 lg:col-span-7">
          <h3 className="font-display mb-3 text-base font-bold text-slate-900">
            Recent Consumption &amp; Wastage Logs ({filteredLogs.length})
          </h3>
          <div className="flex max-h-64 flex-col gap-2 overflow-y-auto">
            {filteredLogs.map((log) => (
              <div
                key={log.id}
                className="flex items-center justify-between rounded-xl border border-slate-100 bg-white/90 px-3 py-2.5 text-xs"
              >
                <div className="flex items-center gap-2.5">
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10.5px] font-bold ${
                      log.type === "Wasted"
                        ? "bg-amber-100 text-amber-800"
                        : "bg-emerald-100 text-emerald-700"
                    }`}
                  >
                    {log.type}
                  </span>
                  <div>
                    <div className="font-bold text-slate-800">
                      {log.materialName} &mdash; {log.quantity} {log.unit}
                    </div>
                    <div className="text-[11px] text-slate-500">
                      {log.activity} &bull; {log.reason} &bull; {log.projectName}
                    </div>
                  </div>
                </div>
                <div className="text-right text-[11px] font-medium text-slate-400">
                  <div>{log.date}</div>
                  <div>{log.recordedBy}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

/* ============================================================================
   MODULE 6: MATERIAL PLANNER
   ============================================================================ */
export function MaterialPlannerSection({
  scopedPlans,
  onAddPlan,
  onEditPlan,
  onDeletePlan,
  onCreatePOForShortage,
}) {
  const { materials } = useBuildWise();
  const [statusFilter, setStatusFilter] = useState("All");

  const enrichedPlans = useMemo(() => {
    return scopedPlans
      .map((pl) => {
        const mat = materials.find((m) => m.id === pl.materialId);
        const availableQty = mat?.stock ?? 0;
        const avail = getPlanAvailability(pl, availableQty);
        return {
          ...pl,
          material: mat,
          availableQty,
          ...avail,
        };
      })
      .filter((p) => statusFilter === "All" || p.status === statusFilter)
      .sort((a, b) => a.plannedDate.localeCompare(b.plannedDate));
  }, [scopedPlans, materials, statusFilter]);

  const shortageCount = enrichedPlans.filter((p) => p.shortageQty > 0).length;

  return (
    <section className="flex flex-col gap-5">
      <div className="bw-glass-card rounded-[24px] p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-lg font-bold text-slate-900">
              Construction Activity Material Planner
            </h2>
            <p className="text-xs font-medium text-slate-500">
              Forecast requirements for upcoming site stages &bull;{" "}
              <strong className={shortageCount > 0 ? "text-amber-700" : "text-emerald-700"}>
                {shortageCount} shortage warning{shortageCount === 1 ? "" : "s"}
              </strong>
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex rounded-xl border border-slate-200 bg-white p-0.5 text-xs font-bold">
              {["All", "Sufficient", "Shortage", "Critical"].map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setStatusFilter(st)}
                  className={`rounded-lg px-2.5 py-1 transition ${
                    statusFilter === st ? "bg-[#1b3b6f] text-white" : "text-slate-600"
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={onAddPlan}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#1b3b6f] px-3.5 py-2 text-xs font-bold text-white shadow-sm hover:bg-[#234b8e]"
            >
              <Plus className="h-3.5 w-3.5" /> Add Activity Plan
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[880px] border-collapse text-left">
            <thead>
              <tr className="border-b border-slate-200/80 text-[11px] font-bold tracking-wider text-slate-400 uppercase">
                <th className="py-2.5 pr-3">Planned Date</th>
                <th className="py-2.5 pr-3">Activity &amp; Project</th>
                <th className="py-2.5 pr-3">Required Material</th>
                <th className="py-2.5 pr-3">Required Qty</th>
                <th className="py-2.5 pr-3">Available Qty</th>
                <th className="py-2.5 pr-3">Shortage Qty</th>
                <th className="py-2.5 pr-3">Status</th>
                <th className="py-2.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {enrichedPlans.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-8 text-center font-semibold text-slate-500">
                    No planned material requirements match this filter.
                  </td>
                </tr>
              ) : (
                enrichedPlans.map((pl) => (
                  <tr key={pl.id} className="hover:bg-blue-50/35">
                    <td className="py-3 pr-3 font-bold text-slate-700">{pl.plannedDate}</td>
                    <td className="py-3 pr-3">
                      <div className="font-bold text-slate-900">{pl.activityName}</div>
                      <div className="text-[11px] text-slate-400">{pl.projectName}</div>
                    </td>
                    <td className="py-3 pr-3 font-bold text-slate-800">{pl.materialName}</td>
                    <td className="py-3 pr-3 font-bold text-slate-900">
                      {pl.requiredQty} {pl.unit}
                    </td>
                    <td className="py-3 pr-3 font-semibold text-slate-700">
                      {pl.availableQty} {pl.unit}
                    </td>
                    <td className="py-3 pr-3">
                      <span
                        className={`font-extrabold ${
                          pl.shortageQty > 0 ? "text-rose-700" : "text-emerald-700"
                        }`}
                      >
                        {pl.shortageQty} {pl.unit}
                      </span>
                    </td>
                    <td className="py-3 pr-3">
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                          pl.tone === "rose"
                            ? "bg-rose-100 text-rose-700"
                            : pl.tone === "amber"
                            ? "bg-amber-100 text-amber-800"
                            : "bg-emerald-100 text-emerald-700"
                        }`}
                      >
                        {pl.status}
                      </span>
                    </td>
                    <td className="py-3 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        {pl.shortageQty > 0 && pl.material && (
                          <button
                            type="button"
                            onClick={() => onCreatePOForShortage(pl.material, pl.shortageQty, pl)}
                            className="inline-flex items-center gap-1 rounded-lg bg-orange-500 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-orange-600"
                          >
                            <ShoppingCart className="h-3 w-3" /> Order {pl.shortageQty}
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => onEditPlan(pl)}
                          title="Edit Plan"
                          className="rounded-lg bg-slate-100 p-1.5 text-slate-700 hover:bg-blue-100 hover:text-[#1b3b6f]"
                        >
                          <Edit3 className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeletePlan(pl)}
                          title="Delete Plan"
                          className="rounded-lg bg-rose-50 p-1.5 text-rose-600 hover:bg-rose-100"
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
    </section>
  );
}
