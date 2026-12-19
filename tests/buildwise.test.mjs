import { describe, it } from "node:test";
import assert from "node:assert/strict";

import {
  addDaysStr,
  computeAttendanceSummary,
  computeAttendanceTrend,
  computeWorkerPerformance,
  getLocalDateStr,
  isWorkerUnavailableToday,
} from "../src/utils/workerHelpers.js";

import {
  computeCuringMetrics,
  computePourProgress,
  evaluateCuringAlerts,
  generateTasksFromSchedule,
  getIllustrativeCuringGuidance,
  getTaskCompletionDate,
  isDueCuringTask,
} from "../src/utils/curingHelpers.js";

import {
  getMaterialStockStatus,
  getMaterialTotalValue,
  getPlanAvailability,
  getRecommendedReorderQty,
} from "../src/utils/materialHelpers.js";

import {
  INITIAL_WORKERS,
  generateInitialAttendanceRecords,
} from "../src/data/workerDemoData.js";

import {
  INITIAL_CURING_ACTIVITY_LOGS,
  INITIAL_CURING_POURS,
  INITIAL_CURING_SCHEDULES,
  INITIAL_CURING_TASKS,
} from "../src/data/curingData.js";

const INITIAL_ATTENDANCE_RECORDS = generateInitialAttendanceRecords(INITIAL_WORKERS);

describe("1. Seed Data & Cross-Module Referential Integrity", () => {
  it("keeps initial curing pour assigned workers consistent with Worker Directory", () => {
    const workersById = new Map(INITIAL_WORKERS.map((w) => [w.id, w]));
    for (const pour of INITIAL_CURING_POURS) {
      if (pour.assignedWorkerId) {
        const w = workersById.get(pour.assignedWorkerId);
        assert.ok(w, `Pour ${pour.id} references missing worker ${pour.assignedWorkerId}`);
        assert.equal(
          pour.assignedWorkerName,
          w.fullName,
          `Pour ${pour.id} assignedWorkerName "${pour.assignedWorkerName}" mismatches Worker "${w.fullName}"`
        );
      }
    }
  });

  it("has no duplicate worker IDs or duplicate daily attendance records", () => {
    const workerIds = INITIAL_WORKERS.map((w) => w.id);
    assert.equal(new Set(workerIds).size, workerIds.length);

    const attKeys = INITIAL_ATTENDANCE_RECORDS.map((r) => `${r.workerId}|${r.date}`);
    assert.equal(new Set(attKeys).size, attKeys.length);
  });

  it("matches initial attendance summary with portfolio expectations", () => {
    const today = getLocalDateStr();
    const summary = computeAttendanceSummary(INITIAL_WORKERS, INITIAL_ATTENDANCE_RECORDS, today);
    assert.equal(summary.totalWorkers, INITIAL_WORKERS.length);
    assert.equal(summary.markedCount, INITIAL_WORKERS.length);
    assert.equal(summary.unmarked, 0);
    // 14 Present + 1 Half Day = 14.5 / 18 = 81%
    assert.equal(summary.attendancePct, 81);
  });
});

describe("2. Material Management Helpers", () => {
  it("detects Out of Stock, Critical, Low, and In Stock accurately", () => {
    assert.equal(getMaterialStockStatus({ stock: 0, minThreshold: 50 }).label, "Out of Stock");
    assert.equal(getMaterialStockStatus({ stock: 25, minThreshold: 50 }).label, "Critical Stock");
    assert.equal(getMaterialStockStatus({ stock: 40, minThreshold: 50 }).label, "Low Stock");
    assert.equal(getMaterialStockStatus({ stock: 50, minThreshold: 50 }).label, "In Stock");
  });

  it("never produces negative valuation or negative reorder quantity", () => {
    assert.equal(getMaterialTotalValue({ stock: -5, unitPrice: 100 }), 0);
    assert.equal(getMaterialTotalValue({ stock: 12.5, unitPrice: 400 }), 5000);
    assert.equal(
      getRecommendedReorderQty({ stock: 150, minThreshold: 50, maxCapacity: 100 }),
      0
    );
    assert.equal(
      getRecommendedReorderQty({ stock: 30, minThreshold: 50, maxCapacity: 120 }),
      90
    );
  });

  it("computes planner shortage accurately", () => {
    assert.deepEqual(getPlanAvailability({ requiredQty: 100 }, 120), {
      status: "Sufficient",
      shortLabel: "Enough",
      tone: "emerald",
      shortageQty: 0,
    });
    assert.equal(getPlanAvailability({ requiredQty: 100 }, 60).status, "Shortage");
    assert.equal(getPlanAvailability({ requiredQty: 100 }, 20).status, "Critical");
  });
});

describe("3. Worker Management Helpers", () => {
  it("flags workers marked Absent, On Leave, or Inactive today", () => {
    const today = "2026-12-05";
    const wActive = { id: "W-1", availabilityStatus: "Available" };
    const wInactive = { id: "W-2", availabilityStatus: "Inactive" };
    const records = [{ workerId: "W-1", date: today, status: "Absent" }];

    assert.equal(isWorkerUnavailableToday(wActive, records, today).unavailable, true);
    assert.equal(isWorkerUnavailableToday(wInactive, [], today).blocked, true);
    assert.equal(isWorkerUnavailableToday(wActive, [], today).unavailable, false);
  });

  it("computes Half Day as 0.5 weight in attendance % and deduplicates records per day", () => {
    const today = "2026-12-05";
    const workers = [{ id: "W-1" }, { id: "W-2" }];
    const records = [
      { workerId: "W-1", date: today, status: "Present" },
      { workerId: "W-2", date: today, status: "Half Day" },
    ];
    const summary = computeAttendanceSummary(workers, records, today);
    assert.equal(summary.present, 1);
    assert.equal(summary.halfDay, 1);
    assert.equal(summary.markedCount, 2);
    assert.equal(summary.attendancePct, 75); // (1 + 0.5) / 2 = 75%
  });

  it("computes worker performance completion rate from assigned and completed tasks", () => {
    const workers = [{ id: "W-1", fullName: "Test Worker", role: "Mason" }];
    const att = [
      { workerId: "W-1", date: "2026-12-01", status: "Present" },
      { workerId: "W-1", date: "2026-12-02", status: "Half Day" },
    ];
    const allocs = [
      {
        id: "WA-1",
        assignedWorkerIds: ["W-1"],
        status: "Completed",
        startDate: "2026-12-01",
        dueDate: "2026-12-03",
      },
      {
        id: "WA-2",
        assignedWorkerIds: ["W-1"],
        status: "Assigned",
        startDate: "2026-12-02",
        dueDate: "2026-12-04",
      },
    ];
    const [perf] = computeWorkerPerformance(workers, att, allocs);
    assert.equal(perf.attendancePct, 75);
    assert.equal(perf.tasksAssigned, 2);
    assert.equal(perf.tasksCompleted, 1);
    assert.equal(perf.completionRate, 50);
  });

  it("builds attendance trend arrays without gaps", () => {
    const trend = computeAttendanceTrend(INITIAL_WORKERS, INITIAL_ATTENDANCE_RECORDS, "7d");
    assert.equal(trend.length, 7);
    assert.ok(trend.every((pt) => typeof pt.Present === "number" && typeof pt.Absent === "number"));
  });
});

describe("4. Curing Assistant Compliance, History & Issue Regressions", () => {
  it("Issue 3: separates Overall Schedule Completion from Due Task Compliance (future tasks not failures)", () => {
    const today = "2026-12-05";
    const pour = {
      id: "POUR-TEST",
      projectId: "proj-1",
      projectName: "Site A",
      elementName: "Slab T-1",
      curingStartDate: "2026-12-04",
      plannedDurationDays: 5,
      status: "Active",
    };
    const tasks = generateTasksFromSchedule({
      pour,
      scheduleId: "CSCH-1",
      startDate: "2026-12-04",
      durationDays: 5,
      shifts: ["Morning", "Evening"],
      method: "Ponding",
      todayStr: today,
    });
    // Mark all 4 tasks up to today (2026-12-04 & 2026-12-05) as Completed; leave 6 future tasks Pending
    const updatedTasks = tasks.map((t) =>
      t.plannedDate <= today
        ? { ...t, status: "Completed", completedAt: `${t.plannedDate} 08:00` }
        : t
    );

    const progress = computePourProgress(pour, updatedTasks, [], today);
    assert.equal(progress.totalCount, 10);
    assert.equal(progress.completedCount, 4);
    assert.equal(progress.pct, 40); // Overall = 40%
    assert.equal(progress.dueCount, 4);
    assert.equal(progress.dueCompliancePct, 100); // Due compliance = 100%, future pending excluded!
    assert.equal(progress.overdueCount, 0);

    const metrics = computeCuringMetrics({
      pours: [pour],
      schedules: [{ id: "CSCH-1", pourId: pour.id, approved: true, status: "Active" }],
      tasks: updatedTasks,
      logs: [],
      projects: [{ id: "proj-1", name: "Site A" }],
      dateRange: "14d",
      todayStr: today,
    });
    assert.equal(metrics.overallCompletionPct, 40);
    assert.equal(metrics.compliancePct, 100);
    assert.equal(metrics.todayTasks.totalOverdueAllDays, 0);
    assert.equal(isDueCuringTask({ plannedDate: "2026-12-08", status: "Pending" }, today), false);
  });

  it("Issue 4: dailyProgressSeries plots completion on actual log date and leaves future dates null", () => {
    const today = "2026-12-05";
    const pour = {
      id: "POUR-HIST",
      projectId: "proj-1",
      projectName: "Site A",
      elementName: "Slab H-1",
      curingStartDate: "2026-12-03",
      plannedDurationDays: 4,
      status: "Active",
    };
    const tasks = [
      {
        id: "T1",
        pourId: "POUR-HIST",
        plannedDate: "2026-12-03",
        status: "Completed",
        logId: "CLOG-1",
        completedAt: "2026-12-04 09:00",
      },
      {
        id: "T2",
        pourId: "POUR-HIST",
        plannedDate: "2026-12-04",
        status: "Completed",
        logId: "CLOG-2",
        completedAt: "2026-12-04 18:00",
      },
      {
        id: "T3",
        pourId: "POUR-HIST",
        plannedDate: "2026-12-05",
        status: "Pending",
        logId: "",
        completedAt: "",
      },
      {
        id: "T4",
        pourId: "POUR-HIST",
        plannedDate: "2026-12-06",
        status: "Pending",
        logId: "",
        completedAt: "",
      },
    ];
    const logs = [
      { id: "CLOG-1", pourId: "POUR-HIST", date: "2026-12-04", status: "Completed" },
      { id: "CLOG-2", pourId: "POUR-HIST", date: "2026-12-04", status: "Completed" },
    ];

    const logsMap = new Map(logs.map((l) => [l.id, l]));
    assert.equal(getTaskCompletionDate(tasks[0], logsMap), "2026-12-04");
    assert.equal(getTaskCompletionDate(tasks[2], logsMap), "");

    const metrics = computeCuringMetrics({
      pours: [pour],
      schedules: [],
      tasks,
      logs,
      projects: [{ id: "proj-1", name: "Site A" }],
      dateRange: "all",
      todayStr: today,
    });

    const d3 = metrics.dailyProgressSeries.find((d) => d.date === "2026-12-03");
    const d4 = metrics.dailyProgressSeries.find((d) => d.date === "2026-12-04");
    const d6 = metrics.dailyProgressSeries.find((d) => d.date === "2026-12-06");

    assert.equal(d3.actual, 0); // Completed late on Dec 4, not backdated to Dec 3!
    assert.equal(d4.actual, 50); // 2 of 4 completed on Dec 4
    assert.equal(d6.actual, null); // Future actual stays null!
  });

  it("scoping & grouping in evaluateCuringAlerts: attaches relatedProjectId and avoids duplicate pour alerts", () => {
    const today = getLocalDateStr();
    const alerts = evaluateCuringAlerts({
      pours: INITIAL_CURING_POURS,
      schedules: INITIAL_CURING_SCHEDULES,
      tasks: INITIAL_CURING_TASKS,
      logs: INITIAL_CURING_ACTIVITY_LOGS,
      weather: { temperature: 31, humidity: 48, windSpeed: 12, condition: "Clear", isDemo: true },
      todayStr: today,
    });
    const pourAlerts = alerts.filter((a) => a.relatedPourId);
    assert.ok(pourAlerts.length > 0);
    for (const al of pourAlerts) {
      assert.ok(al.relatedProjectId, `Alert ${al.id} must carry relatedProjectId for project scoping`);
    }
    const missedIds = pourAlerts.filter((a) => a.id.startsWith("cal-missed-")).map((a) => a.id);
    assert.equal(new Set(missedIds).size, missedIds.length);
  });

  it("marks rule-based curing guidance as illustrative advisory only", () => {
    const guidance = getIllustrativeCuringGuidance({
      elementType: "Slab",
      concreteGrade: "M35",
      curingMethod: "Ponding",
      cementType: "OPC",
      weather: { temperature: 38, humidity: 30, isDemo: true },
    });
    assert.equal(guidance.isIllustrative, true);
    assert.match(guidance.disclaimer.toLowerCase(), /illustrative|engineer|verify/);
    assert.ok(guidance.recommendedDays >= 10);
  });

  it("addDaysStr respects calendar boundaries safely", () => {
    assert.equal(addDaysStr("2026-12-30", 3), "2027-01-02");
    assert.equal(addDaysStr("2026-03-01", -1), "2026-02-28");
  });
});
