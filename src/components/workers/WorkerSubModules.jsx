import React, { useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  BarChart3,
  Calendar,
  CheckCircle2,
  ClipboardList,
  Clock,
  Download,
  Edit3,
  Eye,
  Info,
  MapPin,
  Plus,
  Search,
  Trash2,
  Truck,
  UserCheck,
  Wrench,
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
  ATTENDANCE_STATUSES,
  MACHINERY_CATEGORIES,
  MACHINERY_STATUSES,
  TASK_PRIORITIES,
  TASK_STATUSES,
  addDaysStr,
  computeAttendanceSummary,
  computeAttendanceTrend,
  computeWorkerPerformance,
  exportRowsToCsv,
  getLocalDateStr,
  getMaintenanceUrgency,
} from "../../utils/workerHelpers";
import { MachineryIllustration, TaskBadgeIcon, WorkerAvatar } from "./WorkerArtwork";

/* ============================================================================
   1. MACHINERY MANAGEMENT SECTION
   ============================================================================ */
export function MachinerySection({
  scopedMachinery,
  initialCategory = "All",
  initialSearch = "",
  onOpenAddMachine,
  onViewMachine,
  onEditMachine,
  onDeleteMachine,
  onShowToast,
}) {
  const todayStr = getLocalDateStr();
  const [search, setSearch] = useState(initialSearch);

  useEffect(() => {
    if (initialSearch) setSearch(initialSearch);
  }, [initialSearch]);
  const [categoryFilter, setCategoryFilter] = useState(initialCategory || "All");
  const [statusFilter, setStatusFilter] = useState("All");

  useEffect(() => {
    if (initialCategory) setCategoryFilter(initialCategory);
  }, [initialCategory]);

  useEffect(() => {
    if (initialSearch) setSearch(initialSearch);
  }, [initialSearch]);

  const stats = useMemo(() => {
    const total = scopedMachinery.length;
    const available = scopedMachinery.filter((m) => m.status === "Available").length;
    const inUse = scopedMachinery.filter((m) => m.status === "In Use").length;
    const maintenance = scopedMachinery.filter(
      (m) => m.status === "Under Maintenance" || m.status === "Out of Service"
    ).length;
    const dueAlerts = scopedMachinery.filter((m) => getMaintenanceUrgency(m, todayStr).isDue);
    return { total, available, inUse, maintenance, dueAlerts };
  }, [scopedMachinery, todayStr]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return scopedMachinery.filter((m) => {
      const matchesQ =
        !q ||
        m.id.toLowerCase().includes(q) ||
        m.name.toLowerCase().includes(q) ||
        m.category.toLowerCase().includes(q) ||
        m.registrationNumber.toLowerCase().includes(q) ||
        (m.operatorName || "").toLowerCase().includes(q) ||
        m.projectName.toLowerCase().includes(q);
      const matchesCat = categoryFilter === "All" || m.category === categoryFilter;
      const matchesStatus = statusFilter === "All" || m.status === statusFilter;
      return matchesQ && matchesCat && matchesStatus;
    });
  }, [scopedMachinery, search, categoryFilter, statusFilter]);

  const handleExport = () => {
    exportRowsToCsv(
      `buildwise-machinery-${todayStr}.csv`,
      [
        "Machine ID",
        "Machine Name",
        "Category",
        "Registration No",
        "Assigned Project",
        "Operator",
        "Status",
        "Last Maintenance",
        "Next Maintenance Due",
        "Notes",
      ],
      filtered.map((m) => [
        m.id,
        m.name,
        m.category,
        m.registrationNumber,
        m.projectName,
        m.operatorName || "Unassigned",
        m.status,
        m.lastMaintenanceDate || "",
        m.nextMaintenanceDue || "",
        m.notes || "",
      ])
    );
    onShowToast?.(`Exported ${filtered.length} machinery records to CSV.`);
  };

  const getStatusBadge = (st) => {
    if (st === "Available") return "bg-emerald-50 text-emerald-700 border-emerald-200";
    if (st === "In Use") return "bg-blue-50 text-blue-700 border-blue-200";
    if (st === "Under Maintenance") return "bg-amber-50 text-amber-700 border-amber-200";
    return "bg-rose-50 text-rose-700 border-rose-200";
  };

  return (
    <div className="flex flex-col gap-4">
      {/* KPI Strip */}
      <div className="grid grid-cols-2 gap-3.5 xl:grid-cols-4">
        <div className="bw-glass-card rounded-[20px] p-4">
          <div className="text-xs font-bold text-slate-500">Total Machinery</div>
          <div className="font-display mt-1 text-2xl font-extrabold text-slate-900">
            {stats.total}
          </div>
          <div className="text-[11px] font-semibold text-slate-500">Registered equipment</div>
        </div>
        <div className="bw-glass-card rounded-[20px] border-emerald-100 bg-emerald-50/40 p-4">
          <div className="text-xs font-bold text-emerald-700">Available</div>
          <div className="font-display mt-1 text-2xl font-extrabold text-emerald-800">
            {stats.available}
          </div>
          <div className="text-[11px] font-semibold text-emerald-600">Ready for deployment</div>
        </div>
        <div className="bw-glass-card rounded-[20px] border-blue-100 bg-blue-50/40 p-4">
          <div className="text-xs font-bold text-blue-700">In Use</div>
          <div className="font-display mt-1 text-2xl font-extrabold text-blue-800">
            {stats.inUse}
          </div>
          <div className="text-[11px] font-semibold text-blue-600">Active on site</div>
        </div>
        <div className="bw-glass-card rounded-[20px] border-amber-100 bg-amber-50/40 p-4">
          <div className="text-xs font-bold text-amber-800">Maintenance / Alerts</div>
          <div className="font-display mt-1 text-2xl font-extrabold text-amber-900">
            {stats.dueAlerts.length}
          </div>
          <div className="text-[11px] font-semibold text-amber-700">
            {stats.maintenance} in service / out
          </div>
        </div>
      </div>

      {/* Maintenance Alerts Banner */}
      {stats.dueAlerts.length > 0 && (
        <div className="bw-alert-card rounded-[22px] p-4">
          <div className="mb-2 flex items-center gap-2">
            <Wrench className="h-4 w-4 text-rose-600" />
            <h3 className="font-display text-sm font-bold text-slate-900">
              Machinery Maintenance Alerts ({stats.dueAlerts.length})
            </h3>
          </div>
          <div className="grid grid-cols-1 gap-2 md:grid-cols-2 xl:grid-cols-3">
            {stats.dueAlerts.map((m) => {
              const urg = getMaintenanceUrgency(m, todayStr);
              return (
                <div
                  key={m.id}
                  className="flex items-center justify-between gap-2 rounded-xl bg-white/85 px-3 py-2 text-xs shadow-2xs"
                >
                  <div className="min-w-0">
                    <div className="truncate font-bold text-slate-800">
                      {m.name} ({m.id})
                    </div>
                    <div className="truncate text-[11px] font-medium text-slate-500">
                      {m.projectName} &bull;{" "}
                      <span className={urg.tone === "rose" ? "font-bold text-rose-600" : "font-bold text-amber-700"}>
                        {urg.label}
                      </span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onEditMachine(m)}
                    className="shrink-0 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-bold text-slate-700 hover:bg-slate-50"
                  >
                    Update
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Main Machinery Register */}
      <div className="bw-glass-card rounded-[24px] p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-base font-bold text-slate-900">
              Equipment &amp; Machinery Register ({filtered.length})
            </h2>
            <p className="text-xs font-medium text-slate-500">
              Track machinery availability, operator assignments, and preventive service schedules
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5">
              <Search className="h-3.5 w-3.5 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search machine, ID, reg..."
                className="w-40 bg-transparent text-xs font-medium text-slate-700 outline-none"
              />
            </div>

            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              aria-label="Filter machinery by category"
              className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 outline-none"
            >
              <option value="All">All Categories</option>
              {MACHINERY_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              aria-label="Filter machinery by status"
              className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 outline-none"
            >
              <option value="All">All Statuses</option>
              {MACHINERY_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={handleExport}
              className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-50"
            >
              <Download className="h-3.5 w-3.5" /> Export
            </button>

            <button
              type="button"
              onClick={onOpenAddMachine}
              className="inline-flex items-center gap-1 rounded-xl bg-[#1b3b6f] px-3 py-1.5 text-xs font-bold text-white shadow-xs hover:bg-[#234b8e]"
            >
              <Plus className="h-3.5 w-3.5" /> Add Machine
            </button>
          </div>
        </div>

        {filtered.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-200 py-10 text-center text-xs font-semibold text-slate-500">
            No machinery records match your active filters.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[780px] border-collapse text-left">
              <thead>
                <tr className="border-b border-slate-200/80 text-[11px] font-bold tracking-wider text-slate-400 uppercase">
                  <th className="py-2.5 pr-3">Machine</th>
                  <th className="py-2.5 pr-3">Category &amp; Reg</th>
                  <th className="py-2.5 pr-3">Project</th>
                  <th className="py-2.5 pr-3">Operator</th>
                  <th className="py-2.5 pr-3">Status</th>
                  <th className="py-2.5 pr-3">Maintenance Due</th>
                  <th className="py-2.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-[12.5px]">
                {filtered.map((m) => {
                  const urg = getMaintenanceUrgency(m, todayStr);
                  return (
                    <tr key={m.id} className="transition hover:bg-amber-50/30">
                      <td className="py-3 pr-3">
                        <div className="flex items-center gap-2.5">
                          <MachineryIllustration category={m.category} className="h-9 w-12 shrink-0" />
                          <div>
                            <div className="font-bold text-slate-900">{m.name}</div>
                            <div className="font-mono text-[11px] font-semibold text-slate-400">
                              {m.id}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 pr-3">
                        <div className="font-semibold text-slate-700">{m.category}</div>
                        <div className="text-[11px] text-slate-400">{m.registrationNumber}</div>
                      </td>
                      <td className="py-3 pr-3 text-xs font-semibold text-slate-600">
                        {m.projectName}
                      </td>
                      <td className="py-3 pr-3 text-xs font-semibold text-slate-700">
                        {m.operatorName || "Unassigned"}
                      </td>
                      <td className="py-3 pr-3">
                        <span
                          className={`inline-flex rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${getStatusBadge(
                            m.status
                          )}`}
                        >
                          {m.status}
                        </span>
                      </td>
                      <td className="py-3 pr-3">
                        <div className="text-xs font-bold text-slate-700">
                          {m.nextMaintenanceDue || "Not set"}
                        </div>
                        <div
                          className={`text-[10.5px] font-bold ${
                            urg.tone === "rose"
                              ? "text-rose-600"
                              : urg.tone === "amber"
                              ? "text-amber-600"
                              : "text-emerald-600"
                          }`}
                        >
                          {urg.label}
                        </div>
                      </td>
                      <td className="py-3 text-right">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => onViewMachine(m)}
                            title="View machine"
                            className="rounded-lg p-1.5 text-slate-500 hover:bg-blue-50 hover:text-blue-700"
                          >
                            <Eye className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onEditMachine(m)}
                            title="Edit machine"
                            className="rounded-lg p-1.5 text-slate-500 hover:bg-violet-50 hover:text-violet-700"
                          >
                            <Edit3 className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteMachine(m)}
                            title="Delete machine"
                            className="rounded-lg p-1.5 text-slate-500 hover:bg-rose-50 hover:text-rose-600"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

/* ============================================================================
   2. ATTENDANCE MANAGEMENT SECTION
   ============================================================================ */
export function AttendanceSection({
  scopedWorkers,
  attendanceRecords,
  onMarkAttendanceModal,
  onEditAttendanceModal,
  onUpsertAttendance,
  onShowToast,
}) {
  const todayStr = getLocalDateStr();
  const [selectedDate, setSelectedDate] = useState(todayStr);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [chartRange, setChartRange] = useState("7d");
  const [historyFilterDate, setHistoryFilterDate] = useState("");

  const summary = useMemo(
    () => computeAttendanceSummary(scopedWorkers, attendanceRecords, selectedDate),
    [scopedWorkers, attendanceRecords, selectedDate]
  );

  const trendData = useMemo(
    () => computeAttendanceTrend(scopedWorkers, attendanceRecords, chartRange, selectedDate),
    [scopedWorkers, attendanceRecords, chartRange, selectedDate]
  );

  const dayRecordByWorker = useMemo(() => {
    const map = new Map();
    attendanceRecords
      .filter((r) => r.date === selectedDate)
      .forEach((r) => map.set(r.workerId, r));
    return map;
  }, [attendanceRecords, selectedDate]);

  const dailyRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return scopedWorkers
      .map((w) => ({
        worker: w,
        record: dayRecordByWorker.get(w.id) || null,
      }))
      .filter(({ worker, record }) => {
        const matchesQ =
          !q ||
          worker.fullName.toLowerCase().includes(q) ||
          worker.id.toLowerCase().includes(q) ||
          worker.role.toLowerCase().includes(q);
        const currentStatus = record?.status || "Unmarked";
        const matchesStatus = statusFilter === "All" || currentStatus === statusFilter;
        return matchesQ && matchesStatus;
      });
  }, [scopedWorkers, dayRecordByWorker, search, statusFilter]);

  const scopedWorkerIds = useMemo(
    () => new Set(scopedWorkers.map((w) => w.id)),
    [scopedWorkers]
  );

  const { historyRows, totalHistoryMatches } = useMemo(() => {
    const q = search.trim().toLowerCase();
    const matched = attendanceRecords
      .filter((r) => {
        if (!scopedWorkerIds.has(r.workerId)) return false;
        if (historyFilterDate && r.date !== historyFilterDate) return false;
        if (
          q &&
          !r.workerName.toLowerCase().includes(q) &&
          !r.workerId.toLowerCase().includes(q) &&
          !r.role.toLowerCase().includes(q)
        ) {
          return false;
        }
        return true;
      })
      .sort((a, b) => b.date.localeCompare(a.date) || a.workerId.localeCompare(b.workerId));
    return {
      historyRows: matched.slice(0, 40),
      totalHistoryMatches: matched.length,
    };
  }, [attendanceRecords, scopedWorkerIds, historyFilterDate, search]);

  const handleExportAttendance = () => {
    const rowsToExport = attendanceRecords
      .filter((r) => scopedWorkerIds.has(r.workerId))
      .sort((a, b) => b.date.localeCompare(a.date));
    exportRowsToCsv(
      `buildwise-attendance-${selectedDate}.csv`,
      ["Date", "Worker ID", "Worker Name", "Role", "Project", "Status", "Shift", "Check-In", "Notes"],
      rowsToExport.map((r) => [
        r.date,
        r.workerId,
        r.workerName,
        r.role,
        r.projectName,
        r.status,
        r.shift,
        r.checkInTime || "",
        r.notes || "",
      ])
    );
    onShowToast?.(`Exported ${rowsToExport.length} attendance records to CSV.`);
  };

  return (
    <div className="flex flex-col gap-4">
      {/* Summary KPIs */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-5">
        <div className="bw-glass-card rounded-[20px] p-4">
          <div className="text-xs font-bold text-slate-500">Total Workers</div>
          <div className="font-display mt-1 text-2xl font-extrabold text-slate-900">
            {summary.totalWorkers}
          </div>
          <div className="text-[11px] font-medium text-slate-400">Date: {selectedDate}</div>
        </div>
        <div className="bw-glass-card rounded-[20px] border-emerald-100 bg-emerald-50/40 p-4">
          <div className="text-xs font-bold text-emerald-700">Present</div>
          <div className="font-display mt-1 text-2xl font-extrabold text-emerald-800">
            {summary.present}
          </div>
          <div className="text-[11px] font-semibold text-emerald-600">
            +{summary.halfDay} Half Day
          </div>
        </div>
        <div className="bw-glass-card rounded-[20px] border-rose-100 bg-rose-50/40 p-4">
          <div className="text-xs font-bold text-rose-700">Absent</div>
          <div className="font-display mt-1 text-2xl font-extrabold text-rose-800">
            {summary.absent}
          </div>
          <div className="text-[11px] font-semibold text-rose-600">
            {summary.unmarked} unmarked
          </div>
        </div>
        <div className="bw-glass-card rounded-[20px] border-amber-100 bg-amber-50/40 p-4">
          <div className="text-xs font-bold text-amber-800">On Leave</div>
          <div className="font-display mt-1 text-2xl font-extrabold text-amber-900">
            {summary.onLeave}
          </div>
          <div className="text-[11px] font-semibold text-amber-700">Approved absence</div>
        </div>
        <div className="bw-glass-card col-span-2 rounded-[20px] border-violet-100 bg-violet-50/45 p-4 sm:col-span-1">
          <div className="text-xs font-bold text-violet-700">Attendance %</div>
          <div className="font-display mt-1 text-2xl font-extrabold text-violet-900">
            {summary.attendancePct}%
          </div>
          <div className="text-[11px] font-semibold text-violet-600">
            (Present + 0.5×Half) / Total
          </div>
        </div>
      </div>

      {/* Attendance Overview Chart */}
      <div className="bw-glass-card rounded-[24px] p-5">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-base font-bold text-slate-900">
              Attendance Trend Overview
            </h2>
            <p className="text-xs font-medium text-slate-500">
              Actual recorded Present vs Absent/Leave headcount ending {selectedDate}
            </p>
          </div>
          <select
            value={chartRange}
            onChange={(e) => setChartRange(e.target.value)}
            aria-label="Select attendance trend range"
            className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 outline-none"
          >
            <option value="7d">Last 7 Days</option>
            <option value="30d">Last 30 Days</option>
            <option value="month">This Month</option>
          </select>
        </div>

        <div className="h-[220px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={trendData} margin={{ top: 8, right: 16, left: -20, bottom: 0 }}>
              <defs>
                <linearGradient id="attTabPresent" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#10b981" stopOpacity={0.22} />
                  <stop offset="100%" stopColor="#10b981" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
              <XAxis
                dataKey="label"
                tick={{ fontSize: 11, fill: "#64748b" }}
                interval={chartRange === "30d" ? 4 : chartRange === "month" ? 2 : 0}
              />
              <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: "#64748b" }} />
              <Tooltip
                contentStyle={{
                  borderRadius: "12px",
                  border: "1px solid #e2e8f0",
                  fontSize: "12px",
                }}
              />
              <Legend wrapperStyle={{ fontSize: "12px" }} />
              <Area
                type="monotone"
                dataKey="Present"
                stroke="#10b981"
                strokeWidth={2.5}
                fill="url(#attTabPresent)"
              />
              <Area
                type="monotone"
                dataKey="Absent"
                name="Absent / On Leave"
                stroke="#ef4444"
                strokeWidth={2}
                fillOpacity={0}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Daily Attendance Roster & Marking */}
      <div className="bw-glass-card rounded-[24px] p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-base font-bold text-slate-900">
              Daily Attendance Sheet ({selectedDate})
            </h2>
            <p className="text-xs font-medium text-slate-500">
              Click a status button to mark or edit attendance. Duplicate worker-date entries are prevented.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <input
              type="date"
              max={todayStr}
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value || todayStr)}
              aria-label="Attendance date"
              className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 outline-none"
            />
            <div className="flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5">
              <Search className="h-3.5 w-3.5 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search worker..."
                className="w-36 bg-transparent text-xs font-medium text-slate-700 outline-none"
              />
            </div>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              aria-label="Filter attendance status"
              className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 outline-none"
            >
              <option value="All">All Statuses</option>
              {ATTENDANCE_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
              <option value="Unmarked">Unmarked</option>
            </select>
            <button
              type="button"
              onClick={handleExportAttendance}
              className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-50"
            >
              <Download className="h-3.5 w-3.5" /> Export
            </button>
            <button
              type="button"
              onClick={() => onMarkAttendanceModal(selectedDate)}
              className="inline-flex items-center gap-1 rounded-xl bg-[#1b3b6f] px-3 py-1.5 text-xs font-bold text-white shadow-xs hover:bg-[#234b8e]"
            >
              <Plus className="h-3.5 w-3.5" /> Mark Attendance
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[740px] border-collapse text-left">
            <thead>
              <tr className="border-b border-slate-200/80 text-[11px] font-bold tracking-wider text-slate-400 uppercase">
                <th className="py-2.5 pr-3">Worker</th>
                <th className="py-2.5 pr-3">Role &amp; Project</th>
                <th className="py-2.5 pr-3">Current Status</th>
                <th className="py-2.5 pr-3">Mark / Update Status</th>
                <th className="py-2.5 text-right">Edit Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-[12.5px]">
              {dailyRows.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-8 text-center text-xs font-semibold text-slate-500">
                    No workers found for the selected filter.
                  </td>
                </tr>
              ) : (
                dailyRows.map(({ worker, record }) => {
                  const activeSt = record?.status || "";
                  return (
                    <tr key={worker.id} className="hover:bg-slate-50/70">
                      <td className="py-2.5 pr-3">
                        <div className="flex items-center gap-2.5">
                          <WorkerAvatar
                            name={worker.fullName}
                            photoUrl={worker.photoUrl}
                            id={worker.id}
                            size="sm"
                          />
                          <div>
                            <div className="font-bold text-slate-800">{worker.fullName}</div>
                            <div className="font-mono text-[10.5px] text-slate-400">
                              {worker.id}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="py-2.5 pr-3">
                        <div className="font-semibold text-slate-700">{worker.role}</div>
                        <div className="text-[11px] text-slate-400">{worker.projectName}</div>
                      </td>
                      <td className="py-2.5 pr-3">
                        {record ? (
                          <span
                            className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                              record.status === "Present"
                                ? "bg-emerald-100 text-emerald-700"
                                : record.status === "Half Day"
                                ? "bg-sky-100 text-sky-700"
                                : record.status === "On Leave"
                                ? "bg-amber-100 text-amber-700"
                                : "bg-rose-100 text-rose-700"
                            }`}
                          >
                            {record.status}
                          </span>
                        ) : (
                          <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold text-slate-500">
                            Not Marked
                          </span>
                        )}
                      </td>
                      <td className="py-2.5 pr-3">
                        <div className="inline-flex flex-wrap gap-1">
                          {ATTENDANCE_STATUSES.map((st) => {
                            const isSelected = activeSt === st;
                            const activeStyle =
                              st === "Present"
                                ? "bg-emerald-600 text-white border-emerald-600"
                                : st === "Half Day"
                                ? "bg-sky-600 text-white border-sky-600"
                                : st === "On Leave"
                                ? "bg-amber-500 text-white border-amber-500"
                                : "bg-rose-600 text-white border-rose-600";
                            return (
                              <button
                                key={st}
                                type="button"
                                onClick={() => onUpsertAttendance(worker.id, selectedDate, st)}
                                className={`rounded-lg border px-2 py-1 text-[11px] font-bold transition ${
                                  isSelected
                                    ? activeStyle
                                    : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                                }`}
                              >
                                {st}
                              </button>
                            );
                          })}
                        </div>
                      </td>
                      <td className="py-2.5 text-right">
                        {record ? (
                          <button
                            type="button"
                            onClick={() => onEditAttendanceModal(record)}
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-bold text-slate-700 hover:bg-slate-50"
                          >
                            <Edit3 className="h-3 w-3" /> Edit
                          </button>
                        ) : (
                          <span className="text-[11px] text-slate-400">Select status</span>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Attendance History Log */}
      <div className="bw-glass-card rounded-[24px] p-5">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="font-display text-sm font-bold text-slate-900">
              Attendance History Log
            </h3>
            <p className="text-xs text-slate-500">
              {totalHistoryMatches > 40
                ? `Showing latest 40 of ${totalHistoryMatches} recorded attendance entries`
                : `Showing ${historyRows.length} recorded attendance entries across dates`}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <input
              type="date"
              max={todayStr}
              value={historyFilterDate}
              onChange={(e) => setHistoryFilterDate(e.target.value)}
              aria-label="Filter history by date"
              className="rounded-xl border border-slate-200 bg-white px-3 py-1 text-xs font-bold text-slate-700 outline-none"
            />
            {historyFilterDate && (
              <button
                type="button"
                onClick={() => setHistoryFilterDate("")}
                className="text-xs font-bold text-violet-700 hover:underline"
              >
                Clear
              </button>
            )}
          </div>
        </div>

        <div className="max-h-72 overflow-y-auto">
          <table className="w-full min-w-[650px] border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-[10.5px] font-bold text-slate-400 uppercase">
                <th className="py-2 pr-3">Date</th>
                <th className="py-2 pr-3">Worker</th>
                <th className="py-2 pr-3">Project</th>
                <th className="py-2 pr-3">Shift</th>
                <th className="py-2 pr-3">Status</th>
                <th className="py-2 pr-3">Notes</th>
                <th className="py-2 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {historyRows.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-6 text-center text-xs font-semibold text-slate-500">
                    No attendance history entries match your current filter.
                  </td>
                </tr>
              ) : (
                historyRows.map((rec) => (
                  <tr key={rec.id}>
                    <td className="py-2 pr-3 font-mono font-semibold text-slate-600">{rec.date}</td>
                    <td className="py-2 pr-3 font-bold text-slate-800">
                      {rec.workerName} <span className="font-normal text-slate-400">({rec.workerId})</span>
                    </td>
                    <td className="py-2 pr-3 text-slate-600">{rec.projectName}</td>
                    <td className="py-2 pr-3 text-slate-600">{rec.shift}</td>
                    <td className="py-2 pr-3 font-bold text-slate-800">{rec.status}</td>
                    <td className="max-w-[160px] truncate py-2 pr-3 text-slate-500">
                      {rec.notes || "—"}
                    </td>
                    <td className="py-2 text-right">
                      <button
                        type="button"
                        onClick={() => onEditAttendanceModal(rec)}
                        className="text-xs font-bold text-violet-700 hover:underline"
                      >
                        Edit
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

/* ============================================================================
   3. WORK ALLOCATION SECTION
   ============================================================================ */
export function WorkAllocationSection({
  scopedAllocations,
  initialSearch = "",
  onOpenAssignWork,
  onEditAllocation,
  onDeleteAllocation,
  onUpdateAllocationStatus,
  onShowToast,
}) {
  const todayStr = getLocalDateStr();
  const [search, setSearch] = useState(initialSearch);

  useEffect(() => {
    if (initialSearch) setSearch(initialSearch);
  }, [initialSearch]);
  const [viewMode, setViewMode] = useState("All"); // All | Active | Completed
  const [statusFilter, setStatusFilter] = useState("All");
  const [priorityFilter, setPriorityFilter] = useState("All");

  const stats = useMemo(() => {
    const total = scopedAllocations.length;
    const assigned = scopedAllocations.filter((t) => t.status === "Assigned").length;
    const inProgress = scopedAllocations.filter((t) => t.status === "In Progress").length;
    const completed = scopedAllocations.filter((t) => t.status === "Completed").length;
    const overdue = scopedAllocations.filter(
      (t) => t.status !== "Completed" && t.dueDate && t.dueDate < todayStr
    ).length;
    return { total, assigned, inProgress, completed, overdue };
  }, [scopedAllocations, todayStr]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return scopedAllocations.filter((t) => {
      const matchesView =
        viewMode === "All" ||
        (viewMode === "Active" && t.status !== "Completed") ||
        (viewMode === "Completed" && t.status === "Completed");
      const matchesStatus = statusFilter === "All" || t.status === statusFilter;
      const matchesPriority = priorityFilter === "All" || t.priority === priorityFilter;
      const matchesQ =
        !q ||
        t.id.toLowerCase().includes(q) ||
        t.taskName.toLowerCase().includes(q) ||
        t.location.toLowerCase().includes(q) ||
        t.projectName.toLowerCase().includes(q) ||
        (t.assignedWorkerNames || []).some((n) => n.toLowerCase().includes(q));
      return matchesView && matchesStatus && matchesPriority && matchesQ;
    });
  }, [scopedAllocations, viewMode, statusFilter, priorityFilter, search]);

  const handleExport = () => {
    exportRowsToCsv(
      `buildwise-work-allocations-${todayStr}.csv`,
      [
        "Task ID",
        "Task Name",
        "Project",
        "Location",
        "Assigned Workers",
        "Start Date",
        "Due Date",
        "Priority",
        "Status",
        "Description",
      ],
      filtered.map((t) => [
        t.id,
        t.taskName,
        t.projectName,
        t.location,
        (t.assignedWorkerNames || []).join("; "),
        t.startDate,
        t.dueDate,
        t.priority,
        t.status,
        t.description || "",
      ])
    );
    onShowToast?.(`Exported ${filtered.length} work allocation records to CSV.`);
  };

  const priorityBadge = (p) => {
    if (p === "Urgent") return "bg-rose-100 text-rose-700";
    if (p === "High") return "bg-amber-100 text-amber-800";
    if (p === "Medium") return "bg-sky-100 text-sky-700";
    return "bg-slate-100 text-slate-600";
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 xl:grid-cols-5">
        <div className="bw-glass-card rounded-[20px] p-4">
          <div className="text-xs font-bold text-slate-500">Total Tasks</div>
          <div className="font-display mt-1 text-2xl font-extrabold text-slate-900">
            {stats.total}
          </div>
        </div>
        <div className="bw-glass-card rounded-[20px] border-violet-100 bg-violet-50/40 p-4">
          <div className="text-xs font-bold text-violet-700">Assigned</div>
          <div className="font-display mt-1 text-2xl font-extrabold text-violet-900">
            {stats.assigned}
          </div>
        </div>
        <div className="bw-glass-card rounded-[20px] border-sky-100 bg-sky-50/40 p-4">
          <div className="text-xs font-bold text-sky-700">In Progress</div>
          <div className="font-display mt-1 text-2xl font-extrabold text-sky-900">
            {stats.inProgress}
          </div>
        </div>
        <div className="bw-glass-card rounded-[20px] border-emerald-100 bg-emerald-50/40 p-4">
          <div className="text-xs font-bold text-emerald-700">Completed</div>
          <div className="font-display mt-1 text-2xl font-extrabold text-emerald-900">
            {stats.completed}
          </div>
        </div>
        <div className="bw-glass-card col-span-2 rounded-[20px] border-rose-100 bg-rose-50/40 p-4 sm:col-span-1">
          <div className="text-xs font-bold text-rose-700">Overdue</div>
          <div className="font-display mt-1 text-2xl font-extrabold text-rose-800">
            {stats.overdue}
          </div>
        </div>
      </div>

      <div className="bw-glass-card rounded-[24px] p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="font-display mr-2 text-base font-bold text-slate-900">
              Work Allocations ({filtered.length})
            </h2>
            <div className="flex rounded-xl border border-slate-200 bg-white p-0.5 text-xs font-bold">
              {["All", "Active", "Completed"].map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setViewMode(m)}
                  className={`rounded-lg px-3 py-1 transition ${
                    viewMode === m ? "bg-[#1b3b6f] text-white" : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  {m}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5">
              <Search className="h-3.5 w-3.5 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search task, worker, block..."
                className="w-40 bg-transparent text-xs font-medium text-slate-700 outline-none"
              />
            </div>

            <select
              value={priorityFilter}
              onChange={(e) => setPriorityFilter(e.target.value)}
              aria-label="Filter tasks by priority"
              className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 outline-none"
            >
              <option value="All">All Priorities</option>
              {TASK_PRIORITIES.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              aria-label="Filter tasks by status"
              className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 outline-none"
            >
              <option value="All">All Statuses</option>
              {TASK_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={handleExport}
              className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-50"
            >
              <Download className="h-3.5 w-3.5" /> Export
            </button>

            <button
              type="button"
              onClick={onOpenAssignWork}
              className="inline-flex items-center gap-1 rounded-xl bg-[#1b3b6f] px-3 py-1.5 text-xs font-bold text-white shadow-xs hover:bg-[#234b8e]"
            >
              <Plus className="h-3.5 w-3.5" /> Assign Work
            </button>
          </div>
        </div>

        {filtered.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-200 py-10 text-center text-xs font-semibold text-slate-500">
            No work allocations match your current filters.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[820px] border-collapse text-left">
              <thead>
                <tr className="border-b border-slate-200/80 text-[11px] font-bold tracking-wider text-slate-400 uppercase">
                  <th className="py-2.5 pr-3">Task &amp; Location</th>
                  <th className="py-2.5 pr-3">Assigned Workers</th>
                  <th className="py-2.5 pr-3">Project</th>
                  <th className="py-2.5 pr-3">Schedule</th>
                  <th className="py-2.5 pr-3">Priority</th>
                  <th className="py-2.5 pr-3">Status</th>
                  <th className="py-2.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-[12.5px]">
                {filtered.map((task) => {
                  const isOverdue =
                    task.status !== "Completed" && task.dueDate && task.dueDate < todayStr;

                  return (
                    <tr key={task.id} className="transition hover:bg-violet-50/30">
                      <td className="py-3 pr-3">
                        <div className="flex items-start gap-2.5">
                          <TaskBadgeIcon taskName={task.taskName} />
                          <div>
                            <div className="font-bold text-slate-900">
                              {task.taskName}{" "}
                              <span className="font-mono text-[10.5px] font-semibold text-slate-400">
                                ({task.id})
                              </span>
                            </div>
                            <div className="flex items-center gap-1 text-[11px] font-medium text-slate-500">
                              <MapPin className="h-3 w-3 text-slate-400" />
                              {task.location}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 pr-3">
                        <div className="flex flex-wrap gap-1">
                          {(task.assignedWorkerNames || []).map((name, i) => (
                            <span
                              key={`${task.id}-${i}`}
                              className="rounded-lg bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-700"
                            >
                              {name}
                            </span>
                          ))}
                        </div>
                      </td>
                      <td className="py-3 pr-3 text-xs font-semibold text-slate-600">
                        {task.projectName}
                      </td>
                      <td className="py-3 pr-3 text-xs">
                        <div className="font-semibold text-slate-700">
                          {task.startDate} &rarr; {task.dueDate}
                        </div>
                        {isOverdue && (
                          <span className="inline-flex items-center gap-1 text-[10.5px] font-bold text-rose-600">
                            <AlertTriangle className="h-3 w-3" /> Overdue
                          </span>
                        )}
                      </td>
                      <td className="py-3 pr-3">
                        <span
                          className={`inline-flex rounded-lg px-2 py-0.5 text-[11px] font-bold ${priorityBadge(
                            task.priority
                          )}`}
                        >
                          {task.priority}
                        </span>
                      </td>
                      <td className="py-3 pr-3">
                        <select
                          value={task.status}
                          onChange={(e) => onUpdateAllocationStatus(task.id, e.target.value)}
                          aria-label={`Update status for ${task.taskName}`}
                          className="rounded-xl border border-slate-200 bg-white px-2.5 py-1 text-xs font-bold text-slate-700 outline-none"
                        >
                          {TASK_STATUSES.map((s) => (
                            <option key={s} value={s}>
                              {s}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="py-3 text-right">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => onEditAllocation(task)}
                            title="Edit task"
                            className="rounded-lg p-1.5 text-slate-500 hover:bg-violet-50 hover:text-violet-700"
                          >
                            <Edit3 className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteAllocation(task)}
                            title="Delete task"
                            className="rounded-lg p-1.5 text-slate-500 hover:bg-rose-50 hover:text-rose-600"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

/* ============================================================================
   4. PERFORMANCE MANAGEMENT SECTION (Transparent Calculations Only)
   ============================================================================ */
export function PerformanceSection({
  scopedWorkers,
  attendanceRecords,
  scopedAllocations,
  onViewWorker,
  onShowToast,
}) {
  const todayStr = getLocalDateStr();
  const [rangePreset, setRangePreset] = useState("all"); // all | 7d | 30d | month | custom
  const [customStart, setCustomStart] = useState(addDaysStr(todayStr, -29));
  const [customEnd, setCustomEnd] = useState(todayStr);
  const [search, setSearch] = useState("");

  const { startDate, endDate } = useMemo(() => {
    if (rangePreset === "7d") {
      return { startDate: addDaysStr(todayStr, -6), endDate: todayStr };
    }
    if (rangePreset === "30d") {
      return { startDate: addDaysStr(todayStr, -29), endDate: todayStr };
    }
    if (rangePreset === "month") {
      return { startDate: `${todayStr.slice(0, 8)}01`, endDate: todayStr };
    }
    if (rangePreset === "custom") {
      if (customStart && customEnd && customStart > customEnd) {
        return { startDate: customEnd, endDate: customStart };
      }
      return { startDate: customStart, endDate: customEnd };
    }
    return { startDate: "", endDate: "" };
  }, [rangePreset, customStart, customEnd, todayStr]);

  const rows = useMemo(() => {
    const perf = computeWorkerPerformance(
      scopedWorkers,
      attendanceRecords,
      scopedAllocations,
      { startDate, endDate }
    );
    const q = search.trim().toLowerCase();
    return perf.filter(
      (r) =>
        !q ||
        r.worker.fullName.toLowerCase().includes(q) ||
        r.worker.id.toLowerCase().includes(q) ||
        r.worker.role.toLowerCase().includes(q)
    );
  }, [scopedWorkers, attendanceRecords, scopedAllocations, startDate, endDate, search]);

  const aggregate = useMemo(() => {
    const withAtt = rows.filter((r) => r.attendancePct !== null);
    const avgAttendance = withAtt.length
      ? Math.round(withAtt.reduce((s, r) => s + r.attendancePct, 0) / withAtt.length)
      : 0;
    const totalAssigned = rows.reduce((s, r) => s + r.tasksAssigned, 0);
    const totalCompleted = rows.reduce((s, r) => s + r.tasksCompleted, 0);
    const totalPending = rows.reduce((s, r) => s + r.pendingTasks, 0);
    const overallCompletionRate = totalAssigned
      ? Math.round((totalCompleted / totalAssigned) * 100)
      : 0;
    return { avgAttendance, totalAssigned, totalCompleted, totalPending, overallCompletionRate };
  }, [rows]);

  const chartData = useMemo(
    () =>
      rows.slice(0, 8).map((r) => ({
        name: r.worker.fullName.split(" ")[0],
        "Attendance %": r.attendancePct ?? 0,
        "Completion %": r.completionRate ?? 0,
      })),
    [rows]
  );

  const handleExportPerformance = () => {
    exportRowsToCsv(
      `buildwise-worker-performance-${todayStr}.csv`,
      [
        "Worker ID",
        "Full Name",
        "Role",
        "Project",
        "Recorded Days",
        "Present Days",
        "Half Days",
        "Absent Days",
        "Leave Days",
        "Attendance %",
        "Tasks Assigned",
        "Tasks Completed",
        "Pending Tasks",
        "Completion Rate %",
        "Work Participation %",
      ],
      rows.map((r) => [
        r.worker.id,
        r.worker.fullName,
        r.worker.role,
        r.worker.projectName,
        r.totalDays,
        r.presentDays,
        r.halfDays,
        r.absentDays,
        r.leaveDays,
        r.attendancePct !== null ? `${r.attendancePct}%` : "N/A",
        r.tasksAssigned,
        r.tasksCompleted,
        r.pendingTasks,
        r.completionRate !== null ? `${r.completionRate}%` : "N/A",
        r.workParticipationPct !== null ? `${r.workParticipationPct}%` : "N/A",
      ])
    );
    onShowToast?.(`Exported performance summary for ${rows.length} workers.`);
  };

  return (
    <div className="flex flex-col gap-4">
      {/* Transparent Formula Banner */}
      <div className="bw-glass-card flex flex-wrap items-center justify-between gap-3 rounded-[20px] border-blue-100 bg-blue-50/50 px-4 py-3 text-xs text-slate-700">
        <div className="flex items-center gap-2">
          <Info className="h-4 w-4 shrink-0 text-blue-600" />
          <span>
            <strong>Transparent Metrics:</strong> Attendance % ={" "}
            <code>(Present + 0.5 × Half Day) / Recorded Days</code> &bull; Completion Rate ={" "}
            <code>Completed Tasks / Tasks Assigned</code> &bull; Participation ={" "}
            <code>Active Site Days / Recorded Days</code>
          </span>
        </div>
      </div>

      {/* Aggregate KPIs */}
      <div className="grid grid-cols-2 gap-3.5 xl:grid-cols-4">
        <div className="bw-glass-card rounded-[20px] p-4">
          <div className="text-xs font-bold text-slate-500">Avg Attendance Rate</div>
          <div className="font-display mt-1 text-2xl font-extrabold text-emerald-700">
            {aggregate.avgAttendance}%
          </div>
          <div className="text-[11px] text-slate-400">Across {rows.length} workers</div>
        </div>
        <div className="bw-glass-card rounded-[20px] p-4">
          <div className="text-xs font-bold text-slate-500">Tasks Assigned</div>
          <div className="font-display mt-1 text-2xl font-extrabold text-slate-900">
            {aggregate.totalAssigned}
          </div>
          <div className="text-[11px] text-slate-400">In selected date range</div>
        </div>
        <div className="bw-glass-card rounded-[20px] p-4">
          <div className="text-xs font-bold text-slate-500">Tasks Completed</div>
          <div className="font-display mt-1 text-2xl font-extrabold text-blue-700">
            {aggregate.totalCompleted}
          </div>
          <div className="text-[11px] text-slate-400">{aggregate.totalPending} pending</div>
        </div>
        <div className="bw-glass-card rounded-[20px] p-4">
          <div className="text-xs font-bold text-slate-500">Overall Completion Rate</div>
          <div className="font-display mt-1 text-2xl font-extrabold text-violet-700">
            {aggregate.totalAssigned ? `${aggregate.overallCompletionRate}%` : "N/A"}
          </div>
          <div className="text-[11px] text-slate-400">Verified task outcomes</div>
        </div>
      </div>

      {/* Comparison Chart */}
      {chartData.length > 0 && (
        <div className="bw-glass-card rounded-[24px] p-5">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-base font-bold text-slate-900">
                Attendance &amp; Task Completion Comparison
              </h2>
              <p className="text-xs text-slate-500">
                Computed directly from stored attendance and work allocation logs
              </p>
            </div>
          </div>
          <div className="h-[210px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 8, right: 16, left: -16, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis dataKey="name" tick={{ fontSize: 11, fill: "#64748b" }} />
                <YAxis domain={[0, 100]} unit="%" tick={{ fontSize: 11, fill: "#64748b" }} />
                <Tooltip
                  contentStyle={{
                    borderRadius: "12px",
                    border: "1px solid #e2e8f0",
                    fontSize: "12px",
                  }}
                />
                <Legend wrapperStyle={{ fontSize: "12px" }} />
                <Bar dataKey="Attendance %" fill="#10b981" radius={[6, 6, 0, 0]} />
                <Bar dataKey="Completion %" fill="#6d28d9" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {/* Performance Table */}
      <div className="bw-glass-card rounded-[24px] p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-base font-bold text-slate-900">
              Worker Performance Summary ({rows.length})
            </h2>
            <p className="text-xs text-slate-500">
              Filter by project (above) and date range below
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5">
              <Search className="h-3.5 w-3.5 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search worker..."
                className="w-36 bg-transparent text-xs font-medium text-slate-700 outline-none"
              />
            </div>

            <select
              value={rangePreset}
              onChange={(e) => setRangePreset(e.target.value)}
              aria-label="Performance date range"
              className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 outline-none"
            >
              <option value="all">All Time</option>
              <option value="7d">Last 7 Days</option>
              <option value="30d">Last 30 Days</option>
              <option value="month">This Month</option>
              <option value="custom">Custom Range</option>
            </select>

            {rangePreset === "custom" && (
              <div className="flex items-center gap-1.5">
                <input
                  type="date"
                  value={customStart}
                  onChange={(e) => setCustomStart(e.target.value)}
                  className="rounded-xl border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700"
                />
                <span className="text-xs text-slate-400">to</span>
                <input
                  type="date"
                  value={customEnd}
                  onChange={(e) => setCustomEnd(e.target.value)}
                  className="rounded-xl border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700"
                />
              </div>
            )}

            <button
              type="button"
              onClick={handleExportPerformance}
              className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-50"
            >
              <Download className="h-3.5 w-3.5" /> Export CSV
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[820px] border-collapse text-left">
            <thead>
              <tr className="border-b border-slate-200/80 text-[11px] font-bold tracking-wider text-slate-400 uppercase">
                <th className="py-2.5 pr-3">Worker</th>
                <th className="py-2.5 pr-3">Project</th>
                <th className="py-2.5 pr-3">Attendance %</th>
                <th className="py-2.5 pr-3">Participation</th>
                <th className="py-2.5 pr-3">Tasks Assigned</th>
                <th className="py-2.5 pr-3">Completed</th>
                <th className="py-2.5 pr-3">Pending</th>
                <th className="py-2.5 text-right">Completion Rate</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-[12.5px]">
              {rows.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-8 text-center text-xs font-semibold text-slate-500">
                    No workers match the selected project or search filter.
                  </td>
                </tr>
              ) : (
                rows.map((r) => (
                <tr key={r.worker.id} className="hover:bg-slate-50/70">
                  <td className="py-2.5 pr-3">
                    <button
                      type="button"
                      onClick={() => onViewWorker(r.worker)}
                      className="flex items-center gap-2 text-left hover:underline"
                    >
                      <WorkerAvatar
                        name={r.worker.fullName}
                        photoUrl={r.worker.photoUrl}
                        id={r.worker.id}
                        size="sm"
                      />
                      <div>
                        <div className="font-bold text-slate-900">{r.worker.fullName}</div>
                        <div className="text-[11px] text-slate-400">
                          {r.worker.id} &bull; {r.worker.role}
                        </div>
                      </div>
                    </button>
                  </td>
                  <td className="py-2.5 pr-3 text-xs font-medium text-slate-600">
                    {r.worker.projectName}
                  </td>
                  <td className="py-2.5 pr-3">
                    <div className="font-bold text-slate-800">
                      {r.attendancePct !== null ? `${r.attendancePct}%` : "No Logs"}
                    </div>
                    <div className="text-[10.5px] text-slate-400">
                      {r.presentDays}P / {r.halfDays}HD / {r.absentDays}A / {r.leaveDays}L
                    </div>
                  </td>
                  <td className="py-2.5 pr-3 text-xs font-semibold text-slate-700">
                    {r.workParticipationPct !== null
                      ? `${r.workParticipationPct}% (${r.participationDays}/${r.totalDays}d)`
                      : "N/A"}
                  </td>
                  <td className="py-2.5 pr-3 font-bold text-slate-800">{r.tasksAssigned}</td>
                  <td className="py-2.5 pr-3 font-bold text-emerald-700">{r.tasksCompleted}</td>
                  <td className="py-2.5 pr-3 font-bold text-amber-700">{r.pendingTasks}</td>
                  <td className="py-2.5 text-right">
                    {r.completionRate !== null ? (
                      <span
                        className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                          r.completionRate >= 75
                            ? "bg-emerald-100 text-emerald-700"
                            : r.completionRate >= 40
                            ? "bg-sky-100 text-sky-700"
                            : "bg-amber-100 text-amber-700"
                        }`}
                      >
                        {r.completionRate}%
                      </span>
                    ) : (
                      <span className="text-xs font-semibold text-slate-400">N/A</span>
                    )}
                  </td>
                </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
