import { describe, it } from "node:test";
import assert from "node:assert/strict";

import { INITIAL_MATERIALS, INITIAL_MATERIAL_PLANS, INITIAL_PROJECTS } from "../src/data/buildwiseData.js";
import { INITIAL_PROGRESS_ACTIVITIES } from "../src/data/progressData.js";
import { INITIAL_WORK_ALLOCATIONS } from "../src/data/workerDemoData.js";
import { INITIAL_CURING_POURS } from "../src/data/curingData.js";
import {
  buildPlannedVsActualSeries,
  buildProgressReportCsv,
  calculateWeightedProgress,
  clampPercent,
  computeBudgetVsWork,
  computeDelayMetrics,
  computeEstimatedCompletion,
  computeProductivityMetrics,
  computeProjectDurationMetrics,
  generateProjectProgressAlerts,
  validateActivityWeightage,
} from "../src/utils/progressHelpers.js";
import { addDaysStr, getLocalDateStr } from "../src/utils/workerHelpers.js";

describe("5. Progress Tracker Seed Integrity & Weighted Calculations", () => {
  it("aligns weighted activity progress mathematically with every initial project", () => {
    for (const proj of INITIAL_PROJECTS) {
      const acts = INITIAL_PROGRESS_ACTIVITIES.filter((a) => a.projectId === proj.id);
      const res = calculateWeightedProgress(acts, proj.progress);
      assert.equal(res.totalWeight, 100, `${proj.id} activity weightages must sum to 100%`);
      assert.equal(res.isValidWeights, true);
      assert.equal(
        res.progress,
        proj.progress,
        `${proj.id} weighted progress (${res.progress}%) must match project progress (${proj.progress}%)`
      );
    }
  });

  it("never silently mixes weighted activity progress with manual fallback", () => {
    const manual = calculateWeightedProgress([], 42);
    assert.equal(manual.progress, 42);
    assert.equal(manual.method, "Manual Project Progress");

    const weighted = calculateWeightedProgress(
      [
        { id: "A1", weightage: 40, completion: 100 },
        { id: "A2", weightage: 40, completion: 50 },
      ],
      99
    );
    // Normalized: (40*100 + 40*50) / 80 = 75% (ignores manual 99%)
    assert.equal(weighted.progress, 75);
    assert.equal(weighted.isValidWeights, false);
    assert.equal(weighted.method, "Normalized Weighted Activities");
  });

  it("clamps percentages safely to [0, 100] and validates weightage bounds", () => {
    assert.equal(clampPercent(-15), 0);
    assert.equal(clampPercent(145), 100);
    assert.equal(clampPercent("not-a-number"), 0);

    const existing = [
      { id: "A1", weightage: 60 },
      { id: "A2", weightage: 30 },
    ];
    assert.equal(validateActivityWeightage(existing, 0).ok, false);
    assert.equal(validateActivityWeightage(existing, 15).ok, false);
    assert.equal(validateActivityWeightage(existing, 10).ok, true);
    // Editing A1 from 60 to 70 leaves total at 100%
    assert.equal(validateActivityWeightage(existing, 70, "A1").ok, true);
  });
});

describe("6. Duration, Estimated Completion & Budget vs Work", () => {
  it("computes duration and velocity-based completion without division by zero", () => {
    const today = "2026-12-05";
    const proj = {
      id: "proj-test",
      startDate: "2026-10-01",
      expectedCompletion: "2027-03-01",
      progress: 50,
      status: "On Track",
      milestones: [],
    };

    const dur = computeProjectDurationMetrics(proj, today);
    assert.ok(dur.plannedDays > 0);
    assert.ok(dur.elapsedDays > 0);

    const snaps = [
      { projectId: "proj-test", date: "2026-11-21", actual: 40 },
      { projectId: "proj-test", date: "2026-12-05", actual: 50 },
    ];
    const est = computeEstimatedCompletion(proj, 50, snaps, today);
    assert.equal(est.isVelocityBased, true);
    assert.ok(est.estimatedDate > today);

    const zeroEst = computeEstimatedCompletion(
      { ...proj, startDate: today, progress: 0 },
      0,
      [],
      today
    );
    assert.equal(zeroEst.isVelocityBased, false);
    assert.equal(zeroEst.estimatedDate, "2027-03-01");
  });

  it("distinguishes spend ahead of progress, progress ahead of spend, and balanced", () => {
    const overSpent = computeBudgetVsWork(
      { budgetAllocatedCr: 10, budgetUtilizedCr: 9 },
      60
    );
    assert.equal(overSpent.budgetUtilizationPct, 90);
    assert.equal(overSpent.workCompletedPct, 60);
    assert.equal(overSpent.status, "Spend Ahead of Physical Progress");

    const efficient = computeBudgetVsWork(
      { budgetAllocatedCr: 10, budgetUtilizedCr: 5 },
      75
    );
    assert.equal(efficient.status, "Physical Progress Ahead of Spend");

    const balanced = computeBudgetVsWork(
      { budgetAllocatedCr: 10, budgetUtilizedCr: 7.4 },
      76
    );
    assert.equal(balanced.status, "Balanced Progress");
  });
});

describe("7. Delay Detection, Planned vs Actual & Honest Productivity", () => {
  it("calculates overdue days accurately and never classifies future tasks as overdue", () => {
    const today = "2026-12-05";
    const activities = [
      { id: "A1", name: "Past Due Incomplete", deadline: "2026-12-01", completion: 70, status: "Delayed" },
      { id: "A2", name: "Past Due Completed", deadline: "2026-11-20", completion: 100, status: "Completed" },
      { id: "A3", name: "Future Task", deadline: "2027-01-15", completion: 10, status: "In Progress" },
    ];
    const milestones = [
      { id: "M1", name: "Overdue MS", expectedDate: "2026-12-03", progress: 80, status: "In Progress" },
      { id: "M2", name: "Future MS", expectedDate: "2027-02-02", progress: 50, status: "In Progress" },
    ];

    const delays = computeDelayMetrics(activities, milestones, [], today);
    assert.equal(delays.delayedTaskCount, 1);
    assert.equal(delays.delayedActivities[0].overdueDays, 4);
    assert.equal(delays.overdueMilestoneCount, 1);
    assert.equal(delays.overdueMilestones[0].overdueDays, 2);
    assert.equal(delays.totalOverdueDays, 6);
  });

  it("marks baseline weeklyTrend clearly and merges verified snapshots cleanly", () => {
    const today = "2026-12-05";
    const proj = INITIAL_PROJECTS[0];

    const baselineOnly = buildPlannedVsActualSeries(proj, [], "3M", proj.progress, today);
    assert.equal(baselineOnly.hasVerifiedSnapshots, false);
    assert.equal(baselineOnly.hasOnlyBaselineSamples, true);
    assert.ok(baselineOnly.series.length > 0);
    assert.equal(baselineOnly.variance, 4); // 78 - 74

    const withSnap = buildPlannedVsActualSeries(
      proj,
      [{ projectId: proj.id, date: today, actual: 81, planned: 74 }],
      "1M",
      81,
      today
    );
    assert.equal(withSnap.hasVerifiedSnapshots, true);
    assert.equal(withSnap.actualNow, 81);
  });

  it("never invents productivity output without recorded quantity entries", () => {
    const today = "2026-12-05";
    const emptyProd = computeProductivityMetrics({
      dailyEntries: [],
      workAllocations: INITIAL_WORK_ALLOCATIONS,
      attendanceRecords: [],
      projectId: "proj-abc-res",
      timeRange: "3M",
      todayStr: today,
    });
    assert.equal(emptyProd.hasQuantityData, false);
    assert.equal(emptyProd.avgOutput, null);

    const recordedProd = computeProductivityMetrics({
      dailyEntries: [
        { projectId: "proj-abc-res", date: addDaysStr(today, -2), quantityCompleted: 80, unit: "m²" },
        { projectId: "proj-abc-res", date: addDaysStr(today, -1), quantityCompleted: 100, unit: "m²" },
      ],
      workAllocations: INITIAL_WORK_ALLOCATIONS,
      attendanceRecords: [],
      projectId: "proj-abc-res",
      timeRange: "1M",
      todayStr: today,
    });
    assert.equal(recordedProd.hasQuantityData, true);
    assert.equal(recordedProd.avgOutput, 90);
    assert.equal(recordedProd.primaryUnit, "m²");
    assert.equal(recordedProd.chartSeries.length, 2);
  });
});

describe("8. Cross-Module Alerts & Report Export", () => {
  it("generates real scoped alerts from delayed activities, materials, and curing pours", () => {
    const today = getLocalDateStr();
    const skyline = INITIAL_PROJECTS.find((p) => p.id === "proj-skyline");
    const skylineActs = INITIAL_PROGRESS_ACTIVITIES.filter((a) => a.projectId === skyline.id);

    const alerts = generateProjectProgressAlerts({
      project: skyline,
      activities: skylineActs,
      milestones: skyline.milestones,
      materials: INITIAL_MATERIALS,
      materialPlans: INITIAL_MATERIAL_PLANS,
      curingPours: INITIAL_CURING_POURS,
      curingAlerts: [],
      workAllocations: INITIAL_WORK_ALLOCATIONS.filter((w) => w.projectId === skyline.id),
      todayStr: today,
    });

    assert.ok(alerts.some((a) => a.category === "Delayed Activity"));
    assert.ok(alerts.some((a) => a.category === "Material Shortage"));
    assert.ok(alerts.some((a) => a.category === "Curing Delay"));
  });

  it("builds an Excel-compatible UTF-8 BOM CSV report with all required sections", () => {
    const proj = INITIAL_PROJECTS[0];
    const acts = INITIAL_PROGRESS_ACTIVITIES.filter((a) => a.projectId === proj.id);
    const weighted = calculateWeightedProgress(acts, proj.progress);
    const duration = computeProjectDurationMetrics(proj, "2026-12-05");
    const estimate = computeEstimatedCompletion(proj, weighted.progress, [], "2026-12-05");
    const budgetVsWork = computeBudgetVsWork(proj, weighted.progress);
    const delays = computeDelayMetrics(acts, proj.milestones, [], "2026-12-05");

    const csv = buildProgressReportCsv({
      project: proj,
      weighted,
      duration,
      estimate,
      budgetVsWork,
      delays,
      activities: acts,
      milestones: proj.milestones,
      todayStr: "2026-12-05",
    });

    assert.ok(csv.startsWith("\uFEFF"));
    assert.match(csv, /BUILDWISE CONSTRUCTION PROGRESS REPORT/);
    assert.match(csv, /BUDGET VS WORK PROGRESS/);
    assert.match(csv, /MILESTONES/);
    assert.match(csv, /ACTIVITIES PROGRESS/);
    assert.match(csv, /DELAY REPORT/);
  });
});
