import { addDaysStr, daysBetween, getLocalDateStr } from "./workerHelpers.js";

export const ELEMENT_TYPES = [
  "Slab",
  "Beam",
  "Column",
  "Footing",
  "Foundation",
  "Other",
];

export const CONCRETE_GRADES = [
  "M15",
  "M20",
  "M25",
  "M30",
  "M35",
  "M40",
  "M45",
  "M50",
];

export const CURING_METHODS = [
  "Ponding",
  "Continuous water spraying",
  "Wet coverings",
  "Membrane curing",
  "Other approved method",
];

export const CURING_SHIFTS = [
  { id: "Morning", label: "Morning (6 AM - 9 AM)", defaultTime: "07:30" },
  { id: "Midday", label: "Midday (12 PM - 3 PM)", defaultTime: "13:30" },
  { id: "Evening", label: "Evening (6 PM - 9 PM)", defaultTime: "18:30" },
];

export const POUR_STATUSES = [
  "Active",
  "Scheduled",
  "Completed",
  "Delayed",
  "On Hold",
];

export const ACTIVITY_STATUSES = [
  "Completed",
  "Pending",
  "Missed",
  "Overdue",
];

export const MOISTURE_CONDITIONS = [
  "Surface Wet / Ponded",
  "Moist / Damp",
  "Covered with Wet Hessian",
  "Membrane Intact",
  "Rain Protected",
  "Dry - Needs Immediate Watering",
];

/**
 * Normalizes legacy or user-edited pour records safely.
 */
export function normalizeCuringPour(raw, projects = []) {
  if (!raw || typeof raw !== "object") return null;
  const proj = projects.find((p) => p.id === raw.projectId) || projects[0];
  const castingDate = raw.castingDate || getLocalDateStr();
  const curingStartDate = raw.curingStartDate || castingDate;
  const plannedDurationDays = Math.max(1, Math.min(60, Number(raw.plannedDurationDays) || 7));
  const expectedCompletionDate =
    raw.expectedCompletionDate || addDaysStr(curingStartDate, plannedDurationDays - 1);

  return {
    id: String(raw.id || `POUR-${Date.now()}`),
    projectId: raw.projectId || proj?.id || "proj-abc-res",
    projectName: raw.projectName || proj?.name || "ABC Residential Building",
    elementName: String(raw.elementName || "Unnamed Element").trim(),
    elementType: ELEMENT_TYPES.includes(raw.elementType) ? raw.elementType : "Other",
    location: String(raw.location || "Site Zone").trim(),
    concreteGrade: String(raw.concreteGrade || "M25").trim(),
    castingDate,
    castingTime: String(raw.castingTime || "09:00"),
    mixDetails: String(raw.mixDetails || "").trim(),
    curingMethod: CURING_METHODS.includes(raw.curingMethod)
      ? raw.curingMethod
      : raw.curingMethod || "Ponding",
    plannedDurationDays,
    specificationRef: String(raw.specificationRef || "IS 456:2000 Cl. 13.5 (Illustrative)").trim(),
    supervisor: String(raw.supervisor || "Site Engineer").trim(),
    assignedWorkerId: String(raw.assignedWorkerId || ""),
    assignedWorkerName: String(raw.assignedWorkerName || ""),
    curingStartDate,
    expectedCompletionDate,
    actualCompletionDate: raw.actualCompletionDate ? String(raw.actualCompletionDate) : "",
    status: POUR_STATUSES.includes(raw.status) ? raw.status : "Active",
    remarks: String(raw.remarks || "").trim(),
  };
}

/**
 * Engineering-rule-based illustrative curing guidance.
 * Never claims certification; always surfaces basis and requires engineer approval.
 */
export function getIllustrativeCuringGuidance({
  elementType = "Slab",
  concreteGrade = "M25",
  curingMethod = "Ponding",
  cementType = "OPC",
  weather = null,
}) {
  let baseDays = 7;
  const reasons = [];

  if (cementType === "Blended / Pozzolanic (PPC/PSC)") {
    baseDays = 10;
    reasons.push("Blended/pozzolanic cement typically requires an extended moist-curing baseline (illustrative 10d).");
  } else {
    reasons.push("Standard OPC structural concrete illustrative baseline is 7 days (IS 456 Cl. 13.5 reference).");
  }

  if (elementType === "Foundation" || elementType === "Footing") {
    baseDays = Math.max(baseDays, 10);
    reasons.push("Substructure/mass footing elements benefit from >=10 days moisture & thermal gradient control.");
  } else if (elementType === "Slab") {
    reasons.push("Exposed horizontal slab surface has higher evaporation area; maintain continuous moisture barrier.");
  } else if (elementType === "Column" || elementType === "Beam") {
    reasons.push("Vertical/elevated members require secure wet coverings or frequent spraying after formwork stripping.");
  }

  const gradeNum = parseInt(String(concreteGrade).replace(/\D/g, ""), 10) || 25;
  if (gradeNum >= 35) {
    baseDays = Math.max(baseDays, 10);
    reasons.push(`Higher grade (${concreteGrade}) lower w/c mix benefits from >=10 days uninterrupted curing.`);
  }

  let recommendedShifts = ["Morning", "Midday", "Evening"];
  if (curingMethod === "Ponding") {
    recommendedShifts = ["Morning", "Evening"];
    reasons.push("Ponding maintains standing water; twice-daily depth & bund checks are typically sufficient.");
  } else if (curingMethod === "Membrane curing") {
    recommendedShifts = ["Morning", "Evening"];
    reasons.push("Membrane curing requires film continuity inspection rather than continuous water application.");
  } else if (curingMethod === "Continuous water spraying" || curingMethod === "Wet coverings") {
    recommendedShifts = ["Morning", "Midday", "Evening"];
    reasons.push("Spraying / wet coverings require Morning, Midday, and Evening moisture verification.");
  }

  const temp = Number(weather?.temperature);
  const humidity = Number(weather?.humidity);
  if (Number.isFinite(temp) && temp >= 35) {
    baseDays += 2;
    recommendedShifts = ["Morning", "Midday", "Evening"];
    reasons.push(`High ambient temperature (${temp}°C${weather?.isDemo ? " demo" : ""}) increases evaporation; +2d advisory buffer suggested.`);
  } else if (Number.isFinite(temp) && temp <= 5) {
    baseDays += 3;
    reasons.push(`Cold ambient temperature (${temp}°C${weather?.isDemo ? " demo" : ""}) slows hydration; +3d thermal protection buffer suggested.`);
  }

  if (Number.isFinite(humidity) && humidity <= 35) {
    recommendedShifts = ["Morning", "Midday", "Evening"];
    reasons.push(`Low relative humidity (${humidity}%) elevates rapid drying risk; midday check enforced.`);
  }

  return {
    recommendedDays: Math.min(28, baseDays),
    recommendedShifts,
    basis: `Illustrative Guidance (${elementType}, ${concreteGrade}, ${curingMethod})`,
    disclaimer:
      "Illustrative rule-based suggestion only — verify against approved structural specification and engineer judgment before approval.",
    reasons,
    isIllustrative: true,
  };
}

/**
 * Generates daily curing tasks for a schedule.
 */
export function generateTasksFromSchedule({
  pour,
  scheduleId,
  startDate,
  durationDays,
  shifts = ["Morning", "Midday", "Evening"],
  method,
  todayStr = getLocalDateStr(),
}) {
  const tasks = [];
  const cleanShifts = shifts.length > 0 ? shifts : ["Morning", "Evening"];
  const schTag = scheduleId ? `${scheduleId}-` : "";
  for (let d = 0; d < durationDays; d += 1) {
    const plannedDate = addDaysStr(startDate, d);
    const dayNumber = d + 1;
    cleanShifts.forEach((shiftName) => {
      const shiftMeta = CURING_SHIFTS.find((s) => s.id === shiftName) || CURING_SHIFTS[0];
      const isPast = plannedDate < todayStr;
      tasks.push({
        id: `CTSK-${pour.id}-${schTag}D${dayNumber}-${shiftName.slice(0, 3).toUpperCase()}`,
        scheduleId,
        pourId: pour.id,
        projectId: pour.projectId,
        projectName: pour.projectName,
        elementName: pour.elementName,
        dayNumber,
        plannedDate,
        shift: shiftName,
        shiftLabel: shiftMeta.label,
        plannedTime: shiftMeta.defaultTime,
        method: method || pour.curingMethod,
        status: isPast ? "Overdue" : "Pending",
        completedAt: "",
        logId: "",
      });
    });
  }
  return tasks;
}

/**
 * Determines whether a scheduled curing task is due for compliance evaluation
 * (planned on/before today, or already completed/missed/overdue).
 * Future pending tasks are never treated as due-task failures.
 */
export function isDueCuringTask(task, todayStr = getLocalDateStr()) {
  if (!task) return false;
  return (
    task.plannedDate <= todayStr ||
    task.status === "Completed" ||
    task.status === "Missed" ||
    task.status === "Overdue"
  );
}

/**
 * Resolves the actual completion date (YYYY-MM-DD) for a completed task
 * from its linked activity log or completedAt timestamp so historical
 * progress charts never retroactively rewrite earlier dates.
 */
export function getTaskCompletionDate(task, logsById = new Map()) {
  if (!task || task.status !== "Completed") return "";
  if (task.logId && logsById.has(task.logId)) {
    const log = logsById.get(task.logId);
    if (log?.date) return log.date;
  }
  if (task.completedAt && /^\d{4}-\d{2}-\d{2}/.test(task.completedAt)) {
    return task.completedAt.slice(0, 10);
  }
  return task.plannedDate || "";
}

/**
 * Computes progress for a single pour using its real tasks and logs,
 * separating Overall Schedule Completion from Due Task Compliance.
 */
export function computePourProgress(pour, tasks = [], logs = [], todayStr = getLocalDateStr()) {
  const pourTasks = tasks.filter((t) => t.pourId === pour.id);
  const pourLogs = logs.filter((l) => l.pourId === pour.id);

  if (pourTasks.length > 0) {
    const completedCount = pourTasks.filter((t) => t.status === "Completed").length;
    const missedCount = pourTasks.filter((t) => t.status === "Missed").length;
    const overdueCount = pourTasks.filter(
      (t) => t.status === "Overdue" || (t.status === "Pending" && t.plannedDate < todayStr)
    ).length;
    const pendingCount = pourTasks.filter(
      (t) => t.status === "Pending" && t.plannedDate >= todayStr
    ).length;
    const dueTasks = pourTasks.filter((t) => isDueCuringTask(t, todayStr));
    const dueCompletedCount = dueTasks.filter((t) => t.status === "Completed").length;
    const dueCompliancePct =
      dueTasks.length > 0 ? Math.round((dueCompletedCount / dueTasks.length) * 100) : null;
    const pct = Math.round((completedCount / pourTasks.length) * 100);
    return {
      pct,
      completedCount,
      totalCount: pourTasks.length,
      dueCount: dueTasks.length,
      dueCompletedCount,
      dueCompliancePct,
      overdueCount,
      missedCount,
      pendingCount,
      logsCount: pourLogs.length,
    };
  }

  // Fallback if schedule has not yet been generated: base solely on logged completed days vs plannedDurationDays
  const uniqueCompletedDays = new Set(
    pourLogs.filter((l) => l.status === "Completed").map((l) => l.date)
  ).size;
  const plannedDays = Math.max(1, Number(pour.plannedDurationDays) || 7);
  const pct =
    pour.status === "Completed"
      ? 100
      : Math.min(100, Math.round((uniqueCompletedDays / plannedDays) * 100));

  return {
    pct,
    completedCount: uniqueCompletedDays,
    totalCount: plannedDays,
    dueCount: 0,
    dueCompletedCount: 0,
    dueCompliancePct: pour.status === "Completed" ? 100 : null,
    overdueCount: 0,
    missedCount: pourLogs.filter((l) => l.status === "Missed").length,
    pendingCount: Math.max(0, plannedDays - uniqueCompletedDays),
    logsCount: pourLogs.length,
  };
}

/**
 * Computes dashboard KPIs, progress chart series, project-wise and element-wise metrics
 * strictly from real stored records.
 */
export function computeCuringMetrics({
  pours = [],
  schedules = [],
  tasks = [],
  logs = [],
  projects = [],
  dateRange = "14d",
  elementFilter = "ALL",
  todayStr = getLocalDateStr(),
}) {
  const filteredPours =
    elementFilter === "ALL" ? pours : pours.filter((p) => p.id === elementFilter);
  const pourIds = new Set(filteredPours.map((p) => p.id));

  const scopedTasks = tasks.filter((t) => pourIds.has(t.pourId));
  const scopedLogs = logs.filter((l) => pourIds.has(l.pourId));

  const activePours = filteredPours.filter(
    (p) => p.status === "Active" || p.status === "Delayed"
  );

  // Prior period comparison for Active Pours ONLY when historical pours exist in prior 7-day window
  const recentWindowStart = addDaysStr(todayStr, -6);
  const priorWindowStart = addDaysStr(todayStr, -13);
  const priorWindowEnd = addDaysStr(todayStr, -7);

  const poursRecent7d = filteredPours.filter(
    (p) => p.curingStartDate >= recentWindowStart && p.curingStartDate <= todayStr
  ).length;
  const poursPrior7d = filteredPours.filter(
    (p) => p.curingStartDate >= priorWindowStart && p.curingStartDate <= priorWindowEnd
  ).length;
  const hasActivePoursComparison = poursPrior7d > 0;
  const activePoursDelta = hasActivePoursComparison ? poursRecent7d - poursPrior7d : null;

  // Compliance: tasks scheduled up to today (or already completed/missed/overdue)
  // Future pending tasks are strictly excluded from compliance denominator.
  const evaluatedTasks = scopedTasks.filter((t) => isDueCuringTask(t, todayStr));
  const completedDueTasksCount = evaluatedTasks.filter((t) => t.status === "Completed").length;
  const compliancePct =
    evaluatedTasks.length > 0
      ? Math.round((completedDueTasksCount / evaluatedTasks.length) * 100)
      : null;

  const totalCompletedTasksCount = scopedTasks.filter((t) => t.status === "Completed").length;

  // Prior week compliance comparison ONLY if prior-week evaluated tasks exist
  const priorEvaluated = scopedTasks.filter(
    (t) => t.plannedDate >= priorWindowStart && t.plannedDate <= priorWindowEnd
  );
  const recentEvaluated = scopedTasks.filter(
    (t) => t.plannedDate >= recentWindowStart && t.plannedDate <= todayStr
  );
  let complianceDelta = null;
  if (priorEvaluated.length > 0 && recentEvaluated.length > 0) {
    const priorPct = Math.round(
      (priorEvaluated.filter((t) => t.status === "Completed").length / priorEvaluated.length) * 100
    );
    const recentPct = Math.round(
      (recentEvaluated.filter((t) => t.status === "Completed").length / recentEvaluated.length) * 100
    );
    complianceDelta = recentPct - priorPct;
  }

  // Today's Tasks summary
  const todaysScheduledTasks = scopedTasks.filter((t) => t.plannedDate === todayStr);
  const overdueTasksAll = scopedTasks.filter(
    (t) => t.status === "Overdue" || (t.status === "Pending" && t.plannedDate < todayStr)
  );
  const todayCompleted = todaysScheduledTasks.filter((t) => t.status === "Completed").length;
  const todayPending = todaysScheduledTasks.filter((t) => t.status === "Pending").length;
  const todayMissed = todaysScheduledTasks.filter((t) => t.status === "Missed").length;
  const todayOverdue = todaysScheduledTasks.filter((t) => t.status === "Overdue").length;

  // Element-wise progress
  const elementProgressList = filteredPours.map((pour) => {
    const stats = computePourProgress(pour, scopedTasks, scopedLogs, todayStr);
    const schedule = schedules.find((s) => s.pourId === pour.id);
    return {
      pourId: pour.id,
      elementName: pour.elementName,
      elementType: pour.elementType,
      projectId: pour.projectId,
      projectName: pour.projectName,
      location: pour.location,
      grade: pour.concreteGrade,
      method: pour.curingMethod,
      status: pour.status,
      hasApprovedSchedule: Boolean(schedule && schedule.approved),
      scheduleStatus: schedule?.status || "Unscheduled",
      ...stats,
    };
  });

  // Overall curing completion % (all scheduled tasks including future days)
  const overallCompletionPct =
    scopedTasks.length > 0
      ? Math.round((totalCompletedTasksCount / scopedTasks.length) * 100)
      : elementProgressList.length > 0
      ? Math.round(
          elementProgressList.reduce((sum, e) => sum + e.pct, 0) / elementProgressList.length
        )
      : 0;

  // Daily progress history (real cumulative planned vs actual over real completion dates)
  const logsById = new Map();
  scopedLogs.forEach((l) => logsById.set(l.id, l));

  const allDatesSet = new Set(scopedTasks.map((t) => t.plannedDate));
  scopedLogs.forEach((l) => {
    if (l.date) allDatesSet.add(l.date);
  });
  scopedTasks.forEach((t) => {
    const cDate = getTaskCompletionDate(t, logsById);
    if (cDate) allDatesSet.add(cDate);
  });
  let sortedDates = Array.from(allDatesSet).sort();

  if (sortedDates.length > 0 && dateRange !== "all") {
    const daysLimit = dateRange === "7d" ? 7 : dateRange === "28d" ? 28 : 14;
    const cutoff = addDaysStr(todayStr, -(daysLimit - 1));
    const filteredDates = sortedDates.filter((d) => d >= cutoff && d <= addDaysStr(todayStr, 3));
    if (filteredDates.length > 0) {
      sortedDates = filteredDates;
    }
  }

  const totalScheduledInScope = Math.max(1, scopedTasks.length);
  const dailyProgressSeries = sortedDates.map((dateStr, idx) => {
    const plannedByDate = scopedTasks.filter((t) => t.plannedDate <= dateStr).length;
    const completedByDate = scopedTasks.filter((t) => {
      if (t.status !== "Completed") return false;
      const cDate = getTaskCompletionDate(t, logsById);
      return cDate && cDate <= dateStr;
    }).length;
    const dt = new Date(`${dateStr}T00:00:00`);
    const shortLabel = dt.toLocaleDateString("en-GB", { day: "2-digit", month: "short" });
    const isFuture = dateStr > todayStr;
    return {
      date: dateStr,
      label: shortLabel,
      dayTag: `Day ${idx + 1}`,
      planned: Math.round((plannedByDate / totalScheduledInScope) * 100),
      actual: isFuture ? null : Math.round((completedByDate / totalScheduledInScope) * 100),
      completedCount: isFuture ? null : completedByDate,
      plannedCount: plannedByDate,
    };
  });

  // Project-wise progress
  const projectMap = new Map();
  projects.forEach((proj) => {
    const pPours = pours.filter((p) => p.projectId === proj.id);
    if (pPours.length === 0) return;
    const pTasks = tasks.filter((t) => t.projectId === proj.id);
    const pCompleted = pTasks.filter((t) => t.status === "Completed").length;
    const pDue = pTasks.filter((t) => isDueCuringTask(t, todayStr));
    const pPct =
      pTasks.length > 0
        ? Math.round((pCompleted / pTasks.length) * 100)
        : Math.round(
            pPours.reduce(
              (s, pr) => s + computePourProgress(pr, tasks, logs, todayStr).pct,
              0
            ) / pPours.length
          );
    const pCompliance =
      pDue.length > 0
        ? Math.round((pDue.filter((t) => t.status === "Completed").length / pDue.length) * 100)
        : null;

    projectMap.set(proj.id, {
      projectId: proj.id,
      projectName: proj.name,
      shortName: proj.name.split(" ").slice(0, 2).join(" "),
      pourCount: pPours.length,
      activeCount: pPours.filter((p) => p.status === "Active" || p.status === "Delayed").length,
      progressPct: pPct,
      compliancePct: pCompliance,
    });
  });

  return {
    activePoursCount: activePours.length,
    totalPoursCount: filteredPours.length,
    completedPoursCount: filteredPours.filter((p) => p.status === "Completed").length,
    activePoursDelta,
    compliancePct,
    complianceDelta,
    evaluatedTasksCount: evaluatedTasks.length,
    completedTasksCount: completedDueTasksCount,
    totalCompletedTasksCount,
    totalScheduledTasksCount: scopedTasks.length,
    todayTasks: {
      total: todaysScheduledTasks.length,
      completed: todayCompleted,
      pending: todayPending,
      overdue: todayOverdue,
      missed: todayMissed,
      totalOverdueAllDays: overdueTasksAll.length,
      items: todaysScheduledTasks,
    },
    overallCompletionPct,
    dailyProgressSeries,
    projectProgressList: Array.from(projectMap.values()),
    elementProgressList,
  };
}

/**
 * Generates deterministic rule-based alerts & recommendations from real curing data and weather.
 */
export function evaluateCuringAlerts({
  pours = [],
  schedules = [],
  tasks = [],
  logs = [],
  weather = null,
  resolvedMap = {},
  todayStr = getLocalDateStr(),
}) {
  const generated = [];

  // 1. Weather-driven rule-based alerts (only from actual weather state)
  if (weather && Number.isFinite(Number(weather.temperature))) {
    const temp = Number(weather.temperature);
    const humidity = Number(weather.humidity);
    const wind = Number(weather.windSpeed);
    const cond = String(weather.condition || "").toLowerCase();
    const rainText = String(weather.rainForecast || "").toLowerCase();
    const hasRain =
      Number(weather.precipitation) > 0 ||
      cond.includes("rain") ||
      cond.includes("drizzle") ||
      cond.includes("shower") ||
      cond.includes("thunder") ||
      rainText.includes("mm active") ||
      rainText.includes("rain");

    const sourceTag = weather.isDemo ? "Sample weather data" : "Live Open-Meteo";

    if (hasRain) {
      generated.push({
        id: "cal-weather-rain",
        category: "Weather",
        severity: "critical",
        title: `Rain Alert (${sourceTag})`,
        message:
          "Protect fresh concrete from excessive rainfall and surface damage according to the approved site method statement.",
        relatedPourId: pours.find((p) => p.status === "Active")?.id || "",
        relatedElement: pours.find((p) => p.status === "Active")?.elementName || "Active Pours",
        sourceLabel: sourceTag,
        resolved: Boolean(resolvedMap["cal-weather-rain"]),
      });
    }

    if (temp >= 35) {
      generated.push({
        id: "cal-weather-heat",
        category: "Weather",
        severity: "warning",
        title: `Excessive Heat Advisory (${temp}°C • ${sourceTag})`,
        message:
          "Hot weather: monitor moisture loss and maintain the approved curing procedure without letting concrete surfaces dry out.",
        relatedPourId: pours.find((p) => p.status === "Active")?.id || "",
        relatedElement: pours.find((p) => p.status === "Active")?.elementName || "Exposed Slabs",
        sourceLabel: sourceTag,
        resolved: Boolean(resolvedMap["cal-weather-heat"]),
      });
    } else if (temp <= 5) {
      generated.push({
        id: "cal-weather-cold",
        category: "Weather",
        severity: "critical",
        title: `Cold Weather Protection Alert (${temp}°C • ${sourceTag})`,
        message:
          "Cold conditions detected: follow project-specified thermal insulation and minimum concrete temperature monitoring.",
        relatedPourId: pours.find((p) => p.status === "Active")?.id || "",
        relatedElement: pours.find((p) => p.status === "Active")?.elementName || "Fresh Pours",
        sourceLabel: sourceTag,
        resolved: Boolean(resolvedMap["cal-weather-cold"]),
      });
    }

    if ((temp >= 30 && Number.isFinite(humidity) && humidity <= 35) || (Number.isFinite(wind) && wind >= 25)) {
      generated.push({
        id: "cal-weather-evap",
        category: "Weather",
        severity: "warning",
        title: `Rapid Moisture Loss Risk (${sourceTag})`,
        message:
          "Low humidity or elevated wind increases surface evaporation. Inspect wet coverings and ponding depth between scheduled shifts.",
        relatedPourId: pours.find((p) => p.status === "Active")?.id || "",
        relatedElement: "Exposed Horizontal Elements",
        sourceLabel: sourceTag,
        resolved: Boolean(resolvedMap["cal-weather-evap"]),
      });
    }
  }

  // 2. Missed curing activities (grouped by pour so none are hidden)
  const missedByPour = new Map();
  tasks
    .filter((t) => t.status === "Missed")
    .forEach((t) => {
      if (!missedByPour.has(t.pourId)) missedByPour.set(t.pourId, []);
      missedByPour.get(t.pourId).push(t);
    });
  logs
    .filter((l) => l.status === "Missed")
    .forEach((l) => {
      if (!missedByPour.has(l.pourId)) missedByPour.set(l.pourId, [l]);
      else if (!missedByPour.get(l.pourId).some((item) => item.id === l.taskId || item.id === l.id)) {
        missedByPour.get(l.pourId).push(l);
      }
    });
  missedByPour.forEach((list, pourId) => {
    const sample = list[0];
    const id = `cal-missed-${pourId}`;
    generated.push({
      id,
      category: "Compliance",
      severity: "critical",
      title: `Missed Curing Activity (${list.length}) — ${sample.elementName}`,
      message:
        "A scheduled curing activity has been marked Missed. Verify site conditions and update the curing log.",
      relatedPourId: pourId,
      relatedProjectId: sample.projectId || "",
      relatedElement: sample.elementName,
      sourceLabel: `${sample.plannedDate || sample.date} • ${sample.shift}`,
      resolved: Boolean(resolvedMap[id]),
    });
  });

  // 3. Overdue tasks
  const overdueTasks = tasks.filter(
    (t) => t.status === "Overdue" || (t.status === "Pending" && t.plannedDate < todayStr)
  );
  if (overdueTasks.length > 0) {
    const groupedByPour = new Map();
    overdueTasks.forEach((t) => {
      if (!groupedByPour.has(t.pourId)) groupedByPour.set(t.pourId, []);
      groupedByPour.get(t.pourId).push(t);
    });
    groupedByPour.forEach((list, pourId) => {
      const id = `cal-overdue-${pourId}`;
      const first = list[0];
      generated.push({
        id,
        category: "Schedule",
        severity: "warning",
        title: `${list.length} Overdue Curing Task${list.length > 1 ? "s" : ""} — ${first.elementName}`,
        message: `Scheduled curing shift(s) prior to ${todayStr} remain open. Verify moisture state and update the curing log.`,
        relatedPourId: pourId,
        relatedProjectId: first.projectId || "",
        relatedElement: first.elementName,
        sourceLabel: `${list.length} open task(s)`,
        resolved: Boolean(resolvedMap[id]),
      });
    });
  }

  // 4. Incomplete / unapproved schedules for Active pours
  pours
    .filter((p) => p.status === "Active" || p.status === "Scheduled")
    .forEach((pour) => {
      const sch = schedules.find((s) => s.pourId === pour.id);
      if (!sch || !sch.approved) {
        const id = `cal-noschedule-${pour.id}`;
        generated.push({
          id,
          category: "Schedule",
          severity: "warning",
          title: `Schedule Approval Pending — ${pour.elementName}`,
          message: sch
            ? "A draft curing schedule exists but has not yet been approved and activated by the engineer."
            : "Active concrete pour does not yet have an approved curing schedule generated.",
          relatedPourId: pour.id,
          relatedProjectId: pour.projectId || "",
          relatedElement: pour.elementName,
          sourceLabel: pour.projectName,
          resolved: Boolean(resolvedMap[id]),
        });
      }
    });

  return generated;
}

export function exportRowsToCsv(filename, headers, rows) {
  const escape = (val) => {
    const str = String(val ?? "");
    if (/[",\n]/.test(str)) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };
  const csvLines = [
    headers.map(escape).join(","),
    ...rows.map((r) => r.map(escape).join(",")),
  ];
  const blob = new Blob([csvLines.join("\n")], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.setAttribute("download", filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function formatShortDate(dateStr) {
  if (!dateStr) return "—";
  const d = new Date(`${dateStr}T00:00:00`);
  if (Number.isNaN(d.getTime())) return dateStr;
  return d.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
}

export function getDaysRemaining(expectedDateStr, todayStr = getLocalDateStr()) {
  if (!expectedDateStr) return null;
  return daysBetween(todayStr, expectedDateStr);
}
