import { addDaysStr, daysBetween, getLocalDateStr } from "./workerHelpers.js";

export const ACTIVITY_STATUSES = ["Pending", "In Progress", "Completed", "Delayed"];
export const MILESTONE_STATUSES = ["Pending", "In Progress", "Completed", "Delayed"];
export const ACTIVITY_CATEGORIES = [
  "Substructure",
  "Superstructure",
  "Masonry",
  "MEP & Services",
  "Plastering & Flooring",
  "Finishing & Roof",
  "General",
];
export const TIME_RANGES = [
  { id: "1M", label: "1M", days: 30 },
  { id: "3M", label: "3M", days: 90 },
  { id: "6M", label: "6M", days: 180 },
  { id: "1Y", label: "1Y", days: 365 },
];

export function clampPercent(val) {
  const num = Number(val);
  if (!Number.isFinite(num)) return 0;
  return Math.min(100, Math.max(0, Math.round(num)));
}

export function formatDisplayDate(dateStr) {
  if (!dateStr || typeof dateStr !== "string") return "Not set";
  const parts = dateStr.split("-").map(Number);
  if (parts.length !== 3 || parts.some((n) => !Number.isFinite(n))) return dateStr;
  const d = new Date(parts[0], parts[1] - 1, parts[2]);
  if (Number.isNaN(d.getTime())) return dateStr;
  return d.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export function normalizeMilestoneStatus(status, progress = 0) {
  const pct = clampPercent(progress);
  if (pct >= 100 || status === "Completed") return "Completed";
  if (status === "Scheduled" || status === "Pending") return "Pending";
  if (status === "Delayed") return "Delayed";
  if (status === "In Progress" || pct > 0) return "In Progress";
  return "Pending";
}

export function normalizeMilestoneRecord(ms, idx = 0) {
  const progress = clampPercent(ms?.progress ?? 0);
  const status = normalizeMilestoneStatus(ms?.status, progress);
  return {
    id: String(ms?.id || `m-${idx + 1}`),
    name: String(ms?.name || "Unnamed Milestone").trim(),
    progress: status === "Completed" ? 100 : progress,
    status,
    expectedDate: String(ms?.expectedDate || ""),
    actualCompletionDate:
      status === "Completed" ? String(ms?.actualCompletionDate || "") : String(ms?.actualCompletionDate || ""),
  };
}

export function normalizeProgressActivity(act, projects = []) {
  if (!act || typeof act !== "object") return null;
  const proj = projects.find((p) => p.id === act.projectId) || projects[0];
  const completion = clampPercent(act.completion ?? 0);
  const weightage = Math.max(0, Math.min(100, Number(act.weightage) || 0));
  let status = ACTIVITY_STATUSES.includes(act.status) ? act.status : "Pending";
  if (completion >= 100) status = "Completed";
  else if (status === "Completed" && completion < 100) status = completion > 0 ? "In Progress" : "Pending";

  return {
    id: String(act.id || `ACT-${Date.now()}`),
    projectId: act.projectId || proj?.id || "proj-abc-res",
    name: String(act.name || "Untitled Activity").trim(),
    category: String(act.category || "General").trim(),
    weightage: Number(weightage.toFixed(2)),
    completion: status === "Completed" ? 100 : completion,
    status,
    startDate: String(act.startDate || proj?.startDate || getLocalDateStr()),
    deadline: String(act.deadline || proj?.expectedCompletion || getLocalDateStr()),
    actualCompletionDate:
      status === "Completed" ? String(act.actualCompletionDate || "") : "",
    milestoneId: String(act.milestoneId || ""),
    responsibleEngineer: String(act.responsibleEngineer || proj?.siteManager || "Site Engineer").trim(),
    notes: String(act.notes || "").trim(),
  };
}

/**
 * Calculates weighted project progress from project activities.
 * Never silently mixes weighted activity calculation with manual project progress.
 */
export function calculateWeightedProgress(activities = [], manualFallback = 0) {
  if (!Array.isArray(activities) || activities.length === 0) {
    return {
      progress: clampPercent(manualFallback),
      totalWeight: 0,
      isValidWeights: false,
      activityCount: 0,
      method: "Manual Project Progress",
      basisLabel: "No weighted activities defined — displaying project-level progress.",
    };
  }

  const totalWeight = Number(
    activities.reduce((sum, a) => sum + Math.max(0, Number(a.weightage) || 0), 0).toFixed(2)
  );

  if (totalWeight <= 0) {
    return {
      progress: clampPercent(manualFallback),
      totalWeight: 0,
      isValidWeights: false,
      activityCount: activities.length,
      method: "Manual Project Progress",
      basisLabel: "Activity weightages sum to 0% — assign weights to enable weighted calculation.",
    };
  }

  const weightedSum = activities.reduce(
    (sum, a) => sum + Math.max(0, Number(a.weightage) || 0) * clampPercent(a.completion),
    0
  );

  const exact100 = Math.abs(totalWeight - 100) < 0.01;
  const computed = Math.round(weightedSum / totalWeight);

  return {
    progress: clampPercent(computed),
    totalWeight,
    isValidWeights: exact100,
    activityCount: activities.length,
    method: exact100 ? "Weighted Activity Progress" : "Normalized Weighted Activities",
    basisLabel: exact100
      ? `Calculated from ${activities.length} activities (100% total weightage).`
      : `Calculated across ${activities.length} activities (total weightage ${totalWeight}%, normalized to 100%).`,
  };
}

/**
 * Validates weightage additions/edits for a project so total weightage stays within 0..100%.
 */
export function validateActivityWeightage(existingActivities = [], candidateWeight, excludeActivityId = null) {
  const weight = Number(candidateWeight);
  if (!Number.isFinite(weight) || weight <= 0 || weight > 100) {
    return { ok: false, error: "Weightage must be greater than 0% and at most 100%." };
  }
  const otherTotal = existingActivities
    .filter((a) => a.id !== excludeActivityId)
    .reduce((sum, a) => sum + (Number(a.weightage) || 0), 0);
  const nextTotal = Number((otherTotal + weight).toFixed(2));
  if (nextTotal > 100.01) {
    const remaining = Math.max(0, Number((100 - otherTotal).toFixed(2)));
    return {
      ok: false,
      error: `Total project weightage would become ${nextTotal}% (exceeds 100%). Remaining available weightage: ${remaining}%.`,
    };
  }
  return { ok: true, totalWeight: nextTotal, remainingWeight: Number((100 - nextTotal).toFixed(2)) };
}

/**
 * Resolves project start date and elapsed/planned duration metrics safely.
 */
export function computeProjectDurationMetrics(project, todayStr = getLocalDateStr()) {
  const startDate = project?.startDate || addDaysStr(project?.expectedCompletion || todayStr, -180);
  const endDate = project?.expectedCompletion || addDaysStr(startDate, 180);

  const plannedDays = Math.max(1, daysBetween(startDate, endDate));
  const rawElapsed = daysBetween(startDate, todayStr);
  const elapsedDays = Math.max(0, Math.min(plannedDays, rawElapsed));
  const remainingPlannedDays = Math.max(0, daysBetween(todayStr, endDate));

  const plannedWeeks = Math.max(1, Math.round(plannedDays / 7));
  const elapsedWeeks = Math.max(0, Math.round(elapsedDays / 7));
  const remainingWeeks = Math.max(0, Math.round(remainingPlannedDays / 7));

  return {
    startDate,
    endDate,
    plannedDays,
    elapsedDays,
    remainingPlannedDays,
    plannedWeeks,
    elapsedWeeks,
    remainingWeeks,
    timeElapsedPct: Math.min(100, Math.max(0, Math.round((elapsedDays / plannedDays) * 100))),
  };
}

/**
 * Estimates completion date and remaining duration using real recorded pace when available,
 * falling back transparently to the project's planned target date.
 */
export function computeEstimatedCompletion(
  project,
  progressPct,
  snapshots = [],
  todayStr = getLocalDateStr()
) {
  const pct = clampPercent(progressPct);
  const duration = computeProjectDurationMetrics(project, todayStr);

  if (pct >= 100 || project?.status === "Completed") {
    const completedDates = (project?.milestones || [])
      .map((m) => m.actualCompletionDate)
      .filter(Boolean)
      .sort();
    const actualEnd = completedDates[completedDates.length - 1] || project?.expectedCompletion || todayStr;
    return {
      estimatedDate: actualEnd,
      remainingLabel: "Completed",
      remainingWeeksText: "0 Weeks",
      basis: "All project activities / milestones reached 100% completion.",
      isVelocityBased: false,
    };
  }

  // Check if at least 2 distinct dated snapshots exist for velocity calculation
  const sortedSnaps = [...(snapshots || [])]
    .filter((s) => s.projectId === project?.id && s.date && Number.isFinite(Number(s.actual)))
    .sort((a, b) => a.date.localeCompare(b.date));

  if (sortedSnaps.length >= 2) {
    const first = sortedSnaps[0];
    const last = sortedSnaps[sortedSnaps.length - 1];
    const spanDays = daysBetween(first.date, last.date);
    const deltaPct = Number(last.actual) - Number(first.actual);
    if (spanDays >= 1 && deltaPct > 0) {
      const pctPerDay = deltaPct / spanDays;
      const remainingPct = Math.max(0, 100 - pct);
      const estRemainingDays = Math.min(1095, Math.max(1, Math.ceil(remainingPct / pctPerDay)));
      const estDate = addDaysStr(todayStr, estRemainingDays);
      const weeks = Math.max(1, Math.round(estRemainingDays / 7));
      const weeklyRate = (pctPerDay * 7).toFixed(1);
      return {
        estimatedDate: estDate,
        remainingLabel: `${weeks} Week${weeks === 1 ? "" : "s"}`,
        remainingWeeksText: `${weeks} Week${weeks === 1 ? "" : "s"} (${estRemainingDays}d)`,
        basis: `Based on recorded pace (${weeklyRate}%/wk over ${spanDays} days).`,
        isVelocityBased: true,
      };
    }
  }

  // Check elapsed average rate from startDate to today if project has started and progress > 0
  if (duration.elapsedDays >= 7 && pct > 0) {
    const pctPerDay = pct / duration.elapsedDays;
    const remainingPct = Math.max(0, 100 - pct);
    const estRemainingDays = Math.min(1095, Math.max(1, Math.ceil(remainingPct / pctPerDay)));
    const estDate = addDaysStr(todayStr, estRemainingDays);
    const lowW = Math.max(1, Math.floor(estRemainingDays / 7));
    const highW = Math.max(lowW, Math.ceil(estRemainingDays / 7));
    const rangeLabel = lowW === highW ? `${lowW} Week${lowW === 1 ? "" : "s"}` : `${lowW} – ${highW} Weeks`;
    const weeklyRate = (pctPerDay * 7).toFixed(1);
    return {
      estimatedDate: estDate,
      remainingLabel: rangeLabel,
      remainingWeeksText: `${rangeLabel} (~${estRemainingDays}d)`,
      basis: `Based on cumulative progress rate (${weeklyRate}%/wk since start).`,
      isVelocityBased: true,
    };
  }

  const targetWeeks = Math.max(1, duration.remainingWeeks);
  return {
    estimatedDate: duration.endDate,
    remainingLabel: `${targetWeeks} Week${targetWeeks === 1 ? "" : "s"}`,
    remainingWeeksText: `${targetWeeks} Weeks (Planned)`,
    basis: "Based on planned target completion date (insufficient progress history).",
    isVelocityBased: false,
  };
}

/**
 * Compares physical work progress vs budget utilization.
 * Never treats expenditure as physical progress.
 */
export function computeBudgetVsWork(project, physicalProgressPct) {
  const allocated = Math.max(0, Number(project?.budgetAllocatedCr) || 0);
  const utilized = Math.max(0, Number(project?.budgetUtilizedCr) || 0);
  const budgetPct = allocated > 0 ? Math.min(999, Math.round((utilized / allocated) * 100)) : 0;
  const workPct = clampPercent(physicalProgressPct ?? project?.progress ?? 0);
  const diff = budgetPct - workPct;

  let status = "Balanced Progress";
  let tone = "blue";
  let explanation = "Budget spending aligns closely with physical construction progress.";

  if (diff > 5) {
    status = "Spend Ahead of Physical Progress";
    tone = diff > 15 ? "rose" : "amber";
    explanation = `Budget utilization (${budgetPct}%) exceeds physical work completed (${workPct}%) by ${diff} percentage points. Review cost burn and pending billing.`;
  } else if (diff < -5) {
    status = "Physical Progress Ahead of Spend";
    tone = "emerald";
    explanation = `Physical work completed (${workPct}%) leads budget utilization (${budgetPct}%) by ${Math.abs(diff)} percentage points, indicating cost-efficient execution or pending contractor invoices.`;
  }

  return {
    allocatedCr: allocated,
    utilizedCr: utilized,
    budgetUtilizationPct: budgetPct,
    workCompletedPct: workPct,
    variancePts: diff,
    status,
    tone,
    explanation,
  };
}

/**
 * Computes accurate delay detection from deadlines and statuses.
 * Future tasks/milestones (dueDate >= todayStr) are never marked overdue.
 */
export function computeDelayMetrics(
  activities = [],
  milestones = [],
  workAllocations = [],
  todayStr = getLocalDateStr()
) {
  const delayedActivities = [];
  for (const act of activities) {
    const pct = clampPercent(act.completion);
    if (pct >= 100 || act.status === "Completed") continue;
    const isPastDue = Boolean(act.deadline && act.deadline < todayStr);
    if (!isPastDue) continue;
    const overdueDays = Math.max(1, daysBetween(act.deadline, todayStr));
    delayedActivities.push({
      id: act.id,
      type: "Activity",
      name: act.name,
      deadline: act.deadline,
      completion: pct,
      status: act.status,
      overdueDays,
      responsible: act.responsibleEngineer || "Site Engineer",
    });
  }

  const overdueMilestones = [];
  const flaggedDelayedMilestones = [];
  for (const ms of milestones) {
    const norm = normalizeMilestoneRecord(ms);
    if (norm.status === "Completed" || norm.progress >= 100) continue;
    const isPastDue = Boolean(norm.expectedDate && norm.expectedDate < todayStr);
    if (isPastDue) {
      const overdueDays = Math.max(1, daysBetween(norm.expectedDate, todayStr));
      overdueMilestones.push({
        id: norm.id,
        type: "Milestone",
        name: norm.name,
        expectedDate: norm.expectedDate,
        progress: norm.progress,
        status: norm.status,
        overdueDays,
      });
    } else if (norm.status === "Delayed") {
      flaggedDelayedMilestones.push({
        id: norm.id,
        type: "Milestone",
        name: norm.name,
        expectedDate: norm.expectedDate,
        progress: norm.progress,
        status: norm.status,
        overdueDays: 0,
      });
    }
  }

  const overdueWorkTasks = [];
  for (const task of workAllocations) {
    if (task.status === "Completed") continue;
    if (task.dueDate && task.dueDate < todayStr) {
      overdueWorkTasks.push({
        id: task.id,
        type: "Work Allocation",
        name: task.taskName,
        deadline: task.dueDate,
        overdueDays: Math.max(1, daysBetween(task.dueDate, todayStr)),
        status: task.status,
      });
    }
  }

  const totalOverdueDays =
    delayedActivities.reduce((s, a) => s + a.overdueDays, 0) +
    overdueMilestones.reduce((s, m) => s + m.overdueDays, 0);

  return {
    delayedActivities,
    overdueMilestones,
    flaggedDelayedMilestones,
    overdueWorkTasks,
    delayedTaskCount: delayedActivities.length,
    delayedMilestoneCount: overdueMilestones.length + flaggedDelayedMilestones.length,
    overdueMilestoneCount: overdueMilestones.length,
    totalOverdueDays,
  };
}

/**
 * Builds Planned vs Actual series supporting 1M, 3M, 6M, 1Y range filtering.
 * Uses recorded snapshots when available, clearly flagging sample baseline points from weeklyTrend.
 */
export function buildPlannedVsActualSeries(
  project,
  snapshots = [],
  timeRange = "3M",
  currentProgressPct = null,
  todayStr = getLocalDateStr()
) {
  const rangeDef = TIME_RANGES.find((r) => r.id === timeRange) || TIME_RANGES[1];
  const cutoffDate = addDaysStr(todayStr, -rangeDef.days);

  const projectSnaps = [...(snapshots || [])]
    .filter((s) => s.projectId === project?.id && s.date && s.date >= cutoffDate && s.date <= todayStr)
    .sort((a, b) => a.date.localeCompare(b.date));

  const baseline = Array.isArray(project?.weeklyTrend) ? project.weeklyTrend : [];
  // Map baseline W1..W6 onto weekly dates ending near today so range filters act deterministically
  const baseWithDates = baseline.map((pt, idx) => {
    const offsetDays = -7 * (baseline.length - 1 - idx);
    const date = addDaysStr(todayStr, offsetDays);
    return {
      label: pt.week ? pt.week.replace(/^W/, "Week ") : `Week ${idx + 1}`,
      date,
      planned: clampPercent(pt.planned),
      actual: clampPercent(pt.actual),
      isBaselineSample: true,
    };
  });

  const filteredBase = baseWithDates.filter((pt) => pt.date >= cutoffDate);

  // If user recorded verified snapshots, merge them in by date
  const mergedMap = new Map();
  for (const pt of filteredBase) {
    mergedMap.set(pt.date, pt);
  }
  for (const snap of projectSnaps) {
    const existing = mergedMap.get(snap.date);
    mergedMap.set(snap.date, {
      label: formatDisplayDate(snap.date),
      date: snap.date,
      planned: existing?.planned ?? clampPercent(snap.planned ?? project?.plannedProgress ?? 0),
      actual: clampPercent(snap.actual),
      isBaselineSample: false,
    });
  }

  const series = Array.from(mergedMap.values()).sort((a, b) => a.date.localeCompare(b.date));

  // Compute period-over-period delta ONLY when >= 2 points exist
  let periodDelta = null;
  if (series.length >= 2) {
    const prev = series[series.length - 2];
    const curr = series[series.length - 1];
    periodDelta = curr.actual - prev.actual;
  }

  const actualNow = currentProgressPct !== null ? clampPercent(currentProgressPct) : clampPercent(project?.progress ?? 0);
  const plannedNow = clampPercent(project?.plannedProgress ?? (series[series.length - 1]?.planned ?? 0));
  const variance = actualNow - plannedNow;

  return {
    series,
    hasVerifiedSnapshots: projectSnaps.length > 0,
    hasOnlyBaselineSamples: projectSnaps.length === 0 && series.length > 0,
    periodDelta,
    actualNow,
    plannedNow,
    variance,
    scheduleStatus:
      variance > 0 ? "Ahead of Schedule" : variance < 0 ? "Behind Schedule" : "On Schedule",
  };
}

/**
 * Computes Productivity Analysis from real Daily Progress Entries (quantities)
 * and real Worker Management allocations & attendance records.
 * Never fabricates m2/day quantities when no quantity entries exist.
 */
export function computeProductivityMetrics({
  dailyEntries = [],
  workAllocations = [],
  attendanceRecords = [],
  projectId,
  timeRange = "3M",
  todayStr = getLocalDateStr(),
}) {
  const rangeDef = TIME_RANGES.find((r) => r.id === timeRange) || TIME_RANGES[1];
  const cutoffDate = addDaysStr(todayStr, -rangeDef.days);
  const prevCutoffDate = addDaysStr(cutoffDate, -rangeDef.days);

  const projEntries = dailyEntries.filter((e) => e.projectId === projectId && e.date);
  const currentQtyEntries = projEntries.filter(
    (e) => e.date >= cutoffDate && e.date <= todayStr && Number(e.quantityCompleted) > 0
  );
  const prevQtyEntries = projEntries.filter(
    (e) => e.date >= prevCutoffDate && e.date < cutoffDate && Number(e.quantityCompleted) > 0
  );

  // Worker task metrics for selected project
  const projTasks = workAllocations.filter((t) => t.projectId === projectId);
  const completedTasks = projTasks.filter((t) => t.status === "Completed");
  const projAtt = attendanceRecords.filter(
    (r) => r.projectId === projectId && r.date >= cutoffDate && r.date <= todayStr
  );
  const workerDays = projAtt.reduce(
    (sum, r) => sum + (r.status === "Present" ? 1 : r.status === "Half Day" ? 0.5 : 0),
    0
  );

  if (currentQtyEntries.length === 0) {
    return {
      hasQuantityData: false,
      avgOutput: null,
      primaryUnit: "",
      totalQuantity: 0,
      activeLoggingDays: 0,
      previousPeriodComparisonPct: null,
      chartSeries: [],
      tasksTotal: projTasks.length,
      tasksCompleted: completedTasks.length,
      taskCompletionRate: projTasks.length ? Math.round((completedTasks.length / projTasks.length) * 100) : 0,
      workerDaysLogged: Number(workerDays.toFixed(1)),
    };
  }

  // Group by most frequent unit so we never mix m² and Bags into one number
  const unitCounts = new Map();
  for (const e of currentQtyEntries) {
    const u = e.unit || "Units";
    unitCounts.set(u, (unitCounts.get(u) || 0) + 1);
  }
  const primaryUnit = Array.from(unitCounts.entries()).sort((a, b) => b[1] - a[1])[0][0];
  const unitEntries = currentQtyEntries.filter((e) => (e.unit || "Units") === primaryUnit);

  const byDate = new Map();
  for (const e of unitEntries) {
    byDate.set(e.date, (byDate.get(e.date) || 0) + Number(e.quantityCompleted));
  }
  const activeLoggingDays = byDate.size;
  const totalQuantity = Number(
    unitEntries.reduce((s, e) => s + Number(e.quantityCompleted), 0).toFixed(2)
  );
  const avgOutput = activeLoggingDays > 0 ? Number((totalQuantity / activeLoggingDays).toFixed(1)) : 0;

  // Previous period comparison in same unit
  const prevUnitEntries = prevQtyEntries.filter((e) => (e.unit || "Units") === primaryUnit);
  let previousPeriodComparisonPct = null;
  if (prevUnitEntries.length > 0) {
    const prevDays = new Set(prevUnitEntries.map((e) => e.date)).size;
    const prevTotal = prevUnitEntries.reduce((s, e) => s + Number(e.quantityCompleted), 0);
    const prevAvg = prevDays > 0 ? prevTotal / prevDays : 0;
    if (prevAvg > 0) {
      previousPeriodComparisonPct = Math.round(((avgOutput - prevAvg) / prevAvg) * 100);
    }
  }

  const chartSeries = Array.from(byDate.entries())
    .sort((a, b) => a[0].localeCompare(b[0]))
    .map(([date, qty]) => ({
      date,
      label: formatDisplayDate(date).replace(/ \d{4}$/, ""),
      output: Number(qty.toFixed(2)),
    }));

  return {
    hasQuantityData: true,
    avgOutput,
    primaryUnit,
    totalQuantity,
    activeLoggingDays,
    previousPeriodComparisonPct,
    chartSeries,
    tasksTotal: projTasks.length,
    tasksCompleted: completedTasks.length,
    taskCompletionRate: projTasks.length ? Math.round((completedTasks.length / projTasks.length) * 100) : 0,
    workerDaysLogged: Number(workerDays.toFixed(1)),
  };
}

/**
 * Generates real cross-module alerts for the selected project from actual data.
 */
export function generateProjectProgressAlerts({
  project,
  activities = [],
  milestones = [],
  materials = [],
  materialPlans = [],
  curingPours = [],
  curingAlerts = [],
  workAllocations = [],
  todayStr = getLocalDateStr(),
}) {
  const list = [];
  const projectId = project?.id;
  if (!projectId) return list;

  const delays = computeDelayMetrics(activities, milestones, workAllocations, todayStr);

  for (const act of delays.delayedActivities) {
    list.push({
      id: `p-act-${act.id}`,
      category: "Delayed Activity",
      severity: act.overdueDays >= 3 ? "critical" : "warning",
      title: `${act.name} Delayed`,
      detail: `${act.overdueDays} day${act.overdueDays === 1 ? "" : "s"} behind deadline (${formatDisplayDate(act.deadline)}) • ${act.completion}% done`,
      actionType: "activity",
      targetId: act.id,
    });
  }

  for (const ms of delays.overdueMilestones) {
    list.push({
      id: `p-ms-${ms.id}`,
      category: "Overdue Milestone",
      severity: "critical",
      title: `Milestone Overdue: ${ms.name}`,
      detail: `${ms.overdueDays} day${ms.overdueDays === 1 ? "" : "s"} past expected date (${formatDisplayDate(ms.expectedDate)})`,
      actionType: "milestone",
      targetId: ms.id,
    });
  }

  // Material shortages scoped to selected project
  const projMaterials = materials.filter((m) => m.projectId === projectId);
  for (const mat of projMaterials) {
    if (Number(mat.stock) < Number(mat.minThreshold)) {
      const deficitPct =
        mat.minThreshold > 0
          ? Math.min(100, Math.round(((mat.minThreshold - mat.stock) / mat.minThreshold) * 100))
          : 100;
      list.push({
        id: `p-mat-${mat.id}`,
        category: "Material Shortage",
        severity: Number(mat.stock) <= 0 ? "critical" : "warning",
        title: `Material Shortage: ${mat.name}`,
        detail: `${mat.stock} ${mat.unit} available (Min ${mat.minThreshold} ${mat.unit}${deficitPct > 0 ? ` • ${deficitPct}% below threshold` : ""})`,
        actionType: "route",
        targetRoute: "/materials",
        targetId: mat.id,
      });
    }
  }

  // Material plan shortages (requiredQty > stock)
  const projPlans = materialPlans.filter((pl) => pl.projectId === projectId);
  for (const pl of projPlans) {
    const mat = materials.find((m) => m.id === pl.materialId);
    if (mat && Number(mat.stock) < Number(pl.requiredQty)) {
      const alreadyFlagged = list.some((a) => a.id === `p-mat-${mat.id}`);
      if (!alreadyFlagged) {
        list.push({
          id: `p-pln-${pl.id}`,
          category: "Material Plan Gap",
          severity: "warning",
          title: `Shortage for ${pl.activityName}: ${pl.materialName}`,
          detail: `Need ${pl.requiredQty} ${pl.unit} by ${formatDisplayDate(pl.plannedDate)} • Stock: ${mat.stock} ${mat.unit}`,
          actionType: "route",
          targetRoute: "/materials?tab=planner",
          targetId: pl.id,
        });
      }
    }
  }

  // Overdue worker tasks for project
  for (const t of delays.overdueWorkTasks) {
    list.push({
      id: `p-wrk-${t.id}`,
      category: "Overdue Crew Task",
      severity: "warning",
      title: `Crew Task Overdue: ${t.name}`,
      detail: `${t.overdueDays} day${t.overdueDays === 1 ? "" : "s"} overdue • Status: ${t.status}`,
      actionType: "route",
      targetRoute: `/workers?tab=allocation&q=${encodeURIComponent(t.id)}`,
      targetId: t.id,
    });
  }

  // Curing alerts scoped to selected project
  for (const cal of curingAlerts.filter((c) => c.relatedProjectId === projectId && !c.resolved)) {
    list.push({
      id: `p-cur-${cal.id}`,
      category: "Curing QA Alert",
      severity: cal.severity === "critical" ? "critical" : "warning",
      title: cal.title,
      detail: cal.message || cal.description || "",
      actionType: "route",
      targetRoute: "/curing",
      targetId: cal.relatedPourId || cal.id,
    });
  }

  // Delayed curing pours
  for (const pour of curingPours.filter((p) => p.projectId === projectId && p.status === "Delayed")) {
    const exists = list.some((a) => a.targetId === pour.id);
    if (!exists) {
      list.push({
        id: `p-pour-${pour.id}`,
        category: "Curing Delay",
        severity: "warning",
        title: `Curing Delayed: ${pour.elementName}`,
        detail: `${pour.location} • ${pour.curingMethod}`,
        actionType: "route",
        targetRoute: "/curing",
        targetId: pour.id,
      });
    }
  }

  return list;
}

function csvCell(val) {
  const s = String(val ?? "");
  if (/[",\r\n]/.test(s)) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

/**
 * Generates an Excel-compatible UTF-8 BOM CSV Progress Report containing:
 * Project Summary, Budget vs Work Progress, Milestones, Activities, and Delays.
 */
export function buildProgressReportCsv({
  project,
  weighted,
  duration,
  estimate,
  budgetVsWork,
  delays,
  activities = [],
  milestones = [],
  todayStr = getLocalDateStr(),
}) {
  const rows = [];
  rows.push(["BUILDWISE CONSTRUCTION PROGRESS REPORT"]);
  rows.push(["Generated Date", todayStr]);
  rows.push(["Project", project?.name || ""]);
  rows.push(["Location", project?.location || ""]);
  rows.push(["Site Manager", project?.siteManager || ""]);
  rows.push(["Project Status", project?.status || ""]);
  rows.push(["Overall Progress (%)", `${weighted.progress}%`, weighted.method]);
  rows.push(["Planned Progress (%)", `${project?.plannedProgress ?? 0}%`]);
  rows.push(["Start Date", duration.startDate]);
  rows.push(["Planned Completion", duration.endDate]);
  rows.push(["Estimated Completion", estimate.estimatedDate, estimate.basis]);
  rows.push([]);

  rows.push(["BUDGET VS WORK PROGRESS"]);
  rows.push(["Allocated Budget (Cr)", budgetVsWork.allocatedCr]);
  rows.push(["Utilized Budget (Cr)", budgetVsWork.utilizedCr]);
  rows.push(["Budget Utilization (%)", `${budgetVsWork.budgetUtilizationPct}%`]);
  rows.push(["Work Completed (%)", `${budgetVsWork.workCompletedPct}%`]);
  rows.push(["Assessment", budgetVsWork.status, budgetVsWork.explanation]);
  rows.push([]);

  rows.push(["MILESTONES"]);
  rows.push(["ID", "Milestone", "Completion (%)", "Status", "Expected Date", "Actual Completion Date"]);
  for (const ms of milestones) {
    rows.push([ms.id, ms.name, `${ms.progress}%`, ms.status, ms.expectedDate, ms.actualCompletionDate || ""]);
  }
  rows.push([]);

  rows.push(["ACTIVITIES PROGRESS"]);
  rows.push(["ID", "Activity", "Category", "Weightage (%)", "Completion (%)", "Status", "Start Date", "Deadline", "Engineer"]);
  for (const act of activities) {
    rows.push([
      act.id,
      act.name,
      act.category,
      `${act.weightage}%`,
      `${act.completion}%`,
      act.status,
      act.startDate,
      act.deadline,
      act.responsibleEngineer,
    ]);
  }
  rows.push([]);

  rows.push(["DELAY REPORT"]);
  rows.push(["Delayed Activities", delays.delayedTaskCount, "Total Overdue Days", delays.totalOverdueDays]);
  if (delays.delayedActivities.length === 0 && delays.overdueMilestones.length === 0) {
    rows.push(["No overdue activities or milestones recorded as of", todayStr]);
  } else {
    rows.push(["Type", "Name", "Due Date", "Overdue Days", "Status"]);
    for (const item of [...delays.delayedActivities, ...delays.overdueMilestones]) {
      rows.push([item.type, item.name, item.deadline || item.expectedDate, item.overdueDays, item.status]);
    }
  }

  return "\uFEFF" + rows.map((r) => r.map(csvCell).join(",")).join("\r\n");
}
