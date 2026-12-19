import React, { useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  ArrowRight,
  ArrowUpDown,
  BarChart3,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Download,
  Edit3,
  Eye,
  Filter,
  HardHat,
  Info,
  Plus,
  Search,
  Trash2,
  Truck,
  UserCheck,
  UserPlus,
  Users,
  Zap,
} from "lucide-react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  MACHINERY_CATEGORIES,
  WORKER_AVAILABILITY_STATUSES,
  WORKER_ROLES,
  computeAttendanceSummary,
  computeAttendanceTrend,
  computeWorkerModuleAlerts,
  exportRowsToCsv,
  getLocalDateStr,
  getWorkerTodayAttendance,
  isWorkerUnavailableToday,
} from "../../utils/workerHelpers";
import { MachineryIllustration, TaskBadgeIcon, WorkerAvatar } from "./WorkerArtwork";

function getWorkerStatusBadge(availabilityStatus, todayAttendance) {
  if (todayAttendance?.status === "On Leave" || availabilityStatus === "On Leave") {
    return {
      label: "On Leave",
      pill: "bg-amber-50 text-amber-700 border-amber-200/80",
      dot: "bg-amber-500",
    };
  }
  if (todayAttendance?.status === "Absent") {
    return {
      label: "Absent",
      pill: "bg-rose-50 text-rose-700 border-rose-200/80",
      dot: "bg-rose-500",
    };
  }
  if (todayAttendance?.status === "Half Day") {
    return {
      label: "Half Day",
      pill: "bg-sky-50 text-sky-700 border-sky-200/80",
      dot: "bg-sky-500",
    };
  }
  if (todayAttendance?.status === "Present") {
    return {
      label: "Present",
      pill: "bg-emerald-50 text-emerald-700 border-emerald-200/80",
      dot: "bg-emerald-500",
    };
  }
  if (availabilityStatus === "Inactive") {
    return {
      label: "Inactive",
      pill: "bg-slate-100 text-slate-600 border-slate-200",
      dot: "bg-slate-400",
    };
  }
  return {
    label: availabilityStatus || "Available",
    pill: "bg-violet-50 text-violet-700 border-violet-200/80",
    dot: "bg-violet-500",
  };
}

export default function WorkerDashboard({
  scopedWorkers,
  scopedMachinery,
  scopedAllocations,
  attendanceRecords,
  initialSearch = "",
  onSwitchTab,
  onOpenAddWorker,
  onViewWorker,
  onEditWorker,
  onDeleteWorker,
  onOpenAddMachine,
  onOpenMarkAttendance,
  onOpenAssignWork,
  onSelectMachineryCategory,
  onShowToast,
}) {
  const todayStr = getLocalDateStr();
  const [trendRange, setTrendRange] = useState("7d");
  const [searchQuery, setSearchQuery] = useState(initialSearch);

  useEffect(() => {
    if (initialSearch) {
      setSearchQuery(initialSearch);
      setPage(1);
    }
  }, [initialSearch]);
  const [roleFilter, setRoleFilter] = useState("All");
  const [statusFilter, setStatusFilter] = useState("All");
  const [filterOpen, setFilterOpen] = useState(false);
  const [sortBy, setSortBy] = useState({ key: "id", dir: "asc" });
  const [page, setPage] = useState(1);
  const [showAllAlerts, setShowAllAlerts] = useState(false);
  const pageSize = 5;

  // Live KPI Summary
  const summary = useMemo(
    () => computeAttendanceSummary(scopedWorkers, attendanceRecords, todayStr),
    [scopedWorkers, attendanceRecords, todayStr]
  );

  const availableWorkersCount = useMemo(
    () =>
      scopedWorkers.filter(
        (w) =>
          w.availabilityStatus === "Available" &&
          !isWorkerUnavailableToday(w, attendanceRecords, todayStr).unavailable
      ).length,
    [scopedWorkers, attendanceRecords, todayStr]
  );

  // Live Attendance Overview Chart Data
  const trendData = useMemo(
    () => computeAttendanceTrend(scopedWorkers, attendanceRecords, trendRange, todayStr),
    [scopedWorkers, attendanceRecords, trendRange, todayStr]
  );

  // Active Tasks (Assigned, In Progress, On Hold)
  const activeTasks = useMemo(
    () =>
      scopedAllocations
        .filter((t) => t.status !== "Completed")
        .sort((a, b) => (a.dueDate || "").localeCompare(b.dueDate || "")),
    [scopedAllocations]
  );

  // Workers Table Filter + Sort + Pagination
  const filteredWorkers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return scopedWorkers
      .filter((w) => {
        const att = getWorkerTodayAttendance(w.id, attendanceRecords, todayStr);
        const matchesSearch =
          !q ||
          w.id.toLowerCase().includes(q) ||
          w.fullName.toLowerCase().includes(q) ||
          w.role.toLowerCase().includes(q) ||
          w.mobile.toLowerCase().includes(q) ||
          w.projectName.toLowerCase().includes(q);
        const matchesRole = roleFilter === "All" || w.role === roleFilter;
        const matchesStatus =
          statusFilter === "All" ||
          w.availabilityStatus === statusFilter ||
          att?.status === statusFilter;
        return matchesSearch && matchesRole && matchesStatus;
      })
      .sort((a, b) => {
        const dir = sortBy.dir === "asc" ? 1 : -1;
        if (sortBy.key === "id") return a.id.localeCompare(b.id) * dir;
        if (sortBy.key === "name") return a.fullName.localeCompare(b.fullName) * dir;
        if (sortBy.key === "role") return a.role.localeCompare(b.role) * dir;
        if (sortBy.key === "wage") return ((a.dailyWage || 0) - (b.dailyWage || 0)) * dir;
        if (sortBy.key === "status") {
          return a.availabilityStatus.localeCompare(b.availabilityStatus) * dir;
        }
        return 0;
      });
  }, [scopedWorkers, attendanceRecords, todayStr, searchQuery, roleFilter, statusFilter, sortBy]);

  const totalPages = Math.max(1, Math.ceil(filteredWorkers.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const paginatedWorkers = filteredWorkers.slice(
    (safePage - 1) * pageSize,
    safePage * pageSize
  );

  const toggleSort = (key) => {
    setSortBy((prev) =>
      prev.key === key
        ? { key, dir: prev.dir === "asc" ? "desc" : "asc" }
        : { key, dir: "asc" }
    );
  };

  // Machinery Category Summary Grid
  const machinerySummaryCards = useMemo(() => {
    const shortLabels = {
      Crane: "Cranes",
      "JCB / Excavator": "JCB",
      Bulldozer: "Bulldozer",
      Tractor: "Tractor",
      "Concrete Mixer": "Mixer",
      "Concrete Pump": "Pump",
      Other: "Other",
    };

    const categoriesToShow = MACHINERY_CATEGORIES.slice(0, 6);
    return categoriesToShow.map((cat) => {
      const items = scopedMachinery.filter((m) => m.category === cat);
      const inUse = items.filter((m) => m.status === "In Use").length;
      const available = items.filter((m) => m.status === "Available").length;
      const maint = items.filter(
        (m) => m.status === "Under Maintenance" || m.status === "Out of Service"
      ).length;

      let statusLabel = "No Units";
      let dotColor = "bg-slate-400";
      let textColor = "text-slate-500";
      if (inUse > 0) {
        statusLabel = `${inUse} In Use`;
        dotColor = "bg-rose-500";
        textColor = "text-rose-600";
      } else if (available > 0) {
        statusLabel = `${available} Available`;
        dotColor = "bg-emerald-500";
        textColor = "text-emerald-600";
      } else if (maint > 0) {
        statusLabel = `${maint} Service`;
        dotColor = "bg-amber-500";
        textColor = "text-amber-600";
      }

      return {
        category: cat,
        label: shortLabels[cat] || cat,
        count: items.length,
        inUse,
        available,
        statusLabel,
        dotColor,
        textColor,
      };
    });
  }, [scopedMachinery]);

  // Live Calculated Alerts
  const liveAlerts = useMemo(
    () =>
      computeWorkerModuleAlerts(
        scopedWorkers,
        scopedMachinery,
        attendanceRecords,
        scopedAllocations,
        todayStr
      ),
    [scopedWorkers, scopedMachinery, attendanceRecords, scopedAllocations, todayStr]
  );

  const handleExportWorkers = () => {
    exportRowsToCsv(
      `buildwise-workers-${todayStr}.csv`,
      [
        "Worker ID",
        "Full Name",
        "Role",
        "Skill Category",
        "Employment Type",
        "Project",
        "Mobile",
        "Daily Wage (INR)",
        "Availability Status",
        "Today Attendance",
        "Joining Date",
      ],
      filteredWorkers.map((w) => {
        const att = getWorkerTodayAttendance(w.id, attendanceRecords, todayStr);
        return [
          w.id,
          w.fullName,
          w.role,
          w.skillCategory,
          w.employmentType,
          w.projectName,
          w.mobile,
          w.dailyWage,
          w.availabilityStatus,
          att?.status || "Unmarked",
          w.joiningDate,
        ];
      })
    );
    onShowToast?.(`Exported ${filteredWorkers.length} worker records to CSV.`);
  };

  return (
    <div className="flex flex-col gap-4">
      {/* ===================================================================
          4 KPI CARDS (Total Workers, Present Today, On Leave, Available)
          =================================================================== */}
      <section aria-label="Workforce KPI Cards" className="grid grid-cols-2 gap-3.5 xl:grid-cols-4">
        <div className="flex items-center justify-between gap-3 rounded-[22px] border border-blue-100 bg-gradient-to-br from-white/95 via-blue-50/75 to-indigo-100/70 p-4 shadow-sm">
          <div className="flex items-center gap-3.5">
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-blue-600 text-white shadow-sm">
              <HardHat className="h-6 w-6" />
            </span>
            <div>
              <div className="text-xs font-bold text-slate-600">Total Workers</div>
              <div className="font-display text-2xl font-extrabold text-slate-900 sm:text-[28px]">
                {summary.totalWorkers}
              </div>
              <div className="text-[11px] font-bold text-blue-700">
                {summary.markedCount}/{summary.totalWorkers} logged today
              </div>
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={() => onSwitchTab("attendance")}
          className="flex items-center justify-between gap-3 rounded-[22px] border border-emerald-100 bg-gradient-to-br from-white/95 via-emerald-50/75 to-teal-100/65 p-4 text-left shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
        >
          <div className="flex items-center gap-3.5">
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-emerald-500 text-white shadow-sm">
              <CheckCircle2 className="h-6 w-6" />
            </span>
            <div>
              <div className="text-xs font-bold text-slate-600">Present Today</div>
              <div className="font-display text-2xl font-extrabold text-slate-900 sm:text-[28px]">
                {summary.presentTotal}
              </div>
              <div className="text-[11px] font-bold text-emerald-700">
                {summary.attendancePct}% attendance rate
              </div>
            </div>
          </div>
        </button>

        <button
          type="button"
          onClick={() => onSwitchTab("attendance")}
          className="flex items-center justify-between gap-3 rounded-[22px] border border-amber-100 bg-gradient-to-br from-white/95 via-amber-50/80 to-orange-100/65 p-4 text-left shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
        >
          <div className="flex items-center gap-3.5">
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-amber-500 text-white shadow-sm">
              <Clock className="h-6 w-6" />
            </span>
            <div>
              <div className="text-xs font-bold text-slate-600">On Leave</div>
              <div className="font-display text-2xl font-extrabold text-slate-900 sm:text-[28px]">
                {summary.onLeave}
              </div>
              <div className="text-[11px] font-bold text-amber-700">
                {summary.absent} absent today
              </div>
            </div>
          </div>
        </button>

        <button
          type="button"
          onClick={() => onSwitchTab("allocation")}
          className="flex items-center justify-between gap-3 rounded-[22px] border border-violet-100 bg-gradient-to-br from-white/95 via-violet-50/80 to-purple-100/70 p-4 text-left shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
        >
          <div className="flex items-center gap-3.5">
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-violet-600 text-white shadow-sm">
              <Users className="h-6 w-6" />
            </span>
            <div>
              <div className="text-xs font-bold text-slate-600">Available</div>
              <div className="font-display text-2xl font-extrabold text-slate-900 sm:text-[28px]">
                {availableWorkersCount}
              </div>
              <div className="text-[11px] font-bold text-violet-700">
                Ready for assignment
              </div>
            </div>
          </div>
        </button>
      </section>

      {/* ===================================================================
          MIDDLE ROW: ATTENDANCE OVERVIEW CHART + ACTIVE TASKS
          =================================================================== */}
      <section className="grid grid-cols-1 gap-4 xl:grid-cols-12">
        {/* Left: Attendance Overview Chart */}
        <div className="bw-glass-card rounded-[24px] p-5 xl:col-span-7">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <BarChart3 className="h-4 w-4 text-violet-600" />
              <div>
                <h2 className="font-display text-[16px] font-bold text-slate-900">
                  Attendance Overview
                </h2>
                <p className="text-[11px] font-medium text-slate-500">
                  Live trend derived from recorded daily attendance logs
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <div className="hidden items-center gap-3 text-xs font-bold sm:flex">
                <span className="inline-flex items-center gap-1.5 text-slate-700">
                  <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" />
                  Present
                </span>
                <span className="inline-flex items-center gap-1.5 text-slate-700">
                  <span className="h-2.5 w-2.5 rounded-full bg-rose-500" />
                  Absent / Leave
                </span>
              </div>

              <select
                value={trendRange}
                onChange={(e) => setTrendRange(e.target.value)}
                aria-label="Attendance chart date range"
                className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 outline-none focus:border-violet-400"
              >
                <option value="7d">Last 7 Days</option>
                <option value="30d">Last 30 Days</option>
                <option value="month">This Month</option>
              </select>
            </div>
          </div>

          <div className="h-[225px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={trendData} margin={{ top: 10, right: 14, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="workerPresentFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#10b981" stopOpacity={0.22} />
                    <stop offset="100%" stopColor="#10b981" stopOpacity={0.01} />
                  </linearGradient>
                  <linearGradient id="workerAbsentFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#ef4444" stopOpacity={0.14} />
                    <stop offset="100%" stopColor="#ef4444" stopOpacity={0.01} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis
                  dataKey="label"
                  tick={{ fontSize: 11, fill: "#64748b" }}
                  interval={trendRange === "30d" ? 4 : trendRange === "month" ? 2 : 0}
                />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: "#64748b" }} />
                <Tooltip
                  contentStyle={{
                    borderRadius: "14px",
                    border: "1px solid #e2e8f0",
                    boxShadow: "0 10px 25px rgba(15,23,42,0.1)",
                    fontSize: "12px",
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="Present"
                  stroke="#10b981"
                  strokeWidth={2.6}
                  fill="url(#workerPresentFill)"
                  dot={{ r: 3.5, fill: "#10b981", stroke: "#ffffff", strokeWidth: 1.5 }}
                  activeDot={{ r: 5 }}
                />
                <Area
                  type="monotone"
                  dataKey="Absent"
                  name="Absent / Leave"
                  stroke="#ef4444"
                  strokeWidth={2.2}
                  fill="url(#workerAbsentFill)"
                  dot={{ r: 3, fill: "#ef4444", stroke: "#ffffff", strokeWidth: 1.5 }}
                  activeDot={{ r: 4.5 }}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Right: Active Tasks */}
        <div className="bw-glass-card flex flex-col justify-between rounded-[24px] p-5 xl:col-span-5">
          <div>
            <div className="mb-3 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Zap className="h-4 w-4 text-amber-500" fill="#f59e0b" />
                <h2 className="font-display text-[16px] font-bold text-slate-900">
                  Active Tasks
                </h2>
              </div>
              <button
                type="button"
                onClick={() => onSwitchTab("allocation")}
                className="inline-flex items-center gap-1 text-xs font-bold text-[#1b3b6f] hover:text-violet-700"
              >
                View All <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>

            {activeTasks.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-200 p-6 text-center text-xs font-medium text-slate-500">
                No active tasks found for this project scope. Click{" "}
                <button
                  type="button"
                  onClick={onOpenAssignWork}
                  className="font-bold text-violet-700 underline"
                >
                  Assign Work
                </button>{" "}
                to allocate a task.
              </div>
            ) : (
              <div className="flex flex-col divide-y divide-slate-100">
                {activeTasks.slice(0, 4).map((task) => {
                  const primaryWorkerId = task.assignedWorkerIds?.[0];
                  const primaryWorker = scopedWorkers.find((w) => w.id === primaryWorkerId);
                  const leadName = task.assignedWorkerNames?.[0] || "Assigned Crew";
                  const extraCount = Math.max(0, (task.assignedWorkerNames?.length || 1) - 1);
                  const isOverdue = task.dueDate && task.dueDate < todayStr;

                  return (
                    <div
                      key={task.id}
                      className="flex items-center justify-between gap-2.5 py-2.5 first:pt-0 last:pb-0"
                    >
                      <div className="flex min-w-0 items-center gap-2.5">
                        <WorkerAvatar
                          name={leadName}
                          photoUrl={primaryWorker?.photoUrl}
                          id={primaryWorkerId || task.id}
                          size="sm"
                        />
                        <div className="min-w-0">
                          <div className="truncate text-xs font-bold text-slate-900">
                            {leadName}
                            {extraCount > 0 ? ` +${extraCount}` : ""}
                          </div>
                          <div className="truncate text-[10.5px] font-medium text-slate-500">
                            {primaryWorker?.role || "Crew"}
                          </div>
                        </div>
                      </div>

                      <div className="flex min-w-0 flex-1 items-center gap-2 px-1">
                        <TaskBadgeIcon taskName={task.taskName} />
                        <div className="min-w-0">
                          <div className="truncate text-xs font-bold text-slate-800">
                            {task.taskName}
                          </div>
                          <div className="truncate text-[10.5px] font-medium text-slate-500">
                            ({task.location})
                          </div>
                        </div>
                      </div>

                      <div className="flex shrink-0 items-center gap-2">
                        <span
                          className={`hidden text-[10.5px] font-semibold sm:inline ${
                            isOverdue ? "text-rose-600" : "text-slate-400"
                          }`}
                        >
                          {isOverdue ? "Overdue" : `Due ${task.dueDate.slice(5)}`}
                        </span>
                        <span
                          className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[10.5px] font-bold ${
                            task.status === "In Progress"
                              ? "bg-emerald-50 text-emerald-700"
                              : task.status === "On Hold"
                              ? "bg-amber-50 text-amber-700"
                              : "bg-violet-50 text-violet-700"
                          }`}
                        >
                          <span
                            className={`h-1.5 w-1.5 rounded-full ${
                              task.status === "In Progress"
                                ? "bg-emerald-500"
                                : task.status === "On Hold"
                                ? "bg-amber-500"
                                : "bg-violet-500"
                            }`}
                          />
                          {task.status === "In Progress" ? "Active" : task.status}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={() => onSwitchTab("attendance")}
            className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl bg-violet-50/85 px-3 py-2 text-xs font-bold text-[#1b3b6f] transition hover:bg-violet-100/80"
          >
            <BarChart3 className="h-3.5 w-3.5 text-violet-600" />
            <span>{summary.attendancePct}% Workers are Active on Site</span>
            <ArrowRight className="h-3.5 w-3.5 text-violet-600" />
          </button>
        </div>
      </section>

      {/* ===================================================================
          BOTTOM ROW: WORKERS LIST TABLE + MACHINERY / QUICK ACTIONS / ALERTS
          =================================================================== */}
      <section className="grid grid-cols-1 gap-4 xl:grid-cols-12">
        {/* Left: Workers List Table */}
        <div className="bw-glass-card flex flex-col justify-between rounded-[24px] p-5 xl:col-span-7">
          <div>
            <div className="mb-3.5 flex flex-wrap items-center justify-between gap-2.5">
              <div className="flex items-center gap-2">
                <Users className="h-4 w-4 text-violet-600" />
                <h2 className="font-display text-[16px] font-bold text-slate-900">
                  Workers List
                </h2>
                <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-bold text-slate-600">
                  {filteredWorkers.length}
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div className="flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5">
                  <Search className="h-3.5 w-3.5 text-slate-400" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => {
                      setSearchQuery(e.target.value);
                      setPage(1);
                    }}
                    placeholder="Search worker..."
                    className="w-36 bg-transparent text-xs font-medium text-slate-700 placeholder-slate-400 outline-none sm:w-44"
                  />
                </div>

                <div className="relative">
                  <button
                    type="button"
                    onClick={() => setFilterOpen((v) => !v)}
                    className={`inline-flex items-center gap-1 rounded-xl border px-3 py-1.5 text-xs font-bold transition ${
                      roleFilter !== "All" || statusFilter !== "All"
                        ? "border-violet-300 bg-violet-50 text-violet-700"
                        : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                    }`}
                  >
                    <Filter className="h-3.5 w-3.5" />
                    Filter
                  </button>

                  {filterOpen && (
                    <div className="bw-glass-card absolute right-0 z-30 mt-2 w-64 rounded-2xl bg-white p-3 shadow-2xl">
                      <div className="mb-2 flex items-center justify-between">
                        <span className="text-xs font-bold text-slate-800">Filter Workers</span>
                        <button
                          type="button"
                          onClick={() => {
                            setRoleFilter("All");
                            setStatusFilter("All");
                            setPage(1);
                          }}
                          className="text-[11px] font-bold text-violet-600 hover:underline"
                        >
                          Reset
                        </button>
                      </div>
                      <div className="flex flex-col gap-2.5">
                        <div>
                          <label className="block text-[11px] font-bold text-slate-500">
                            Role / Trade
                          </label>
                          <select
                            value={roleFilter}
                            onChange={(e) => {
                              setRoleFilter(e.target.value);
                              setPage(1);
                            }}
                            className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 outline-none"
                          >
                            <option value="All">All Roles</option>
                            {WORKER_ROLES.map((r) => (
                              <option key={r} value={r}>
                                {r}
                              </option>
                            ))}
                          </select>
                        </div>
                        <div>
                          <label className="block text-[11px] font-bold text-slate-500">
                            Availability / Attendance Status
                          </label>
                          <select
                            value={statusFilter}
                            onChange={(e) => {
                              setStatusFilter(e.target.value);
                              setPage(1);
                            }}
                            className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 outline-none"
                          >
                            <option value="All">All Statuses</option>
                            <option value="Present">Present Today</option>
                            <option value="Absent">Absent Today</option>
                            <option value="Half Day">Half Day</option>
                            {WORKER_AVAILABILITY_STATUSES.map((s) => (
                              <option key={s} value={s}>
                                {s}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                <button
                  type="button"
                  onClick={handleExportWorkers}
                  title="Export filtered workers CSV"
                  className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-50"
                >
                  <Download className="h-3.5 w-3.5" />
                </button>

                <button
                  type="button"
                  onClick={onOpenAddWorker}
                  className="inline-flex items-center gap-1 rounded-xl bg-[#1b3b6f] px-3 py-1.5 text-xs font-bold text-white shadow-xs transition hover:bg-[#234b8e]"
                >
                  <Plus className="h-3.5 w-3.5" /> Add
                </button>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full min-w-[620px] border-collapse text-left">
                <thead>
                  <tr className="border-b border-slate-200/80 text-[11px] font-bold tracking-wider text-slate-400 uppercase">
                    <th className="py-2.5 pr-3">
                      <button
                        type="button"
                        onClick={() => toggleSort("id")}
                        className="inline-flex items-center gap-1 hover:text-slate-700"
                      >
                        ID <ArrowUpDown className="h-3 w-3" />
                      </button>
                    </th>
                    <th className="py-2.5 pr-3">
                      <button
                        type="button"
                        onClick={() => toggleSort("name")}
                        className="inline-flex items-center gap-1 hover:text-slate-700"
                      >
                        Name <ArrowUpDown className="h-3 w-3" />
                      </button>
                    </th>
                    <th className="py-2.5 pr-3">
                      <button
                        type="button"
                        onClick={() => toggleSort("role")}
                        className="inline-flex items-center gap-1 hover:text-slate-700"
                      >
                        Role <ArrowUpDown className="h-3 w-3" />
                      </button>
                    </th>
                    <th className="py-2.5 pr-3">Project</th>
                    <th className="py-2.5 pr-3">
                      <button
                        type="button"
                        onClick={() => toggleSort("wage")}
                        className="inline-flex items-center gap-1 hover:text-slate-700"
                      >
                        Wage <ArrowUpDown className="h-3 w-3" />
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
                    <th className="py-2.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-[12.5px]">
                  {paginatedWorkers.length === 0 ? (
                    <tr>
                      <td
                        colSpan={7}
                        className="py-10 text-center text-xs font-semibold text-slate-500"
                      >
                        No workers match your search or filter criteria.
                      </td>
                    </tr>
                  ) : (
                    paginatedWorkers.map((w) => {
                      const todayAtt = getWorkerTodayAttendance(w.id, attendanceRecords, todayStr);
                      const badge = getWorkerStatusBadge(w.availabilityStatus, todayAtt);

                      return (
                        <tr key={w.id} className="transition hover:bg-violet-50/40">
                          <td className="py-2.5 pr-3 font-mono text-xs font-bold text-slate-600">
                            {w.id}
                          </td>
                          <td className="py-2.5 pr-3">
                            <div className="flex items-center gap-2">
                              <WorkerAvatar
                                name={w.fullName}
                                photoUrl={w.photoUrl}
                                id={w.id}
                                size="sm"
                              />
                              <div className="min-w-0">
                                <div className="truncate font-bold text-slate-800">
                                  {w.fullName}
                                </div>
                                <div className="truncate text-[10.5px] font-medium text-slate-400">
                                  {w.mobile}
                                </div>
                              </div>
                            </div>
                          </td>
                          <td className="py-2.5 pr-3">
                            <div className="font-semibold text-slate-700">{w.role}</div>
                            <div className="text-[10.5px] text-slate-400">{w.skillCategory}</div>
                          </td>
                          <td className="max-w-[140px] truncate py-2.5 pr-3 text-xs font-medium text-slate-600">
                            {w.projectName}
                          </td>
                          <td className="py-2.5 pr-3 text-xs font-bold text-slate-700">
                            ₹{Number(w.dailyWage || 0).toLocaleString("en-IN")}
                          </td>
                          <td className="py-2.5 pr-3">
                            <span
                              className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${badge.pill}`}
                            >
                              <span className={`h-1.5 w-1.5 rounded-full ${badge.dot}`} />
                              {badge.label}
                            </span>
                          </td>
                          <td className="py-2.5 text-right">
                            <div className="inline-flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => onViewWorker(w)}
                                title="View profile"
                                className="rounded-lg p-1.5 text-slate-500 transition hover:bg-blue-50 hover:text-blue-700"
                              >
                                <Eye className="h-3.5 w-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => onEditWorker(w)}
                                title="Edit worker"
                                className="rounded-lg p-1.5 text-slate-500 transition hover:bg-violet-50 hover:text-violet-700"
                              >
                                <Edit3 className="h-3.5 w-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => onDeleteWorker(w)}
                                title="Delete worker"
                                className="rounded-lg p-1.5 text-slate-500 transition hover:bg-rose-50 hover:text-rose-600"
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
          </div>

          {/* Pagination Footer */}
          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">
            <div className="text-xs font-medium text-slate-500">
              Showing{" "}
              <strong className="text-slate-800">
                {filteredWorkers.length === 0 ? 0 : (safePage - 1) * pageSize + 1}–
                {Math.min(safePage * pageSize, filteredWorkers.length)}
              </strong>{" "}
              of <strong className="text-slate-800">{filteredWorkers.length}</strong> workers
            </div>

            <div className="flex items-center gap-1">
              <button
                type="button"
                disabled={safePage <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="flex h-7 w-7 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 disabled:opacity-40"
                aria-label="Previous page"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
              </button>
              {Array.from({ length: totalPages }, (_, i) => i + 1).map((pNum) => (
                <button
                  key={pNum}
                  type="button"
                  onClick={() => setPage(pNum)}
                  className={`flex h-7 min-w-7 items-center justify-center rounded-lg px-2 text-xs font-bold transition ${
                    pNum === safePage
                      ? "bg-[#1b3b6f] text-white shadow-xs"
                      : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                  }`}
                >
                  {pNum}
                </button>
              ))}
              <button
                type="button"
                disabled={safePage >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="flex h-7 w-7 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 disabled:opacity-40"
                aria-label="Next page"
              >
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>

        {/* Right: Machinery Overview + Quick Actions + Recent Alerts */}
        <div className="flex flex-col gap-4 xl:col-span-5">
          {/* Machinery Overview */}
          <div className="bw-glass-card rounded-[24px] p-4">
            <div className="mb-3 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Truck className="h-4 w-4 text-amber-600" />
                <h2 className="font-display text-[15px] font-bold text-slate-900">
                  Machinery Overview
                </h2>
              </div>
              <button
                type="button"
                onClick={() => onSwitchTab("machinery")}
                className="inline-flex items-center gap-1 text-xs font-bold text-[#1b3b6f] hover:text-violet-700"
              >
                View All <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>

            <div className="grid grid-cols-3 gap-2.5">
              {machinerySummaryCards.map((card) => (
                <button
                  key={card.category}
                  type="button"
                  onClick={() => {
                    onSelectMachineryCategory?.(card.category);
                    onSwitchTab("machinery");
                  }}
                  className="flex flex-col items-center rounded-2xl border border-slate-100 bg-white/90 p-2.5 text-center shadow-2xs transition hover:-translate-y-0.5 hover:border-amber-200 hover:shadow-sm"
                >
                  <MachineryIllustration category={card.category} className="h-10 w-14" />
                  <div className="mt-1 text-[11px] font-bold text-slate-700">{card.label}</div>
                  <div className="font-display text-base font-extrabold text-slate-900">
                    {String(card.count).padStart(2, "0")}
                  </div>
                  <div className={`mt-0.5 inline-flex items-center gap-1 text-[10px] font-bold ${card.textColor}`}>
                    <span className={`h-1.5 w-1.5 rounded-full ${card.dotColor}`} />
                    {card.statusLabel}
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Quick Actions + Recent Alerts side-by-side on medium+, stacked on small */}
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-1">
            {/* Quick Actions */}
            <div className="bw-glass-card rounded-[24px] p-4">
              <div className="mb-2.5 flex items-center gap-2">
                <Zap className="h-4 w-4 text-amber-500" fill="#f59e0b" />
                <h2 className="font-display text-[15px] font-bold text-slate-900">
                  Quick Actions
                </h2>
              </div>

              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={onOpenAddWorker}
                  className="flex flex-col items-center justify-center gap-1.5 rounded-2xl border border-slate-100 bg-white/95 px-2 py-3 text-center shadow-2xs transition hover:-translate-y-0.5 hover:border-blue-200 hover:bg-blue-50/40"
                >
                  <UserPlus className="h-4 w-4 text-blue-600" />
                  <span className="text-[11px] font-bold text-slate-700">Add Worker</span>
                </button>
                <button
                  type="button"
                  onClick={onOpenAddMachine}
                  className="flex flex-col items-center justify-center gap-1.5 rounded-2xl border border-slate-100 bg-white/95 px-2 py-3 text-center shadow-2xs transition hover:-translate-y-0.5 hover:border-amber-200 hover:bg-amber-50/40"
                >
                  <Truck className="h-4 w-4 text-amber-600" />
                  <span className="text-[11px] font-bold text-slate-700">Add Machine</span>
                </button>
                <button
                  type="button"
                  onClick={onOpenMarkAttendance}
                  className="flex flex-col items-center justify-center gap-1.5 rounded-2xl border border-slate-100 bg-white/95 px-2 py-3 text-center shadow-2xs transition hover:-translate-y-0.5 hover:border-emerald-200 hover:bg-emerald-50/40"
                >
                  <UserCheck className="h-4 w-4 text-emerald-600" />
                  <span className="text-[11px] font-bold text-slate-700">Mark Attendance</span>
                </button>
                <button
                  type="button"
                  onClick={onOpenAssignWork}
                  className="flex flex-col items-center justify-center gap-1.5 rounded-2xl border border-slate-100 bg-white/95 px-2 py-3 text-center shadow-2xs transition hover:-translate-y-0.5 hover:border-violet-200 hover:bg-violet-50/40"
                >
                  <Plus className="h-4 w-4 text-violet-600" />
                  <span className="text-[11px] font-bold text-slate-700">Assign Work</span>
                </button>
                <button
                  type="button"
                  onClick={() => onSwitchTab("performance")}
                  className="flex flex-col items-center justify-center gap-1.5 rounded-2xl border border-slate-100 bg-white/95 px-2 py-3 text-center shadow-2xs transition hover:-translate-y-0.5 hover:border-indigo-200 hover:bg-indigo-50/40"
                >
                  <BarChart3 className="h-4 w-4 text-indigo-600" />
                  <span className="text-[11px] font-bold text-slate-700">View Reports</span>
                </button>
                <button
                  type="button"
                  onClick={handleExportWorkers}
                  className="flex flex-col items-center justify-center gap-1.5 rounded-2xl border border-slate-100 bg-white/95 px-2 py-3 text-center shadow-2xs transition hover:-translate-y-0.5 hover:border-orange-200 hover:bg-orange-50/40"
                >
                  <Download className="h-4 w-4 text-orange-600" />
                  <span className="text-[11px] font-bold text-slate-700">Export Data</span>
                </button>
              </div>
            </div>

            {/* Recent Alerts */}
            <div className="bw-glass-card rounded-[24px] p-4">
              <div className="mb-2.5 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <AlertTriangle className="h-4 w-4 text-amber-500" />
                  <h2 className="font-display text-[15px] font-bold text-slate-900">
                    Recent Alerts
                  </h2>
                </div>
                {liveAlerts.length > 3 && (
                  <button
                    type="button"
                    onClick={() => setShowAllAlerts((v) => !v)}
                    className="inline-flex items-center gap-1 text-xs font-bold text-[#1b3b6f] hover:text-violet-700"
                  >
                    {showAllAlerts ? "Show Less" : `View All (${liveAlerts.length})`}{" "}
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>

              {liveAlerts.length === 0 ? (
                <div className="flex items-center gap-2 rounded-2xl bg-emerald-50/80 px-3 py-3 text-xs font-semibold text-emerald-700">
                  <CheckCircle2 className="h-4 w-4 shrink-0" />
                  All workforce, machinery, and task schedules are on track.
                </div>
              ) : (
                <div className="flex flex-col gap-2">
                  {(showAllAlerts ? liveAlerts : liveAlerts.slice(0, 3)).map((al) => (
                    <button
                      key={al.id}
                      type="button"
                      onClick={() => onSwitchTab(al.targetTab || "workers")}
                      className="flex w-full items-start justify-between gap-2.5 rounded-2xl border border-slate-100 bg-white/90 px-3 py-2.5 text-left transition hover:border-violet-200 hover:bg-violet-50/30"
                    >
                      <div className="flex min-w-0 items-start gap-2.5">
                        {al.severity === "critical" ? (
                          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-500" />
                        ) : al.severity === "warning" ? (
                          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-500" />
                        ) : (
                          <Info className="mt-0.5 h-4 w-4 shrink-0 text-sky-500" />
                        )}
                        <div className="min-w-0">
                          <div className="truncate text-xs font-bold text-slate-800">
                            {al.title}
                          </div>
                          <div className="truncate text-[11px] font-medium text-slate-500">
                            {al.description}
                          </div>
                        </div>
                      </div>
                      <span className="shrink-0 text-[10.5px] font-semibold text-slate-400">
                        {al.timeLabel}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
