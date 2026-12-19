export const WORKER_ROLES = [
  "Mason",
  "Helper",
  "Carpenter",
  "Electrician",
  "Plumber",
  "Steel Fixer",
  "Painter",
  "Machine Operator",
  "Site Supervisor",
  "Other",
];

export const SKILL_CATEGORIES = [
  "Skilled",
  "Semi-Skilled",
  "Unskilled",
  "Supervisory",
];

export const EMPLOYMENT_TYPES = [
  "Full-Time",
  "Contract",
  "Daily Wage",
  "Subcontractor",
];

export const WORKER_AVAILABILITY_STATUSES = [
  "Available",
  "Assigned",
  "On Leave",
  "Inactive",
];

export const MACHINERY_CATEGORIES = [
  "Crane",
  "JCB / Excavator",
  "Bulldozer",
  "Tractor",
  "Concrete Mixer",
  "Concrete Pump",
  "Other",
];

export const MACHINERY_STATUSES = [
  "Available",
  "In Use",
  "Under Maintenance",
  "Out of Service",
];

export const ATTENDANCE_STATUSES = [
  "Present",
  "Absent",
  "On Leave",
  "Half Day",
];

export const TASK_STATUSES = [
  "Assigned",
  "In Progress",
  "Completed",
  "On Hold",
];

export const TASK_PRIORITIES = ["Low", "Medium", "High", "Urgent"];

export const ROLE_COLORS = {
  Mason: "#2563eb",
  "Steel Fixer": "#7c3aed",
  Carpenter: "#06b6d4",
  Helper: "#10b981",
  Electrician: "#f59e0b",
  Plumber: "#0ea5e9",
  Painter: "#ec4899",
  "Machine Operator": "#6366f1",
  "Site Supervisor": "#8b5cf6",
  Other: "#64748b",
};

export function getLocalDateStr(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function addDaysStr(dateStr, deltaDays) {
  const [y, m, d] = String(dateStr || getLocalDateStr())
    .split("-")
    .map(Number);
  const dt = new Date(y, (m || 1) - 1, d || 1);
  dt.setDate(dt.getDate() + deltaDays);
  return getLocalDateStr(dt);
}

export function daysBetween(startDateStr, endDateStr) {
  if (!startDateStr || !endDateStr) return 0;
  const a = new Date(`${startDateStr}T00:00:00`);
  const b = new Date(`${endDateStr}T00:00:00`);
  return Math.round((b.getTime() - a.getTime()) / 86400000);
}

export function getInitials(name) {
  const parts = String(name || "")
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return "WK";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

export function getAvatarPalette(nameOrId) {
  const palettes = [
    "from-blue-500 to-indigo-600",
    "from-violet-500 to-purple-600",
    "from-emerald-500 to-teal-600",
    "from-amber-500 to-orange-600",
    "from-sky-500 to-cyan-600",
    "from-rose-500 to-pink-600",
  ];
  const str = String(nameOrId || "W");
  let hash = 0;
  for (let i = 0; i < str.length; i += 1) {
    hash = (hash * 31 + str.charCodeAt(i)) % palettes.length;
  }
  return palettes[Math.abs(hash) % palettes.length];
}

export function formatShortDateLabel(dateStr) {
  if (!dateStr) return "";
  const dt = new Date(`${dateStr}T12:00:00`);
  if (Number.isNaN(dt.getTime())) return dateStr;
  return dt.toLocaleDateString("en-GB", { day: "numeric", month: "short" });
}

export function getWorkerTodayAttendance(workerId, attendanceRecords, dateStr = getLocalDateStr()) {
  return (attendanceRecords || []).find(
    (r) => r.workerId === workerId && r.date === dateStr
  );
}

export function computeAttendanceSummary(workers, attendanceRecords, dateStr = getLocalDateStr()) {
  const workerIds = new Set((workers || []).map((w) => w.id));
  const dayRecords = (attendanceRecords || []).filter(
    (r) => r.date === dateStr && workerIds.has(r.workerId)
  );
  const byWorker = new Map();
  dayRecords.forEach((r) => byWorker.set(r.workerId, r));

  let present = 0;
  let halfDay = 0;
  let absent = 0;
  let onLeave = 0;
  let unmarked = 0;

  (workers || []).forEach((w) => {
    const rec = byWorker.get(w.id);
    if (!rec) {
      unmarked += 1;
      return;
    }
    if (rec.status === "Present") present += 1;
    else if (rec.status === "Half Day") halfDay += 1;
    else if (rec.status === "On Leave") onLeave += 1;
    else if (rec.status === "Absent") absent += 1;
  });

  const totalWorkers = (workers || []).length;
  const effectivePresent = present + halfDay * 0.5;
  const attendancePct = totalWorkers
    ? Math.round((effectivePresent / totalWorkers) * 100)
    : 0;

  return {
    totalWorkers,
    present,
    halfDay,
    presentTotal: present + halfDay,
    absent,
    onLeave,
    unmarked,
    markedCount: byWorker.size,
    attendancePct,
  };
}

export function isWorkerUnavailableToday(worker, attendanceRecords = [], dateStr = getLocalDateStr()) {
  if (!worker) return { unavailable: true, blocked: true, reason: "Worker not found" };
  const todayAtt = getWorkerTodayAttendance(worker.id, attendanceRecords, dateStr);
  if (worker.availabilityStatus === "Inactive") {
    return { unavailable: true, blocked: true, reason: "Inactive" };
  }
  if (todayAtt?.status === "Absent" || todayAtt?.status === "On Leave") {
    return { unavailable: true, blocked: false, reason: `marked ${todayAtt.status} today` };
  }
  if (worker.availabilityStatus === "On Leave") {
    return { unavailable: true, blocked: false, reason: "On Leave" };
  }
  return { unavailable: false, blocked: false, reason: "" };
}

export function computeAttendanceTrend(
  workers,
  attendanceRecords,
  rangeKey = "7d",
  endDateStr = getLocalDateStr()
) {
  const workerIds = new Set((workers || []).map((w) => w.id));
  const dates = [];

  if (rangeKey === "month") {
    const [y, m, d] = endDateStr.split("-").map(Number);
    for (let day = 1; day <= d; day += 1) {
      dates.push(`${y}-${String(m).padStart(2, "0")}-${String(day).padStart(2, "0")}`);
    }
  } else {
    const count = rangeKey === "30d" ? 30 : 7;
    for (let i = count - 1; i >= 0; i -= 1) {
      dates.push(addDaysStr(endDateStr, -i));
    }
  }

  return dates.map((dt) => {
    const dayLogs = (attendanceRecords || []).filter(
      (r) => r.date === dt && workerIds.has(r.workerId)
    );
    let present = 0;
    let absent = 0;
    let onLeave = 0;
    let halfDay = 0;

    dayLogs.forEach((r) => {
      if (r.status === "Present") present += 1;
      else if (r.status === "Half Day") halfDay += 1;
      else if (r.status === "On Leave") onLeave += 1;
      else if (r.status === "Absent") absent += 1;
    });

    return {
      date: dt,
      label: formatShortDateLabel(dt),
      Present: present + halfDay,
      Absent: absent + onLeave,
      presentExact: present,
      halfDay,
      absentExact: absent,
      onLeave,
      totalLogged: dayLogs.length,
    };
  });
}

export function computeWorkerPerformance(
  workers,
  attendanceRecords,
  workAllocations,
  options = {}
) {
  const { startDate = "", endDate = "" } = options;
  const inRange = (dt) => {
    if (!dt) return true;
    if (startDate && dt < startDate) return false;
    if (endDate && dt > endDate) return false;
    return true;
  };

  return (workers || []).map((w) => {
    const workerAttendance = (attendanceRecords || []).filter(
      (a) => a.workerId === w.id && inRange(a.date)
    );
    const totalDays = workerAttendance.length;
    const presentDays = workerAttendance.filter((a) => a.status === "Present").length;
    const halfDays = workerAttendance.filter((a) => a.status === "Half Day").length;
    const absentDays = workerAttendance.filter((a) => a.status === "Absent").length;
    const leaveDays = workerAttendance.filter((a) => a.status === "On Leave").length;

    const attendancePct = totalDays
      ? Math.round(((presentDays + halfDays * 0.5) / totalDays) * 100)
      : null;

    const workerTasks = (workAllocations || []).filter((t) => {
      const assigned = Array.isArray(t.assignedWorkerIds)
        ? t.assignedWorkerIds.includes(w.id)
        : false;
      if (!assigned) return false;
      const taskStart = t.startDate || t.dueDate;
      const taskEnd = t.dueDate || t.startDate;
      if (startDate && taskEnd && taskEnd < startDate) return false;
      if (endDate && taskStart && taskStart > endDate) return false;
      return true;
    });

    const tasksAssigned = workerTasks.length;
    const tasksCompleted = workerTasks.filter((t) => t.status === "Completed").length;
    const activeTasks = workerTasks.filter(
      (t) => t.status === "Assigned" || t.status === "In Progress"
    ).length;
    const pendingTasks = tasksAssigned - tasksCompleted;
    const completionRate = tasksAssigned
      ? Math.round((tasksCompleted / tasksAssigned) * 100)
      : null;

    const participationDays = presentDays + halfDays;
    const workParticipationPct = totalDays
      ? Math.round((participationDays / totalDays) * 100)
      : null;

    return {
      worker: w,
      totalDays,
      presentDays,
      halfDays,
      absentDays,
      leaveDays,
      attendancePct,
      tasksAssigned,
      tasksCompleted,
      activeTasks,
      pendingTasks,
      completionRate,
      participationDays,
      workParticipationPct,
    };
  });
}

export function getMaintenanceUrgency(machine, todayStr = getLocalDateStr()) {
  if (!machine) return { label: "Unknown", tone: "slate", isDue: false, daysLeft: null };
  if (machine.status === "Out of Service") {
    return { label: "Out of Service", tone: "rose", isDue: true, daysLeft: 0 };
  }
  if (machine.status === "Under Maintenance") {
    return { label: "Under Maintenance", tone: "amber", isDue: true, daysLeft: 0 };
  }
  if (!machine.nextMaintenanceDue) {
    return { label: "Scheduled OK", tone: "emerald", isDue: false, daysLeft: null };
  }
  const diff = daysBetween(todayStr, machine.nextMaintenanceDue);
  if (diff < 0) {
    return {
      label: `Overdue by ${Math.abs(diff)}d`,
      tone: "rose",
      isDue: true,
      daysLeft: diff,
    };
  }
  if (diff <= 7) {
    return {
      label: diff === 0 ? "Due Today" : `Due in ${diff}d`,
      tone: "amber",
      isDue: true,
      daysLeft: diff,
    };
  }
  return { label: `Due in ${diff}d`, tone: "emerald", isDue: false, daysLeft: diff };
}

export function computeWorkerModuleAlerts(
  workers,
  machinery,
  attendanceRecords,
  workAllocations,
  todayStr = getLocalDateStr()
) {
  const alerts = [];
  const summary = computeAttendanceSummary(workers, attendanceRecords, todayStr);

  if (summary.totalWorkers > 0 && summary.attendancePct < 80) {
    alerts.push({
      id: "w-alert-low-att",
      type: "Low Attendance",
      severity: summary.attendancePct < 65 ? "critical" : "warning",
      title: "Worker Attendance Low",
      description: `${summary.attendancePct}% attendance today (${summary.presentTotal}/${summary.totalWorkers} on site)`,
      targetTab: "attendance",
      timeLabel: "Today",
    });
  }

  // Maintenance due or under maintenance
  (machinery || []).forEach((m) => {
    const urg = getMaintenanceUrgency(m, todayStr);
    if (urg.isDue) {
      alerts.push({
        id: `w-alert-mach-${m.id}`,
        type: "Machinery Maintenance",
        severity: urg.tone === "rose" ? "critical" : "warning",
        title:
          m.status === "Out of Service"
            ? `${m.id} Out of Service`
            : m.status === "Under Maintenance"
            ? `${m.id} Under Maintenance`
            : "Machine Maintenance Due",
        description: `${m.name} (${m.id}) • ${urg.label}`,
        targetTab: "machinery",
        timeLabel: m.nextMaintenanceDue || "Now",
      });
    }
  });

  // Overdue tasks
  (workAllocations || []).forEach((task) => {
    if (task.status !== "Completed" && task.dueDate && task.dueDate < todayStr) {
      const overdueDays = Math.abs(daysBetween(todayStr, task.dueDate));
      alerts.push({
        id: `w-alert-task-${task.id}`,
        type: "Overdue Task",
        severity: "critical",
        title: `Overdue Task: ${task.taskName}`,
        description: `${task.location} • Due ${task.dueDate} (${overdueDays}d overdue)`,
        targetTab: "allocation",
        timeLabel: `${overdueDays}d late`,
      });
    }
  });

  // Unavailable workers assigned to active tasks
  const activeTasks = (workAllocations || []).filter(
    (t) => t.status === "Assigned" || t.status === "In Progress"
  );
  const busyWorkerIds = new Set();
  activeTasks.forEach((t) => {
    (t.assignedWorkerIds || []).forEach((id) => busyWorkerIds.add(id));
  });

  (workers || []).forEach((w) => {
    const todayAtt = getWorkerTodayAttendance(w.id, attendanceRecords, todayStr);
    const isUnavailable =
      w.availabilityStatus === "On Leave" ||
      w.availabilityStatus === "Inactive" ||
      todayAtt?.status === "Absent" ||
      todayAtt?.status === "On Leave";

    if (isUnavailable && busyWorkerIds.has(w.id)) {
      alerts.push({
        id: `w-alert-unavail-${w.id}`,
        type: "Unavailable Worker",
        severity: "warning",
        title: `${w.fullName} Unavailable`,
        description: `${w.role} (${w.id}) is ${todayAtt?.status || w.availabilityStatus} while assigned to active work`,
        targetTab: "allocation",
        timeLabel: "Action needed",
      });
    }
  });

  // Workers without assignments (Available & Present today but idle)
  const idleWorkers = (workers || []).filter((w) => {
    if (w.availabilityStatus !== "Available") return false;
    const todayAtt = getWorkerTodayAttendance(w.id, attendanceRecords, todayStr);
    const isOnSite = !todayAtt || todayAtt.status === "Present" || todayAtt.status === "Half Day";
    return isOnSite && !busyWorkerIds.has(w.id);
  });

  if (idleWorkers.length > 0) {
    alerts.push({
      id: "w-alert-unassigned",
      type: "Unassigned Workforce",
      severity: "info",
      title: `${idleWorkers.length} Worker${idleWorkers.length > 1 ? "s" : ""} Without Assignments`,
      description: `${idleWorkers
        .slice(0, 2)
        .map((w) => w.fullName)
        .join(", ")}${idleWorkers.length > 2 ? ` +${idleWorkers.length - 2} more` : ""} ready for task allocation`,
      targetTab: "allocation",
      timeLabel: "Available",
    });
  }

  return alerts;
}

export function exportRowsToCsv(filename, headers, rows) {
  const esc = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;
  const csv = [
    headers.map(esc).join(","),
    ...rows.map((r) => r.map(esc).join(",")),
  ].join("\n");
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

export function normalizeWorkerRecord(w, projects = []) {
  const defaultProj = projects[0] || {
    id: "proj-abc-res",
    name: "ABC Residential Building",
  };
  const proj = projects.find((p) => p.id === w.projectId) || defaultProj;
  return {
    id: w.id || `W-${Date.now()}`,
    fullName: w.fullName || "Site Worker",
    photoUrl: w.photoUrl || "",
    mobile: w.mobile || "",
    email: w.email || "",
    role: WORKER_ROLES.includes(w.role) ? w.role : "Other",
    skillCategory: SKILL_CATEGORIES.includes(w.skillCategory) ? w.skillCategory : "Skilled",
    employmentType: EMPLOYMENT_TYPES.includes(w.employmentType)
      ? w.employmentType
      : "Full-Time",
    projectId: w.projectId || proj.id,
    projectName: w.projectName || proj.name,
    joiningDate: w.joiningDate || getLocalDateStr(),
    dailyWage: Math.max(0, Number(w.dailyWage ?? 650)),
    availabilityStatus: WORKER_AVAILABILITY_STATUSES.includes(w.availabilityStatus)
      ? w.availabilityStatus
      : "Available",
    emergencyContact: w.emergencyContact || "",
    address: w.address || "",
  };
}

export function normalizeMachineryRecord(m, projects = []) {
  const defaultProj = projects[0] || {
    id: "proj-abc-res",
    name: "ABC Residential Building",
  };
  const proj = projects.find((p) => p.id === m.projectId) || defaultProj;
  return {
    id: m.id || `MCH-${Date.now()}`,
    name: m.name || "Construction Equipment",
    category: MACHINERY_CATEGORIES.includes(m.category) ? m.category : "Other",
    registrationNumber: m.registrationNumber || "",
    projectId: m.projectId || proj.id,
    projectName: m.projectName || proj.name,
    operatorId: m.operatorId || "",
    operatorName: m.operatorName || "Unassigned",
    status: MACHINERY_STATUSES.includes(m.status) ? m.status : "Available",
    purchaseDate: m.purchaseDate || "",
    lastMaintenanceDate: m.lastMaintenanceDate || "",
    nextMaintenanceDue: m.nextMaintenanceDue || "",
    notes: m.notes || "",
  };
}
