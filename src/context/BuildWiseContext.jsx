import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import {
  INITIAL_ALERTS,
  INITIAL_BENCHMARKS,
  INITIAL_ELEVATION_CALCS,
  INITIAL_MATERIALS,
  INITIAL_MATERIAL_PLANS,
  INITIAL_MATERIAL_TRANSACTIONS,
  INITIAL_MATERIAL_USAGE_LOGS,
  INITIAL_PROJECTS,
  INITIAL_PURCHASE_ORDERS,
  INITIAL_RECENT_ACTIVITIES,
  INITIAL_SUPPLIERS,
  INITIAL_SURVEY_ACTIVITIES,
  INITIAL_SURVEY_RECORDS,
  INITIAL_TODAY_ACTIVITIES,
  INITIAL_USER,
  INITIAL_WEATHER,
} from "../data/buildwiseData";
import {
  INITIAL_MACHINERY,
  INITIAL_WORKERS,
  INITIAL_WORK_ALLOCATIONS,
  generateInitialAttendanceRecords,
} from "../data/workerDemoData";
import {
  INITIAL_CURING_ACTIVITY_LOGS,
  INITIAL_CURING_POURS,
  INITIAL_CURING_SCHEDULES,
  INITIAL_CURING_TASKS,
} from "../data/curingData";
import {
  INITIAL_DAILY_PROGRESS_ENTRIES,
  INITIAL_PROGRESS_ACTIVITIES,
  INITIAL_PROGRESS_PHOTOS,
  INITIAL_PROGRESS_SNAPSHOTS,
} from "../data/progressData";
import { fetchWeather, normalizeLocationKey, parseLocationParts } from "../weather";
import { hydrateDemoUser, validateDemoCredentials } from "../utils/authHelpers";
import { BACKUP_SCHEMA_VERSION, validateAndSummarizeBackup } from "../utils/backupHelpers";
import {
  computeCuringMetrics,
  evaluateCuringAlerts,
  generateTasksFromSchedule,
  normalizeCuringPour,
} from "../utils/curingHelpers";
import {
  getMaterialStockStatus,
  getMaterialTotalValue,
  normalizeMaterialRecord,
} from "../utils/materialHelpers";
import {
  ROLE_COLORS,
  addDaysStr,
  computeAttendanceSummary,
  getLocalDateStr,
  getMaintenanceUrgency,
  normalizeMachineryRecord,
  normalizeWorkerRecord,
} from "../utils/workerHelpers";
import {
  calculateWeightedProgress,
  clampPercent,
  normalizeMilestoneRecord,
  normalizeProgressActivity,
  validateActivityWeightage,
} from "../utils/progressHelpers";

const STORAGE_KEY = "buildwise_platform_state_v1";
const CORRUPTED_BACKUP_KEY = "buildwise_platform_state_v1_corrupted_backup";
const PRE_RESTORE_BACKUP_KEY = "buildwise_platform_pre_restore_backup_v1";

let monotonicSeq = 0;
function nextMonotonicId(prefix) {
  monotonicSeq += 1;
  return `${prefix}-${Date.now()}-${monotonicSeq}`;
}

const BuildWiseContext = createContext(null);

function loadPersistedState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { data: null, error: "" };
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === "object") {
      return { data: parsed, error: "" };
    }
    return { data: null, error: "Saved workspace data had an unexpected format." };
  } catch (err) {
    let backedUp = false;
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        localStorage.setItem(CORRUPTED_BACKUP_KEY, raw);
        backedUp = true;
      }
    } catch {
      // Ignore secondary backup failure
    }
    return {
      data: null,
      error: `Stored workspace data could not be parsed (${err?.message || "corrupted JSON"}). ${
        backedUp ? "A raw backup was preserved in local storage. " : ""
      }Loaded default demo records without overwriting until you make changes.`,
    };
  }
}

function validArray(candidate, fallback) {
  return Array.isArray(candidate) ? candidate : fallback;
}

export function BuildWiseProvider({ children }) {
  const initialLoad = useMemo(() => loadPersistedState(), []);
  const persisted = initialLoad.data;

  const [user, setUser] = useState(() =>
    hydrateDemoUser(persisted?.user, INITIAL_USER)
  );
  const [isAuthenticated, setIsAuthenticated] = useState(
    persisted?.isAuthenticated === true
  );
  const [authSession, setAuthSession] = useState(() => {
    if (persisted?.isAuthenticated === true && persisted?.authSession) {
      const sessionEmail = String(persisted.authSession.email || "").trim().toLowerCase();
      if (sessionEmail === "anshika.gupta@buildwise.in") {
        return { ...persisted.authSession, email: INITIAL_USER.email };
      }
      return persisted.authSession;
    }
    return null;
  });
  const [projects, setProjects] = useState(() => {
    const rawList =
      Array.isArray(persisted?.projects) && persisted.projects.length > 0
        ? persisted.projects
        : INITIAL_PROJECTS;
    const seedById = new Map(INITIAL_PROJECTS.map((p) => [p.id, p]));
    return rawList.map((p) => {
      const seed = seedById.get(p.id);
      return {
        ...p,
        startDate: p.startDate || seed?.startDate || addDaysStr(p.expectedCompletion || getLocalDateStr(), -180),
        milestones: Array.isArray(p.milestones)
          ? p.milestones.map((ms, idx) => normalizeMilestoneRecord(ms, idx))
          : [],
      };
    });
  });
  const [selectedProjectId, setSelectedProjectId] = useState(
    persisted?.selectedProjectId || INITIAL_PROJECTS[0].id
  );
  const [materials, setMaterials] = useState(() => {
    const baseProjects =
      Array.isArray(persisted?.projects) && persisted.projects.length > 0
        ? persisted.projects
        : INITIAL_PROJECTS;
    if (Array.isArray(persisted?.materials)) {
      const isLegacySeed =
        persisted.materialTransactions === undefined &&
        persisted.materials.length > 0 &&
        persisted.materials.every((m) => !m.category && String(m.id || "").startsWith("mat-"));
      if (isLegacySeed) return INITIAL_MATERIALS;
      return persisted.materials.map((m) => normalizeMaterialRecord(m, baseProjects));
    }
    return INITIAL_MATERIALS;
  });
  const [suppliers, setSuppliers] = useState(
    validArray(persisted?.suppliers, INITIAL_SUPPLIERS)
  );
  const [materialTransactions, setMaterialTransactions] = useState(
    validArray(persisted?.materialTransactions, INITIAL_MATERIAL_TRANSACTIONS)
  );
  const [purchaseOrders, setPurchaseOrders] = useState(
    validArray(persisted?.purchaseOrders, INITIAL_PURCHASE_ORDERS)
  );
  const [materialUsageLogs, setMaterialUsageLogs] = useState(
    validArray(persisted?.materialUsageLogs, INITIAL_MATERIAL_USAGE_LOGS)
  );
  const [materialPlans, setMaterialPlans] = useState(
    validArray(persisted?.materialPlans, INITIAL_MATERIAL_PLANS)
  );
  const [workers, setWorkers] = useState(() => {
    const baseProjects =
      Array.isArray(persisted?.projects) && persisted.projects.length > 0
        ? persisted.projects
        : INITIAL_PROJECTS;
    if (Array.isArray(persisted?.workers)) {
      return persisted.workers.map((w) => normalizeWorkerRecord(w, baseProjects));
    }
    return INITIAL_WORKERS;
  });
  const [machinery, setMachinery] = useState(() => {
    const baseProjects =
      Array.isArray(persisted?.projects) && persisted.projects.length > 0
        ? persisted.projects
        : INITIAL_PROJECTS;
    if (Array.isArray(persisted?.machinery)) {
      return persisted.machinery.map((m) => normalizeMachineryRecord(m, baseProjects));
    }
    return INITIAL_MACHINERY;
  });
  const [attendanceRecords, setAttendanceRecords] = useState(() =>
    Array.isArray(persisted?.attendanceRecords)
      ? persisted.attendanceRecords
      : generateInitialAttendanceRecords(INITIAL_WORKERS)
  );
  const [workAllocations, setWorkAllocations] = useState(
    validArray(persisted?.workAllocations, INITIAL_WORK_ALLOCATIONS)
  );
  const [todayActivities, setTodayActivities] = useState(
    validArray(persisted?.todayActivities, INITIAL_TODAY_ACTIVITIES)
  );
  const [recentActivities, setRecentActivities] = useState(
    validArray(persisted?.recentActivities, INITIAL_RECENT_ACTIVITIES)
  );
  const [alerts, setAlerts] = useState(validArray(persisted?.alerts, INITIAL_ALERTS));

  // Survey & Measurement module persistent state
  const [surveyRecords, setSurveyRecords] = useState(
    validArray(persisted?.surveyRecords, INITIAL_SURVEY_RECORDS)
  );
  const [benchmarks, setBenchmarks] = useState(
    validArray(persisted?.benchmarks, INITIAL_BENCHMARKS)
  );
  const [elevationCalculations, setElevationCalculations] = useState(
    validArray(persisted?.elevationCalculations, INITIAL_ELEVATION_CALCS)
  );
  const [surveyActivities, setSurveyActivities] = useState(
    validArray(persisted?.surveyActivities, INITIAL_SURVEY_ACTIVITIES)
  );
  const [anomalyToleranceRL, setAnomalyToleranceRL] = useState(
    typeof persisted?.anomalyToleranceRL === "number" && persisted.anomalyToleranceRL >= 1
      ? persisted.anomalyToleranceRL
      : 15.0
  );

  // Curing Assistant module persistent state
  const [curingPours, setCuringPours] = useState(() => {
    const baseProjects =
      Array.isArray(persisted?.projects) && persisted.projects.length > 0
        ? persisted.projects
        : INITIAL_PROJECTS;
    const baseWorkers =
      Array.isArray(persisted?.workers) && persisted.workers.length > 0
        ? persisted.workers
        : INITIAL_WORKERS;
    if (Array.isArray(persisted?.curingPours)) {
      return persisted.curingPours
        .map((p) => {
          const norm = normalizeCuringPour(p, baseProjects);
          if (!norm) return null;
          if (norm.assignedWorkerId) {
            const matchedWorker = baseWorkers.find((w) => w.id === norm.assignedWorkerId);
            if (matchedWorker) {
              return { ...norm, assignedWorkerName: matchedWorker.fullName };
            }
          }
          return norm;
        })
        .filter(Boolean);
    }
    return INITIAL_CURING_POURS;
  });
  const [curingSchedules, setCuringSchedules] = useState(
    validArray(persisted?.curingSchedules, INITIAL_CURING_SCHEDULES)
  );
  const [curingTasks, setCuringTasks] = useState(
    validArray(persisted?.curingTasks, INITIAL_CURING_TASKS)
  );
  const [curingActivityLogs, setCuringActivityLogs] = useState(
    validArray(persisted?.curingActivityLogs, INITIAL_CURING_ACTIVITY_LOGS)
  );
  const [curingAlertsResolvedMap, setCuringAlertsResolvedMap] = useState(
    persisted?.curingAlertsResolvedMap && typeof persisted.curingAlertsResolvedMap === "object"
      ? persisted.curingAlertsResolvedMap
      : {}
  );
  const [curingLastUpdated, setCuringLastUpdated] = useState(
    persisted?.curingLastUpdated || new Date().toISOString()
  );

  // Progress Tracker persistent state
  const [progressActivities, setProgressActivities] = useState(() => {
    const baseProjects =
      Array.isArray(persisted?.projects) && persisted.projects.length > 0
        ? persisted.projects
        : INITIAL_PROJECTS;
    if (Array.isArray(persisted?.progressActivities)) {
      return persisted.progressActivities
        .map((a) => normalizeProgressActivity(a, baseProjects))
        .filter(Boolean);
    }
    return INITIAL_PROGRESS_ACTIVITIES;
  });
  const [dailyProgressEntries, setDailyProgressEntries] = useState(
    validArray(persisted?.dailyProgressEntries, INITIAL_DAILY_PROGRESS_ENTRIES)
  );
  const [progressPhotos, setProgressPhotos] = useState(
    validArray(persisted?.progressPhotos, INITIAL_PROGRESS_PHOTOS)
  );
  const [progressSnapshots, setProgressSnapshots] = useState(
    validArray(persisted?.progressSnapshots, INITIAL_PROGRESS_SNAPSHOTS)
  );

  const [weather, setWeather] = useState(() => ({
    ...INITIAL_WEATHER,
    weatherStatus: "sample",
    isDemo: true,
    isStale: false,
    requestedLocation: INITIAL_PROJECTS[0]?.location || "Indore, Madhya Pradesh, India",
    projectId: INITIAL_PROJECTS[0]?.id || "proj-abc-res",
  }));
  const [weatherLoading, setWeatherLoading] = useState(false);
  const [weatherNote, setWeatherNote] = useState("");
  const [weatherError, setWeatherError] = useState("");
  const geoCacheRef = useRef({});
  const weatherCacheRef = useRef({});
  const weatherAbortRef = useRef(null);
  const weatherReqSeqRef = useRef(0);
  const [toast, setToast] = useState(null);
  const [storageError, setStorageError] = useState(initialLoad.error || "");

  const stateSnapshot = useMemo(
    () => ({
      user,
      isAuthenticated,
      authSession,
      projects,
      selectedProjectId,
      materials,
      suppliers,
      materialTransactions,
      purchaseOrders,
      materialUsageLogs,
      materialPlans,
      workers,
      machinery,
      attendanceRecords,
      workAllocations,
      todayActivities,
      recentActivities,
      alerts,
      surveyRecords,
      benchmarks,
      elevationCalculations,
      surveyActivities,
      anomalyToleranceRL,
      curingPours,
      curingSchedules,
      curingTasks,
      curingActivityLogs,
      curingAlertsResolvedMap,
      curingLastUpdated,
      progressActivities,
      dailyProgressEntries,
      progressPhotos,
      progressSnapshots,
    }),
    [
      user,
      isAuthenticated,
      authSession,
      projects,
      selectedProjectId,
      materials,
      suppliers,
      materialTransactions,
      purchaseOrders,
      materialUsageLogs,
      materialPlans,
      workers,
      machinery,
      attendanceRecords,
      workAllocations,
      todayActivities,
      recentActivities,
      alerts,
      surveyRecords,
      benchmarks,
      elevationCalculations,
      surveyActivities,
      anomalyToleranceRL,
      curingPours,
      curingSchedules,
      curingTasks,
      curingActivityLogs,
      curingAlertsResolvedMap,
      curingLastUpdated,
      progressActivities,
      dailyProgressEntries,
      progressPhotos,
      progressSnapshots,
    ]
  );

  useEffect(() => {
    try {
      const serialized = JSON.stringify(stateSnapshot);
      localStorage.setItem(STORAGE_KEY, serialized);
      if (storageError && !storageError.startsWith("Stored workspace data could not be parsed")) {
        setStorageError("");
      }
    } catch (err) {
      const msg =
        err?.name === "QuotaExceededError"
          ? "Browser LocalStorage quota exceeded — latest changes remain in memory only and were NOT saved to disk. Export a JSON backup or clear attached curing photos to free space."
          : `Unable to persist workspace to browser storage (${err?.message || "storage blocked"}). Export a JSON backup to avoid data loss.`;
      setStorageError(msg);
    }
  }, [stateSnapshot]);

  const dismissStorageError = () => setStorageError("");

  const loginDemo = useCallback(
    (email, password) => {
      const res = validateDemoCredentials({
        email,
        password,
        workspaceEmail: user?.email,
      });
      if (!res.ok) return res;
      setAuthSession(res.session);
      setIsAuthenticated(true);
      showToast(`Welcome back, ${user.firstName}! (Demo Session)`);
      return res;
    },
    [user?.email, user?.firstName]
  );

  const logout = useCallback(() => {
    setIsAuthenticated(false);
    setAuthSession(null);
    showToast("Signed out of BUILDORA workspace.", "info");
  }, []);

  const exportWorkspaceBackup = () => {
    try {
      const payload = {
        platform: "BuildWise",
        schemaVersion: BACKUP_SCHEMA_VERSION,
        exportedAt: new Date().toISOString(),
        ...stateSnapshot,
      };
      const blob = new Blob([JSON.stringify(payload, null, 2)], {
        type: "application/json;charset=utf-8;",
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `buildwise-backup-${getLocalDateStr()}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      showToast("Workspace JSON backup downloaded.");
    } catch (err) {
      showToast(`Backup export failed: ${err?.message || "Unknown error"}`, "error");
    }
  };

  const previewWorkspaceBackup = (rawInput) => {
    return validateAndSummarizeBackup(rawInput);
  };

  const importWorkspaceBackup = (rawInput) => {
    const check = validateAndSummarizeBackup(rawInput);
    if (!check.ok) {
      return check;
    }

    const previousRaw = localStorage.getItem(STORAGE_KEY);
    try {
      if (previousRaw) {
        localStorage.setItem(PRE_RESTORE_BACKUP_KEY, previousRaw);
      }
      const d = check.data;
      const baseProjects = d.projects.map((p) => ({
        ...p,
        startDate: p.startDate || addDaysStr(p.expectedCompletion || getLocalDateStr(), -180),
        milestones: Array.isArray(p.milestones)
          ? p.milestones.map((ms, idx) => normalizeMilestoneRecord(ms, idx))
          : [],
      }));
      const nextWorkers = Array.isArray(d.workers)
        ? d.workers.map((w) => normalizeWorkerRecord(w, baseProjects))
        : workers;
      const nextSelectedProjId =
        d.selectedProjectId && baseProjects.some((p) => p.id === d.selectedProjectId)
          ? d.selectedProjectId
          : baseProjects[0].id;

      if (d.user && typeof d.user === "object") setUser(hydrateDemoUser(d.user, INITIAL_USER));
      setProjects(baseProjects);
      setSelectedProjectId(nextSelectedProjId);
      setMaterials(
        Array.isArray(d.materials)
          ? d.materials.map((m) => normalizeMaterialRecord(m, baseProjects))
          : INITIAL_MATERIALS
      );
      setSuppliers(validArray(d.suppliers, INITIAL_SUPPLIERS));
      setMaterialTransactions(validArray(d.materialTransactions, []));
      setPurchaseOrders(validArray(d.purchaseOrders, []));
      setMaterialUsageLogs(validArray(d.materialUsageLogs, []));
      setMaterialPlans(validArray(d.materialPlans, []));
      setWorkers(nextWorkers);
      setMachinery(
        Array.isArray(d.machinery)
          ? d.machinery.map((m) => normalizeMachineryRecord(m, baseProjects, nextWorkers))
          : []
      );
      setAttendanceRecords(validArray(d.attendanceRecords, []));
      setWorkAllocations(validArray(d.workAllocations, []));
      setTodayActivities(validArray(d.todayActivities, []));
      setRecentActivities(validArray(d.recentActivities, []));
      setAlerts(validArray(d.alerts, []));
      setSurveyRecords(validArray(d.surveyRecords, []));
      setBenchmarks(validArray(d.benchmarks, []));
      setElevationCalculations(validArray(d.elevationCalculations, []));
      setSurveyActivities(validArray(d.surveyActivities, []));
      if (Number.isFinite(Number(d.anomalyToleranceRL))) {
        setAnomalyToleranceRL(Number(d.anomalyToleranceRL));
      }
      setCuringPours(
        Array.isArray(d.curingPours)
          ? d.curingPours.map((p) => normalizeCuringPour(p, baseProjects)).filter(Boolean)
          : []
      );
      setCuringSchedules(validArray(d.curingSchedules, []));
      setCuringTasks(validArray(d.curingTasks, []));
      setCuringActivityLogs(validArray(d.curingActivityLogs, []));
      setCuringAlertsResolvedMap(
        d.curingAlertsResolvedMap && typeof d.curingAlertsResolvedMap === "object"
          ? d.curingAlertsResolvedMap
          : {}
      );
      setProgressActivities(
        Array.isArray(d.progressActivities)
          ? d.progressActivities
              .map((a) => normalizeProgressActivity(a, baseProjects))
              .filter(Boolean)
          : []
      );
      setDailyProgressEntries(validArray(d.dailyProgressEntries, []));
      setProgressPhotos(validArray(d.progressPhotos, []));
      setProgressSnapshots(validArray(d.progressSnapshots, []));
      setIsAuthenticated(true);
      weatherCacheRef.current = {};
      setStorageError("");
      showToast(
        `Backup restored (${check.summary.projectsCount} projects, ${check.summary.materialsCount} materials, ${check.summary.workersCount} workers).`
      );
      return { ok: true, summary: check.summary };
    } catch (err) {
      if (previousRaw) {
        try {
          localStorage.setItem(STORAGE_KEY, previousRaw);
        } catch {
          // Ignore rollback storage write error
        }
      }
      return {
        ok: false,
        error: `Restore aborted safely and rolled back to previous workspace (${
          err?.message || "corrupted data"
        }).`,
      };
    }
  };

  const clearCuringPhotos = () => {
    setCuringActivityLogs((prev) =>
      prev.map((l) => (l.photoDataUrl ? { ...l, photoDataUrl: "", photoName: "" } : l))
    );
    showToast("Cleared embedded curing photo attachments to free browser storage.", "info");
  };

  const clearProgressPhotos = () => {
    setProgressPhotos([]);
    showToast("Cleared uploaded site progress photos to free browser storage.", "info");
  };

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 4000);
    return () => clearTimeout(timer);
  }, [toast]);

  const showToast = (message, tone = "success") => {
    setToast({ id: Date.now(), message, tone });
  };

  const logSurveyActivity = (title) => {
    const timeStr = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
    setSurveyActivities((prev) => [
      { id: `sact-${Date.now()}`, title, time: timeStr, tone: "green" },
      ...prev.slice(0, 14),
    ]);
  };

  const selectedProject = useMemo(
    () => projects.find((p) => p.id === selectedProjectId) || projects[0],
    [projects, selectedProjectId]
  );

  // Derived live workforce summary synchronized with Worker Management & Attendance
  const workforce = useMemo(() => {
    const todayStr = getLocalDateStr();
    const summary = computeAttendanceSummary(workers, attendanceRecords, todayStr);
    const todayMap = new Map();
    attendanceRecords
      .filter((r) => r.date === todayStr)
      .forEach((r) => todayMap.set(r.workerId, r));

    const roleBuckets = new Map();
    workers.forEach((w) => {
      const role = w.role || "Other";
      if (!roleBuckets.has(role)) {
        roleBuckets.set(role, {
          role,
          count: 0,
          present: 0,
          color: ROLE_COLORS[role] || "#64748b",
        });
      }
      const bucket = roleBuckets.get(role);
      bucket.count += 1;
      const att = todayMap.get(w.id);
      if (att && (att.status === "Present" || att.status === "Half Day")) {
        bucket.present += 1;
      }
    });

    const sortedRoles = Array.from(roleBuckets.values()).sort((a, b) => b.count - a.count);
    let distribution = sortedRoles.slice(0, 5);
    if (sortedRoles.length > 5) {
      const rest = sortedRoles.slice(5);
      distribution.push({
        role: "Other Trades",
        count: rest.reduce((s, r) => s + r.count, 0),
        present: rest.reduce((s, r) => s + r.present, 0),
        color: "#64748b",
      });
    }

    return {
      totalWorkers: summary.totalWorkers,
      presentWorkers: summary.presentTotal,
      absentWorkers: Math.max(0, summary.totalWorkers - summary.presentTotal),
      onLeaveWorkers: summary.onLeave,
      attendancePct: summary.attendancePct,
      distribution,
    };
  }, [workers, attendanceRecords]);

  // Portfolio-wide derived KPIs (Section 3.A)
  const kpis = useMemo(() => {
    const totalProjects = projects.length;
    const completedProjects = projects.filter(
      (p) => p.status === "Completed" || p.progress >= 100
    ).length;
    const activeProjects = Math.max(0, totalProjects - completedProjects);
    const overallProgress = totalProjects
      ? Math.round(projects.reduce((sum, p) => sum + (Number(p.progress) || 0), 0) / totalProjects)
      : 0;

    const totalBudget = projects.reduce((sum, p) => sum + (Number(p.budgetAllocatedCr) || 0), 0);
    const usedBudget = projects.reduce((sum, p) => sum + (Number(p.budgetUtilizedCr) || 0), 0);
    const budgetUtilization = totalBudget ? Math.round((usedBudget / totalBudget) * 100) : 0;

    const healthyMaterials = materials.filter((m) => m.stock >= m.minThreshold).length;
    const materialAvailability = materials.length
      ? Math.round((healthyMaterials / materials.length) * 100)
      : 100;

    const attendancePct = workforce.attendancePct;

    return {
      totalProjects,
      activeProjects,
      completedProjects,
      overallProgress,
      totalWorkforce: workforce.totalWorkers,
      presentWorkforce: workforce.presentWorkers,
      attendancePct,
      materialAvailability,
      budgetUtilization,
      totalBudget: totalBudget.toFixed(1),
      usedBudget: usedBudget.toFixed(1),
    };
  }, [projects, materials, workforce]);

  // Rule-Based Survey Anomaly Detection (transparent, deterministic rules)
  const surveyAnomalies = useMemo(() => {
    const idCounts = surveyRecords.reduce((acc, r) => {
      const key = (r.id || "").trim().toUpperCase();
      if (key) acc[key] = (acc[key] || 0) + 1;
      return acc;
    }, {});

    const anomalies = [];
    surveyRecords.forEach((rec) => {
      const issues = [];
      if (!rec.location?.trim() || !rec.gridRef?.trim() || !rec.engineer?.trim()) {
        issues.push("Missing required field (location, grid ref, or engineer)");
      }
      if (
        !Number.isFinite(Number(rec.length)) ||
        Number(rec.length) <= 0 ||
        !Number.isFinite(Number(rec.width)) ||
        Number(rec.width) <= 0 ||
        !Number.isFinite(Number(rec.area)) ||
        Number(rec.area) <= 0
      ) {
        issues.push("Invalid or non-positive dimension/area");
      }
      if (!Number.isFinite(Number(rec.height)) || Number(rec.height) < 0) {
        issues.push("Negative or invalid height/depth value");
      }
      if (
        Number.isFinite(Number(rec.length)) &&
        Number(rec.length) > 0 &&
        Number.isFinite(Number(rec.width)) &&
        Number(rec.width) > 0 &&
        Number.isFinite(Number(rec.area))
      ) {
        const expectedArea = Number((Number(rec.length) * Number(rec.width)).toFixed(2));
        if (Math.abs(Number(rec.area) - expectedArea) > 0.05) {
          issues.push(`Area mismatch (${rec.area} vs L×W=${expectedArea})`);
        }
      }
      if (!rec.date) {
        issues.push("Missing survey date");
      }
      if (idCounts[(rec.id || "").trim().toUpperCase()] > 1) {
        issues.push(`Duplicate Survey ID (${rec.id})`);
      }

      const hasValidRl =
        rec.rl !== "" &&
        rec.rl !== null &&
        rec.rl !== undefined &&
        Number.isFinite(Number(rec.rl));

      const bm = benchmarks.find((b) => b.id === rec.benchmarkId);
      if (rec.benchmarkId && !bm) {
        issues.push(`Missing benchmark reference (${rec.benchmarkId})`);
      }
      if (!hasValidRl) {
        issues.push("Missing or non-numeric RL elevation");
      } else if (bm && Number.isFinite(Number(bm.rl))) {
        const diff = Math.abs(Number(rec.rl) - Number(bm.rl));
        if (diff > anomalyToleranceRL) {
          issues.push(
            `Unusual elevation delta (${diff.toFixed(2)} m vs ${bm.id} RL ${Number(bm.rl).toFixed(2)} m; tolerance ${anomalyToleranceRL} m)`
          );
        }
      }

      if (issues.length > 0) {
        anomalies.push({
          recordId: rec.id,
          projectName: rec.projectName,
          location: rec.location || "Unspecified",
          rl: rec.rl,
          issues,
          severity: issues.some((i) => i.includes("Duplicate") || i.includes("Invalid"))
            ? "critical"
            : "warning",
        });
      }
    });

    return anomalies;
  }, [surveyRecords, benchmarks, anomalyToleranceRL]);

  // Survey & Measurement KPIs
  const surveyKpis = useMemo(() => {
    const siteSet = new Set(projects.map((p) => p.id));
    surveyRecords.forEach((r) => {
      if (r.projectId) siteSet.add(r.projectId);
    });

    const totalAreaSqM = surveyRecords.reduce((sum, r) => {
      const areaM2 = r.unit === "ft" ? Number(r.area || 0) * 0.092903 : Number(r.area || 0);
      return sum + areaM2;
    }, 0);

    const totalVolumeCuM = surveyRecords.reduce((sum, r) => {
      const volM3 = r.unit === "ft" ? Number(r.volume || 0) * 0.0283168 : Number(r.volume || 0);
      return sum + volM3;
    }, 0);

    const avgAccuracy = surveyRecords.length
      ? (
          surveyRecords.reduce((sum, r) => sum + Number(r.accuracy || 98), 0) /
          surveyRecords.length
        ).toFixed(1)
      : "0.0";

    const verifiedBenchmarks = benchmarks.filter((b) => b.status === "Verified").length;

    return {
      totalSites: siteSet.size,
      totalSurveys: surveyRecords.length,
      totalAreaSqM: Math.round(totalAreaSqM),
      totalVolumeCuM: Math.round(totalVolumeCuM),
      avgAccuracy,
      verifiedBenchmarks,
      totalBenchmarks: benchmarks.length,
      anomalyCount: surveyAnomalies.length,
    };
  }, [projects, surveyRecords, benchmarks, surveyAnomalies]);

  const unresolvedAlerts = useMemo(() => alerts.filter((a) => !a.resolved), [alerts]);

  // Project CRUD
  const addProject = (payload) => {
    const progress = Math.min(100, Math.max(0, Number(payload.progress) || 0));
    const budget = Math.max(0.5, Number(payload.budgetAllocatedCr) || 10.0);
    const startDate = payload.startDate || getLocalDateStr();
    const expectedCompletion =
      payload.expectedCompletion && payload.expectedCompletion >= startDate
        ? payload.expectedCompletion
        : addDaysStr(startDate, 180);
    const newProj = {
      id: nextMonotonicId("proj"),
      name: payload.name.trim(),
      location: payload.location.trim(),
      progress,
      plannedProgress: Math.min(100, progress + 2),
      status: progress >= 100 ? "Completed" : payload.status || "On Track",
      startDate,
      expectedCompletion,
      budgetAllocatedCr: budget,
      budgetUtilizedCr: Number(((budget * progress) / 100).toFixed(1)),
      siteManager: payload.siteManager || user.name,
      thumbnail: "/assets/hero-site.jpg",
      weeklyTrend: [0, 1, 2, 3, 4, 5].map((step) => {
        const val = Math.round((progress * step) / 5);
        return { week: `W${step + 1}`, planned: val, actual: val };
      }),
      milestones: [
        { id: "m1", name: "Foundation", progress: Math.round(Math.min(100, progress * 4)) },
        { id: "m2", name: "Columns", progress: Math.round(Math.max(0, Math.min(100, (progress - 20) * 2.5))) },
        { id: "m3", name: "Slab Casting", progress: Math.round(Math.max(0, Math.min(100, (progress - 45) * 2))) },
        { id: "m4", name: "Brickwork", progress: Math.round(Math.max(0, Math.min(100, (progress - 65) * 2))) },
        { id: "m5", name: "Roof Structure", progress: progress === 100 ? 100 : Math.round(Math.max(0, Math.min(100, (progress - 80) * 5))) },
      ].map((ms) => ({
        ...ms,
        status: ms.progress >= 100 ? "Completed" : ms.progress > 0 ? "In Progress" : "Scheduled",
        expectedDate: expectedCompletion,
      })),
    };
    setProjects((prev) => [newProj, ...prev]);
    setSelectedProjectId(newProj.id);
    setRecentActivities((prev) => [
      {
        id: nextMonotonicId("rec"),
        module: "Progress Tracker",
        title: "New project added",
        detail: `${newProj.name} (${newProj.location}) initialized`,
        time: "Just now",
        user: user.name,
        tone: "cyan",
      },
      ...prev,
    ]);
    showToast(`Project "${newProj.name}" created and selected.`);
    return { ok: true, project: newProj };
  };

  const updateProject = (projectId, patch) => {
    const existing = projects.find((p) => p.id === projectId);
    if (!existing) return { ok: false, error: "Project not found." };

    const nextName = patch.name !== undefined ? String(patch.name).trim() : existing.name;
    const nextLocation =
      patch.location !== undefined ? String(patch.location).trim() : existing.location;
    if (!nextName) return { ok: false, error: "Project name is required." };
    if (!nextLocation) return { ok: false, error: "Project location is required." };

    const startDate = patch.startDate !== undefined ? patch.startDate : existing.startDate;
    const expectedCompletion =
      patch.expectedCompletion !== undefined ? patch.expectedCompletion : existing.expectedCompletion;
    if (startDate && expectedCompletion && expectedCompletion < startDate) {
      return { ok: false, error: "Expected completion cannot be earlier than start date." };
    }

    const budgetAllocatedCr =
      patch.budgetAllocatedCr !== undefined
        ? Number(patch.budgetAllocatedCr)
        : existing.budgetAllocatedCr;
    if (!Number.isFinite(budgetAllocatedCr) || budgetAllocatedCr <= 0) {
      return { ok: false, error: "Budget allocated must be a positive number." };
    }

    const updated = {
      ...existing,
      ...patch,
      name: nextName,
      location: nextLocation,
      startDate,
      expectedCompletion,
      budgetAllocatedCr: Number(budgetAllocatedCr.toFixed(2)),
      siteManager:
        patch.siteManager !== undefined
          ? String(patch.siteManager).trim() || existing.siteManager
          : existing.siteManager,
      status: patch.status !== undefined ? patch.status : existing.status,
    };

    setProjects((prev) => prev.map((p) => (p.id === projectId ? updated : p)));

    // Cascade project name if renamed
    if (nextName !== existing.name) {
      const renameIfMatch = (list) =>
        list.map((item) => (item.projectId === projectId ? { ...item, projectName: nextName } : item));
      setMaterials(renameIfMatch);
      setMaterialTransactions(renameIfMatch);
      setPurchaseOrders(renameIfMatch);
      setMaterialUsageLogs(renameIfMatch);
      setMaterialPlans(renameIfMatch);
      setWorkers(renameIfMatch);
      setMachinery(renameIfMatch);
      setWorkAllocations(renameIfMatch);
      setSurveyRecords(renameIfMatch);
      setBenchmarks(renameIfMatch);
      setCuringPours(renameIfMatch);
      setCuringSchedules(renameIfMatch);
      setCuringTasks(renameIfMatch);
      setCuringActivityLogs(renameIfMatch);
    }

    // Invalidate cached weather if location edited
    if (normalizeLocationKey(nextLocation) !== normalizeLocationKey(existing.location)) {
      delete weatherCacheRef.current[`${projectId}::${normalizeLocationKey(existing.location)}`];
    }

    setRecentActivities((prev) => [
      {
        id: nextMonotonicId("rec"),
        module: "Dashboard",
        title: "Project details updated",
        detail: `${updated.name} • ${updated.location}`,
        time: "Just now",
        user: user.name,
        tone: "cyan",
      },
      ...prev,
    ]);
    showToast(`Project "${updated.name}" updated (${updated.location}).`);
    return { ok: true, project: updated };
  };

  // Survey Record CRUD (also powers Dashboard Quick Action: Record Measurement!)
  const addSurveyRecord = (payload) => {
    const length = Number(payload.length);
    const width = Number(payload.width);
    const height = Number(payload.height || 0);
    const rl = Number(payload.rl);
    if (!payload.location?.trim() || !payload.gridRef?.trim()) {
      return { ok: false, error: "Location and Grid Reference are required." };
    }
    if (!Number.isFinite(length) || length <= 0 || !Number.isFinite(width) || width <= 0) {
      return { ok: false, error: "Length and Width must be positive numbers." };
    }
    if (!Number.isFinite(height) || height < 0) {
      return { ok: false, error: "Height / Depth cannot be negative." };
    }
    if (!Number.isFinite(rl)) {
      return { ok: false, error: "Reduced Level (RL) must be a valid number." };
    }

    const area = Number((length * width).toFixed(2));
    const volume = Number((area * Math.max(0, height)).toFixed(2));
    const proj = projects.find((p) => p.id === payload.projectId) || selectedProject;

    const existingIds = new Set(surveyRecords.map((r) => r.id.toUpperCase()));
    let nextNum = surveyRecords.length + 101;
    while (existingIds.has(`SRV-${nextNum}`)) nextNum += 1;
    const requestedId = payload.id?.trim().toUpperCase();
    if (requestedId && existingIds.has(requestedId)) {
      return { ok: false, error: `Survey ID "${requestedId}" already exists.` };
    }
    const recordId = requestedId || `SRV-${nextNum}`;

    const newRecord = {
      id: recordId,
      projectId: proj?.id || selectedProjectId,
      projectName: proj?.name || "ABC Residential Building",
      surveyType: payload.surveyType || "Layout / Setting Out",
      date: payload.date || getLocalDateStr(),
      location: payload.location.trim(),
      gridRef: payload.gridRef.trim(),
      engineer: payload.engineer?.trim() || user.name,
      length,
      width,
      height,
      area,
      volume,
      rl,
      benchmarkId: payload.benchmarkId || benchmarks[0]?.id || "",
      unit: payload.unit === "ft" ? "ft" : "m",
      accuracy: Math.min(100, Math.max(50, Number(payload.accuracy || 98.8))),
      status: payload.status || "Verified",
      remarks: payload.remarks?.trim() || "Recorded via BUILDORA Survey entry.",
    };

    setSurveyRecords((prev) => [newRecord, ...prev]);
    logSurveyActivity(`Survey ${newRecord.id} saved for ${newRecord.projectName}`);
    setRecentActivities((prev) => [
      {
        id: `rec-${Date.now()}`,
        module: "Survey & Measurement",
        title: "Survey measurement recorded",
        detail: `${newRecord.id}: ${newRecord.location} (${area} ${newRecord.unit === "ft" ? "sq.ft" : "m²"}) at ${newRecord.gridRef}`,
        time: "Just now",
        user: newRecord.engineer,
        tone: "orange",
      },
      ...prev,
    ]);
    setTodayActivities((prev) => [
      {
        id: `act-${Date.now()}`,
        title: `Survey ${newRecord.id}: ${newRecord.location}`,
        meta: `Completed • Just now`,
        status: "Completed",
        dotColor: "green",
        module: "Survey & Measurement",
      },
      ...prev,
    ]);
    showToast(`Survey record ${newRecord.id} saved (${area} ${newRecord.unit === "ft" ? "sq.ft" : "m²"}).`);
    return { ok: true, record: newRecord };
  };

  const updateSurveyRecord = (recordId, patch) => {
    const existing = surveyRecords.find((r) => r.id === recordId);
    if (!existing) return { ok: false, error: "Survey record not found." };
    const length = Number(patch.length ?? existing.length);
    const width = Number(patch.width ?? existing.width);
    const height = Number(patch.height ?? existing.height ?? 0);
    const rl = Number(patch.rl ?? existing.rl);
    if (!Number.isFinite(length) || length <= 0 || !Number.isFinite(width) || width <= 0) {
      return { ok: false, error: "Length and Width must be positive numbers." };
    }
    if (!Number.isFinite(height) || height < 0) {
      return { ok: false, error: "Height / Depth cannot be negative." };
    }
    if (!Number.isFinite(rl)) {
      return { ok: false, error: "Reduced Level (RL) must be a valid number." };
    }
    const area = Number((length * width).toFixed(2));
    const volume = Number((area * Math.max(0, height)).toFixed(2));
    const proj = projects.find((p) => p.id === (patch.projectId || existing.projectId));

    setSurveyRecords((prev) =>
      prev.map((r) =>
        r.id === recordId
          ? {
              ...r,
              ...patch,
              projectName: proj?.name || r.projectName,
              location: patch.location !== undefined ? patch.location.trim() : r.location,
              gridRef: patch.gridRef !== undefined ? patch.gridRef.trim() : r.gridRef,
              engineer: patch.engineer !== undefined ? patch.engineer.trim() : r.engineer,
              remarks: patch.remarks !== undefined ? patch.remarks.trim() : r.remarks,
              length,
              width,
              height,
              area,
              volume,
              rl,
              accuracy: Number(patch.accuracy ?? r.accuracy),
            }
          : r
      )
    );
    logSurveyActivity(`Survey ${recordId} updated`);
    showToast(`Survey record ${recordId} updated.`);
    return { ok: true };
  };

  const deleteSurveyRecord = (recordId) => {
    setSurveyRecords((prev) => prev.filter((r) => r.id !== recordId));
    logSurveyActivity(`Survey ${recordId} deleted`);
    showToast(`Survey record ${recordId} removed.`, "warning");
  };

  // Kept backward-compatible alias for existing Dashboard modal callers
  const recordMeasurement = (payload) => {
    return addSurveyRecord({
      projectId: payload.projectId || selectedProjectId,
      surveyType: payload.surveyType || "Layout / Setting Out",
      location: payload.element || payload.location,
      gridRef: payload.gridRef,
      length: payload.length,
      width: payload.width,
      height: payload.height || 0,
      rl: payload.rl ?? 125.0,
      benchmarkId: payload.benchmarkId || benchmarks[0]?.id || "BM-001",
      unit: payload.unit === "ft" ? "ft" : "m",
      remarks: payload.remarks || "Logged via Dashboard Quick Actions",
    });
  };

  // Benchmark CRUD
  const addBenchmark = (payload) => {
    const cleanId = String(payload?.id || "").trim().toUpperCase();
    const cleanLocation = String(payload?.location || "").trim();
    const rlNum = Number(payload?.rl);
    if (!cleanId || !cleanLocation) {
      return { ok: false, error: "Benchmark ID and Location are required." };
    }
    if (benchmarks.some((b) => b.id.toUpperCase() === cleanId)) {
      return { ok: false, error: `Benchmark "${cleanId}" already exists.` };
    }
    if (!Number.isFinite(rlNum)) {
      return { ok: false, error: "Elevation (RL) must be a valid number." };
    }
    const newBm = {
      id: cleanId,
      projectId: payload.projectId || selectedProjectId,
      location: cleanLocation,
      rl: rlNum,
      lastVerified: payload.lastVerified || getLocalDateStr(),
      status: payload.status || "Verified",
      notes: payload.notes?.trim() || "",
    };
    setBenchmarks((prev) => [newBm, ...prev]);
    logSurveyActivity(`Benchmark ${newBm.id} added (RL ${newBm.rl.toFixed(3)} m)`);
    showToast(`Benchmark ${newBm.id} created.`);
    return { ok: true, benchmark: newBm };
  };

  const updateBenchmark = (bmId, patch) => {
    const existing = benchmarks.find((b) => b.id === bmId);
    if (!existing) return { ok: false, error: "Benchmark not found." };
    const nextRl = patch.rl !== undefined ? Number(patch.rl) : existing.rl;
    if (!Number.isFinite(nextRl)) {
      return { ok: false, error: "Elevation (RL) must be a valid number." };
    }
    setBenchmarks((prev) =>
      prev.map((b) =>
        b.id === bmId
          ? {
              ...b,
              ...patch,
              location: patch.location !== undefined ? patch.location.trim() : b.location,
              notes: patch.notes !== undefined ? patch.notes.trim() : b.notes,
              rl: nextRl,
            }
          : b
      )
    );
    logSurveyActivity(`Benchmark ${bmId} updated (RL ${nextRl.toFixed(3)} m)`);
    showToast(`Benchmark ${bmId} updated.`);
    return { ok: true };
  };

  const deleteBenchmark = (bmId) => {
    const referencing = surveyRecords.filter((r) => r.benchmarkId === bmId);
    if (referencing.length > 0) {
      const msg = `Cannot delete benchmark ${bmId}: referenced by ${referencing.length} survey record(s) (${referencing
        .slice(0, 3)
        .map((r) => r.id)
        .join(", ")}). Reassign those surveys first.`;
      showToast(msg, "warning");
      return { ok: false, error: msg };
    }
    setBenchmarks((prev) => prev.filter((b) => b.id !== bmId));
    logSurveyActivity(`Benchmark ${bmId} removed`);
    showToast(`Benchmark ${bmId} deleted.`, "warning");
    return { ok: true };
  };

  // Elevation Difference Calculation
  const saveElevationCalculation = (payload) => {
    const rlA = Number(payload.pointARl);
    const rlB = Number(payload.pointBRl);
    const diff = Number((rlB - rlA).toFixed(3));
    const trend = diff > 0 ? "Rise" : diff < 0 ? "Fall" : "Level";
    const entry = {
      id: `elev-${Date.now()}`,
      projectId: payload.projectId || selectedProjectId,
      pointALabel: payload.pointALabel?.trim() || "Point A",
      pointARl: rlA,
      pointBLabel: payload.pointBLabel?.trim() || "Point B",
      pointBRl: rlB,
      difference: diff,
      trend,
      savedAt: new Date().toLocaleString([], {
        day: "2-digit",
        month: "short",
        hour: "2-digit",
        minute: "2-digit",
      }),
      remarks: payload.remarks?.trim() || "",
    };
    setElevationCalculations((prev) => [entry, ...prev]);
    logSurveyActivity(
      `Elevation ΔRL saved: ${diff >= 0 ? "+" : ""}${diff.toFixed(2)} m (${trend})`
    );
    showToast(`Elevation difference (${diff >= 0 ? "+" : ""}${diff.toFixed(2)} m ${trend}) saved.`);
    return entry;
  };

  const deleteElevationCalculation = (calcId) => {
    setElevationCalculations((prev) => prev.filter((c) => c.id !== calcId));
    logSurveyActivity("Saved elevation calculation removed");
    showToast("Elevation calculation removed.", "warning");
  };

  // Material Management Derived KPIs & Live Alerts
  const materialKpis = useMemo(() => {
    let inStockCount = 0;
    let lowStockCount = 0;
    let criticalStockCount = 0;
    let outOfStockCount = 0;
    let totalInventoryValue = 0;

    materials.forEach((m) => {
      const st = getMaterialStockStatus(m);
      if (st.level === 0) inStockCount += 1;
      else if (st.level === 3) outOfStockCount += 1;
      else {
        lowStockCount += 1;
        if (st.level === 2) criticalStockCount += 1;
      }
      totalInventoryValue += getMaterialTotalValue(m);
    });

    const openPoCount = purchaseOrders.filter(
      (po) => po.status !== "Completed" && po.status !== "Cancelled"
    ).length;

    const totalConsumedCount = materialUsageLogs
      .filter((u) => u.type === "Consumed")
      .reduce((sum, u) => sum + Number(u.quantity || 0), 0);
    const totalWastedCount = materialUsageLogs
      .filter((u) => u.type === "Wasted")
      .reduce((sum, u) => sum + Number(u.quantity || 0), 0);

    return {
      totalMaterials: materials.length,
      inStockCount,
      lowStockCount,
      criticalStockCount,
      outOfStockCount,
      totalInventoryValue: Number(totalInventoryValue.toFixed(2)),
      openPoCount,
      totalConsumedCount: Number(totalConsumedCount.toFixed(2)),
      totalWastedCount: Number(totalWastedCount.toFixed(2)),
    };
  }, [materials, purchaseOrders, materialUsageLogs]);

  const syncMaterialAlert = (mat) => {
    if (!mat) return;
    const st = getMaterialStockStatus(mat);
    const alertId = mat.id === "MAT-101" ? "al-1" : `al-mat-${mat.id}`;

    setAlerts((prev) => {
      const idx = prev.findIndex((a) => a.id === alertId || a.materialId === mat.id);
      if (st.level === 0) {
        if (idx === -1) return prev;
        return prev.map((a, i) =>
          i === idx
            ? {
                ...a,
                resolved: true,
                severity: "success",
                actionLabel: "Resolved",
                description: `${mat.stock} ${mat.unit} available (restocked above min ${mat.minThreshold} ${mat.unit})`,
              }
            : a
        );
      }

      const nextAlert = {
        id: idx !== -1 ? prev[idx].id : alertId,
        materialId: mat.id,
        type: st.level === 3 ? "Out of Stock" : "Low Material Stock",
        title:
          st.level === 3
            ? `${mat.name} is out of stock`
            : `${mat.name} is ${st.label.toLowerCase()}`,
        description: `${mat.stock} ${mat.unit} available • Minimum: ${mat.minThreshold} ${mat.unit}`,
        severity: st.level >= 2 ? "critical" : "warning",
        actionLabel: "Resolve",
        actionType: "material",
        resolved: false,
      };

      if (idx !== -1) {
        return prev.map((a, i) => (i === idx ? nextAlert : a));
      }
      return [nextAlert, ...prev];
    });
  };

  const appendMaterialActivity = (title, detail, actor = user.name) => {
    setRecentActivities((prev) => [
      {
        id: `rec-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
        module: "Material Management",
        title,
        detail,
        time: "Just now",
        user: actor,
        tone: "blue",
      },
      ...prev.slice(0, 29),
    ]);
  };

  // Module 1: Material Inventory CRUD
  const addMaterialItem = (payload) => {
    const existingIds = new Set(materials.map((m) => m.id.toUpperCase()));
    let nextNum = materials.length + 101;
    while (existingIds.has(`MAT-${nextNum}`)) nextNum += 1;
    const requestedId = payload.id?.trim().toUpperCase();
    if (requestedId && existingIds.has(requestedId)) {
      return { ok: false, error: `Material ID "${requestedId}" already exists.` };
    }
    const id = requestedId || `MAT-${nextNum}`;

    const proj = projects.find((p) => p.id === payload.projectId) || selectedProject;
    const targetProjId = proj?.id || selectedProjectId;
    const cleanName = (payload.name || "").trim();
    if (!cleanName) {
      return { ok: false, error: "Material name is required." };
    }
    const duplicateName = materials.find(
      (m) => m.name.trim().toLowerCase() === cleanName.toLowerCase() && m.projectId === targetProjId
    );
    if (duplicateName) {
      return {
        ok: false,
        error: `"${cleanName}" already exists in ${proj?.name || "this project"} (${duplicateName.id}). Update its stock instead.`,
      };
    }

    const sup = suppliers.find((s) => s.id === payload.supplierId);
    const todayStr = getLocalDateStr();

    const newMat = {
      id,
      name: cleanName,
      category: payload.category || "Other Construction Materials",
      description: payload.description?.trim() || "",
      unit: payload.unit || "Bags",
      stock: Math.max(0, Number(Number(payload.stock || 0).toFixed(2))),
      minThreshold: Math.max(0, Number(Number(payload.minThreshold || 0).toFixed(2))),
      maxCapacity: Math.max(1, Number(Number(payload.maxCapacity || 100).toFixed(2))),
      unitPrice: Math.max(0, Number(Number(payload.unitPrice || 0).toFixed(2))),
      supplierId: sup?.id || payload.supplierId || "",
      supplier: sup?.companyName || payload.supplier?.trim() || "Site Yard",
      storageLocation: payload.storageLocation?.trim() || "Main Site Yard",
      projectId: targetProjId,
      projectName: proj?.name || "ABC Residential Building",
      lastUpdated: todayStr,
    };

    setMaterials((prev) => [newMat, ...prev]);
    syncMaterialAlert(newMat);
    appendMaterialActivity(
      "New material added",
      `${newMat.name} (${newMat.stock} ${newMat.unit}) added for ${newMat.projectName}`
    );
    showToast(`Material "${newMat.name}" (${newMat.id}) added to inventory.`);
    return { ok: true, material: newMat };
  };

  const updateMaterialItem = (materialId, patch) => {
    const existing = materials.find((m) => m.id === materialId);
    if (!existing) return { ok: false, error: "Material item not found." };

    const proj = projects.find((p) => p.id === patch.projectId);
    const sup = suppliers.find((s) => s.id === patch.supplierId);
    const todayStr = getLocalDateStr();
    const updatedMat = {
      ...existing,
      ...patch,
      name: patch.name !== undefined ? patch.name.trim() : existing.name,
      description:
        patch.description !== undefined ? patch.description.trim() : existing.description,
      storageLocation:
        patch.storageLocation !== undefined
          ? patch.storageLocation.trim()
          : existing.storageLocation,
      stock:
        patch.stock !== undefined
          ? Math.max(0, Number(Number(patch.stock).toFixed(2)))
          : existing.stock,
      minThreshold:
        patch.minThreshold !== undefined
          ? Math.max(0, Number(Number(patch.minThreshold).toFixed(2)))
          : existing.minThreshold,
      maxCapacity:
        patch.maxCapacity !== undefined
          ? Math.max(1, Number(Number(patch.maxCapacity).toFixed(2)))
          : existing.maxCapacity,
      unitPrice:
        patch.unitPrice !== undefined
          ? Math.max(0, Number(Number(patch.unitPrice).toFixed(2)))
          : existing.unitPrice,
      projectId: proj?.id || patch.projectId || existing.projectId,
      projectName: proj?.name || existing.projectName,
      supplierId: sup?.id || patch.supplierId || existing.supplierId,
      supplier: sup?.companyName || patch.supplier || existing.supplier,
      lastUpdated: todayStr,
    };

    setMaterials((prev) => prev.map((m) => (m.id === materialId ? updatedMat : m)));
    syncMaterialAlert(updatedMat);
    appendMaterialActivity(
      "Material record updated",
      `${updatedMat.name} (${updatedMat.stock} ${updatedMat.unit}) updated`
    );
    showToast(`Material "${updatedMat.name}" updated.`);
    return { ok: true, material: updatedMat };
  };

  const deleteMaterialItem = (materialId) => {
    const target = materials.find((m) => m.id === materialId);
    if (!target) return { ok: false, error: "Material not found." };
    const openPos = purchaseOrders.filter(
      (po) =>
        po.materialId === materialId &&
        po.status !== "Completed" &&
        po.status !== "Cancelled"
    );
    if (openPos.length > 0) {
      const msg = `Cannot delete "${target.name}" while open Purchase Order(s) (${openPos
        .map((p) => p.id)
        .join(", ")}) exist.`;
      showToast(msg, "error");
      return { ok: false, error: msg };
    }
    setMaterials((prev) => prev.filter((m) => m.id !== materialId));
    setAlerts((prev) => prev.filter((a) => a.materialId !== materialId));
    appendMaterialActivity(
      "Material removed",
      `${target.name} (${target.id}) removed from active inventory (historical transactions preserved)`
    );
    showToast(`Material "${target.name}" removed.`, "warning");
    return { ok: true };
  };

  // Module 2: Stock Inward, Outward & Material Returns
  const generateTxnId = (prefix) => {
    const existing = new Set(materialTransactions.map((t) => t.id));
    let num = materialTransactions.length + 1001;
    while (existing.has(`${prefix}-${num}`)) num += 1;
    return `${prefix}-${num}`;
  };

  const recordStockInward = (payload) => {
    const qty = Number(payload.quantity);
    if (!Number.isFinite(qty) || qty <= 0) {
      return { ok: false, error: "Received quantity must be greater than zero." };
    }
    const mat = materials.find((m) => m.id === payload.materialId);
    if (!mat) {
      return { ok: false, error: "Selected material was not found." };
    }

    // If a Purchase Order number is entered directly via Stock Inward (and not already inside receivePurchaseOrderMaterial),
    // synchronize with that PO so PO receiving never creates duplicate stock entries.
    const poRef = payload.poNumber?.trim();
    const matchedPo =
      poRef && !payload._fromPoReceipt
        ? purchaseOrders.find((p) => p.id.toUpperCase() === poRef.toUpperCase())
        : null;

    if (matchedPo) {
      if (matchedPo.materialId !== mat.id) {
        return {
          ok: false,
          error: `Purchase Order ${matchedPo.id} is for ${matchedPo.materialName}, not ${mat.name}.`,
        };
      }
      if (matchedPo.status === "Cancelled" || matchedPo.status === "Completed") {
        return {
          ok: false,
          error: `Purchase Order ${matchedPo.id} is already ${matchedPo.status} and cannot receive additional stock.`,
        };
      }
      const remaining = Math.max(0, Number((matchedPo.orderedQty - matchedPo.receivedQty).toFixed(2)));
      if (qty > remaining + 0.001) {
        return {
          ok: false,
          error: `Cannot receive ${qty} ${matchedPo.unit} against ${matchedPo.id}; only ${remaining} ${matchedPo.unit} pending.`,
        };
      }
    }

    const unitPrice = Number.isFinite(Number(payload.unitPrice))
      ? Math.max(0, Number(payload.unitPrice))
      : mat.unitPrice || 0;
    const totalAmount = Number((qty * unitPrice).toFixed(2));
    const proj = projects.find((p) => p.id === (payload.projectId || mat.projectId)) || selectedProject;
    const sup = suppliers.find((s) => s.id === payload.supplierId);
    const supplierName = sup?.companyName || payload.supplier?.trim() || mat.supplier;
    const dateStr = payload.deliveryDate || getLocalDateStr();
    const invoiceNumber = payload.invoiceNumber?.trim() || "N/A";
    const normInvoice = invoiceNumber.toUpperCase();
    if (!payload.allowDuplicate && normInvoice !== "N/A") {
      const dupInv = materialTransactions.find(
        (t) =>
          t.type === "Inward" &&
          t.materialId === mat.id &&
          t.date === dateStr &&
          String(t.invoiceNumber || "").trim().toUpperCase() === normInvoice &&
          Math.abs(Number(t.quantity) - Number(qty.toFixed(2))) < 0.001
      );
      if (dupInv) {
        return {
          ok: false,
          duplicate: true,
          error: `Duplicate stock inward blocked: invoice "${invoiceNumber}" for ${mat.name} (${qty} ${mat.unit}) on ${dateStr} already recorded (${dupInv.id}).`,
        };
      }
    }

    const updatedMat = {
      ...mat,
      stock: Number((mat.stock + qty).toFixed(2)),
      unitPrice: unitPrice > 0 ? unitPrice : mat.unitPrice,
      lastUpdated: dateStr,
    };

    setMaterials((prev) => prev.map((m) => (m.id === mat.id ? updatedMat : m)));
    syncMaterialAlert(updatedMat);

    if (matchedPo) {
      const newReceived = Number((matchedPo.receivedQty + qty).toFixed(2));
      const nextStatus = newReceived >= matchedPo.orderedQty ? "Completed" : "Partially Received";
      setPurchaseOrders((prev) =>
        prev.map((p) =>
          p.id === matchedPo.id ? { ...p, receivedQty: newReceived, status: nextStatus } : p
        )
      );
    }

    const txn = {
      id: generateTxnId("TXN-IN"),
      type: "Inward",
      materialId: mat.id,
      materialName: mat.name,
      category: mat.category,
      unit: mat.unit,
      projectId: proj?.id || mat.projectId,
      projectName: proj?.name || mat.projectName,
      quantity: Number(qty.toFixed(2)),
      unitPrice,
      totalAmount,
      supplierId: sup?.id || mat.supplierId,
      supplier: supplierName,
      poNumber: matchedPo?.id || poRef || "Direct Purchase",
      invoiceNumber: payload.invoiceNumber?.trim() || "N/A",
      receivedBy: payload.receivedBy?.trim() || user.name,
      date: dateStr,
      timestamp: new Date().toISOString(),
      remarks: payload.remarks?.trim() || "Stock inward received at site yard.",
    };

    setMaterialTransactions((prev) => [txn, ...prev]);
    appendMaterialActivity(
      "Material Received",
      `${mat.name} (+${qty} ${mat.unit}) from ${supplierName}`,
      txn.receivedBy
    );
    showToast(`Inward recorded: +${qty} ${mat.unit} ${mat.name} (${txn.id}).`);
    return { ok: true, transaction: txn };
  };

  const recordStockOutward = (payload) => {
    const qty = Number(payload.quantity);
    if (!Number.isFinite(qty) || qty <= 0) {
      return { ok: false, error: "Issue quantity must be greater than zero." };
    }
    const mat = materials.find((m) => m.id === payload.materialId);
    if (!mat) {
      return { ok: false, error: "Selected material was not found." };
    }
    if (qty > mat.stock) {
      return {
        ok: false,
        error: `Cannot issue ${qty} ${mat.unit}. Only ${mat.stock} ${mat.unit} available in stock.`,
      };
    }

    const proj = projects.find((p) => p.id === (payload.projectId || mat.projectId)) || selectedProject;
    const dateStr = payload.issueDate || getLocalDateStr();
    const issuedToStr = payload.issuedTo?.trim() || "Site Crew";
    const purposeStr = payload.purpose?.trim() || "Construction Work";
    const nowMs = Date.now();
    if (!payload.allowDuplicate) {
      const recentDup = materialTransactions.find(
        (t) =>
          t.type === "Outward" &&
          t.materialId === mat.id &&
          t.date === dateStr &&
          t.issuedTo === issuedToStr &&
          t.purpose === purposeStr &&
          Math.abs(Number(t.quantity) - Number(qty.toFixed(2))) < 0.001 &&
          t.timestamp &&
          nowMs - Date.parse(t.timestamp) < 4000
      );
      if (recentDup) {
        return {
          ok: false,
          duplicate: true,
          error: `Duplicate outward issue prevented (${recentDup.id}). Wait a moment before repeating an identical entry.`,
        };
      }
    }

    const updatedMat = {
      ...mat,
      stock: Math.max(0, Number((mat.stock - qty).toFixed(2))),
      lastUpdated: dateStr,
    };

    setMaterials((prev) => prev.map((m) => (m.id === mat.id ? updatedMat : m)));
    syncMaterialAlert(updatedMat);

    const txn = {
      id: generateTxnId("TXN-OUT"),
      type: "Outward",
      materialId: mat.id,
      materialName: mat.name,
      category: mat.category,
      unit: mat.unit,
      projectId: proj?.id || mat.projectId,
      projectName: proj?.name || mat.projectName,
      quantity: Number(qty.toFixed(2)),
      issuedTo: payload.issuedTo?.trim() || "Site Crew",
      responsibleEngineer: payload.responsibleEngineer?.trim() || user.name,
      purpose: payload.purpose?.trim() || "Construction Work",
      date: dateStr,
      timestamp: new Date().toISOString(),
      remarks: payload.remarks?.trim() || "Material issued to construction site.",
    };

    setMaterialTransactions((prev) => [txn, ...prev]);
    appendMaterialActivity(
      "Material Issued",
      `${mat.name} (-${qty} ${mat.unit}) issued to ${txn.issuedTo}`,
      txn.responsibleEngineer
    );
    showToast(`Outward recorded: -${qty} ${mat.unit} ${mat.name} (${txn.id}).`);
    return { ok: true, transaction: txn };
  };

  const recordMaterialReturn = (payload) => {
    const qty = Number(payload.quantity);
    if (!Number.isFinite(qty) || qty <= 0) {
      return { ok: false, error: "Returned quantity must be greater than zero." };
    }
    const mat = materials.find((m) => m.id === payload.materialId);
    if (!mat) {
      return { ok: false, error: "Selected material was not found." };
    }

    const totalIssued = materialTransactions
      .filter((t) => t.materialId === mat.id && t.type === "Outward")
      .reduce((s, t) => s + Number(t.quantity || 0), 0);
    const totalReturned = materialTransactions
      .filter((t) => t.materialId === mat.id && t.type === "Return")
      .reduce((s, t) => s + Number(t.quantity || 0), 0);

    if (totalIssued > 0 && qty > Math.max(0, totalIssued - totalReturned) + 0.001) {
      const returnable = Math.max(0, Number((totalIssued - totalReturned).toFixed(2)));
      return {
        ok: false,
        error: `Return quantity exceeds issued balance (${returnable} ${mat.unit} net issued).`,
      };
    }

    const proj = projects.find((p) => p.id === (payload.projectId || mat.projectId)) || selectedProject;
    const dateStr = payload.returnDate || getLocalDateStr();

    const updatedMat = {
      ...mat,
      stock: Number((mat.stock + qty).toFixed(2)),
      lastUpdated: dateStr,
    };

    setMaterials((prev) => prev.map((m) => (m.id === mat.id ? updatedMat : m)));
    syncMaterialAlert(updatedMat);

    const txn = {
      id: generateTxnId("TXN-RET"),
      type: "Return",
      materialId: mat.id,
      materialName: mat.name,
      category: mat.category,
      unit: mat.unit,
      projectId: proj?.id || mat.projectId,
      projectName: proj?.name || mat.projectName,
      quantity: Number(qty.toFixed(2)),
      returnedBy: payload.returnedBy?.trim() || user.name,
      returnCondition: payload.returnCondition || "Good / Reusable",
      date: dateStr,
      timestamp: new Date().toISOString(),
      remarks: payload.remarks?.trim() || "Unused site material returned to inventory.",
    };

    setMaterialTransactions((prev) => [txn, ...prev]);
    appendMaterialActivity(
      "Material Returned",
      `${mat.name} (+${qty} ${mat.unit}) returned by ${txn.returnedBy}`,
      txn.returnedBy
    );
    showToast(`Return recorded: +${qty} ${mat.unit} ${mat.name} (${txn.id}).`);
    return { ok: true, transaction: txn };
  };

  // Backward-compatible Dashboard Quick Action wrapper
  const addOrUpdateMaterial = (payload) => {
    return recordStockInward({
      materialId: payload.materialId,
      quantity: payload.quantity,
      supplier: payload.supplier,
      invoiceNumber: payload.invoiceNumber || "CHALLAN-QUICK",
      receivedBy: user.name,
      remarks: "Restocked via Dashboard Quick Actions",
    });
  };

  // Module 4: Purchase Orders & Suppliers
  const createPurchaseOrder = (payload) => {
    const existingIds = new Set(purchaseOrders.map((p) => p.id));
    let num = purchaseOrders.length + 101;
    while (existingIds.has(`PO-2026-${num}`)) num += 1;

    const mat = materials.find((m) => m.id === payload.materialId);
    const sup = suppliers.find((s) => s.id === payload.supplierId);
    const proj = projects.find((p) => p.id === (payload.projectId || mat?.projectId)) || selectedProject;
    const orderedQty = Number(payload.orderedQty);
    const unitPrice = Number(payload.unitPrice ?? mat?.unitPrice ?? 0);

    const newPo = {
      id: `PO-2026-${num}`,
      materialId: mat?.id || payload.materialId,
      materialName: mat?.name || payload.materialName,
      unit: mat?.unit || payload.unit || "Nos",
      supplierId: sup?.id || payload.supplierId || "",
      supplier: sup?.companyName || payload.supplier || mat?.supplier || "Supplier",
      projectId: proj?.id || selectedProjectId,
      projectName: proj?.name || "ABC Residential Building",
      orderedQty: Number(orderedQty.toFixed(2)),
      receivedQty: 0,
      unitPrice: Number(unitPrice.toFixed(2)),
      totalAmount: Number((orderedQty * unitPrice).toFixed(2)),
      expectedDate: payload.expectedDate || getLocalDateStr(),
      createdDate: getLocalDateStr(),
      status: payload.status || "Pending",
      notes: payload.notes?.trim() || "",
    };

    setPurchaseOrders((prev) => [newPo, ...prev]);
    appendMaterialActivity(
      "Purchase order created",
      `${newPo.id} for ${newPo.orderedQty} ${newPo.unit} ${newPo.materialName} (${newPo.status})`
    );
    showToast(`Purchase Order ${newPo.id} created (stock unchanged until receipt).`);
    return newPo;
  };

  const updatePurchaseOrder = (poId, patch) => {
    const existingPo = purchaseOrders.find((po) => po.id === poId);
    if (!existingPo) return { ok: false, error: "Purchase Order not found." };

    const orderedQty =
      patch.orderedQty !== undefined ? Number(patch.orderedQty) : existingPo.orderedQty;
    if (!Number.isFinite(orderedQty) || orderedQty <= 0) {
      return { ok: false, error: "Ordered quantity must be greater than zero." };
    }
    if (orderedQty < existingPo.receivedQty - 0.001) {
      return {
        ok: false,
        error: `Ordered quantity (${orderedQty}) cannot be less than already received quantity (${existingPo.receivedQty}).`,
      };
    }

    const mat = patch.materialId ? materials.find((m) => m.id === patch.materialId) : null;
    const sup = patch.supplierId ? suppliers.find((s) => s.id === patch.supplierId) : null;
    const proj = patch.projectId ? projects.find((p) => p.id === patch.projectId) : null;

    setPurchaseOrders((prev) =>
      prev.map((po) => {
        if (po.id !== poId) return po;
        const unitPrice = patch.unitPrice !== undefined ? Number(patch.unitPrice) : po.unitPrice;
        let nextStatus = patch.status || po.status;
        if (po.receivedQty > 0 && nextStatus !== "Cancelled") {
          nextStatus = po.receivedQty >= orderedQty ? "Completed" : "Partially Received";
        }
        return {
          ...po,
          ...patch,
          materialId: mat?.id || po.materialId,
          materialName: mat?.name || po.materialName,
          unit: mat?.unit || po.unit,
          supplierId: sup?.id || po.supplierId,
          supplier: sup?.companyName || po.supplier,
          projectId: proj?.id || po.projectId,
          projectName: proj?.name || po.projectName,
          orderedQty: Number(orderedQty.toFixed(2)),
          unitPrice,
          status: nextStatus,
          totalAmount: Number((orderedQty * unitPrice).toFixed(2)),
        };
      })
    );
    showToast(`Purchase Order ${poId} updated.`);
    return { ok: true };
  };

  const receivePurchaseOrderMaterial = (poId, receiptPayload) => {
    const po = purchaseOrders.find((p) => p.id === poId);
    if (!po) return { ok: false, error: "Purchase Order not found." };
    if (po.status === "Cancelled" || po.status === "Completed") {
      return { ok: false, error: `Cannot receive items for a ${po.status} Purchase Order.` };
    }
    const qty = Number(receiptPayload.receivedQty);
    const remaining = Math.max(0, Number((po.orderedQty - po.receivedQty).toFixed(2)));
    if (!Number.isFinite(qty) || qty <= 0) {
      return { ok: false, error: "Received quantity must be greater than zero." };
    }
    if (qty > remaining + 0.001) {
      return {
        ok: false,
        error: `Cannot receive ${qty} ${po.unit}; only ${remaining} ${po.unit} pending on ${po.id}.`,
      };
    }

    const inwardRes = recordStockInward({
      materialId: po.materialId,
      supplierId: po.supplierId,
      supplier: po.supplier,
      poNumber: po.id,
      _fromPoReceipt: true,
      invoiceNumber: receiptPayload.invoiceNumber,
      quantity: qty,
      unitPrice: receiptPayload.unitPrice ?? po.unitPrice,
      deliveryDate: receiptPayload.deliveryDate,
      receivedBy: receiptPayload.receivedBy,
      projectId: po.projectId,
      remarks: receiptPayload.remarks || `Material receipt against ${po.id}`,
    });

    if (!inwardRes.ok) return inwardRes;

    const newReceived = Number((po.receivedQty + qty).toFixed(2));
    const nextStatus = newReceived >= po.orderedQty ? "Completed" : "Partially Received";

    setPurchaseOrders((prev) =>
      prev.map((p) =>
        p.id === poId ? { ...p, receivedQty: newReceived, status: nextStatus } : p
      )
    );
    return { ok: true, status: nextStatus };
  };

  const addSupplier = (payload) => {
    const existingIds = new Set(suppliers.map((s) => s.id));
    let num = suppliers.length + 101;
    while (existingIds.has(`SUP-${num}`)) num += 1;

    const newSup = {
      id: `SUP-${num}`,
      name: payload.name.trim(),
      companyName: payload.companyName.trim(),
      phone: payload.phone.trim(),
      email: payload.email.trim(),
      address: payload.address.trim(),
      categories: Array.isArray(payload.categories) ? payload.categories : [],
      status: payload.status || "Active",
    };
    setSuppliers((prev) => [newSup, ...prev]);
    appendMaterialActivity("Supplier added", `${newSup.companyName} (${newSup.name}) registered`);
    showToast(`Supplier "${newSup.companyName}" added.`);
    return newSup;
  };

  const updateSupplier = (supplierId, patch) => {
    setSuppliers((prev) =>
      prev.map((s) =>
        s.id === supplierId
          ? {
              ...s,
              ...patch,
              name: patch.name !== undefined ? patch.name.trim() : s.name,
              companyName:
                patch.companyName !== undefined ? patch.companyName.trim() : s.companyName,
            }
          : s
      )
    );
    showToast("Supplier profile updated.");
  };

  const deleteSupplier = (supplierId) => {
    const target = suppliers.find((s) => s.id === supplierId);
    if (!target) return { ok: false, error: "Supplier not found." };
    const activePos = purchaseOrders.filter(
      (po) =>
        po.supplierId === supplierId &&
        po.status !== "Completed" &&
        po.status !== "Cancelled"
    );
    if (activePos.length > 0) {
      const msg = `Cannot delete supplier "${target.companyName}" with open Purchase Order(s): ${activePos
        .map((p) => p.id)
        .join(", ")}.`;
      showToast(msg, "error");
      return { ok: false, error: msg };
    }
    setSuppliers((prev) => prev.filter((s) => s.id !== supplierId));
    showToast(`Supplier "${target.companyName}" deleted.`, "warning");
    return { ok: true };
  };

  // Module 5: Usage & Wastage Tracking
  const recordMaterialUsageOrWastage = (payload) => {
    const qty = Number(payload.quantity);
    if (!Number.isFinite(qty) || qty <= 0) {
      return { ok: false, error: "Quantity must be greater than zero." };
    }
    const mat = materials.find((m) => m.id === payload.materialId);
    if (!mat) return { ok: false, error: "Material not found." };

    const proj = projects.find((p) => p.id === (payload.projectId || mat.projectId)) || selectedProject;
    const existingIds = new Set(materialUsageLogs.map((u) => u.id));
    let num = materialUsageLogs.length + 101;
    while (existingIds.has(`USG-${num}`)) num += 1;

    const entry = {
      id: `USG-${num}`,
      type: payload.type === "Wasted" ? "Wasted" : "Consumed",
      materialId: mat.id,
      materialName: mat.name,
      unit: mat.unit,
      projectId: proj?.id || mat.projectId,
      projectName: proj?.name || mat.projectName,
      quantity: Number(qty.toFixed(2)),
      date: payload.date || getLocalDateStr(),
      activity: payload.activity || "General Site Work",
      recordedBy: payload.recordedBy?.trim() || user.name,
      reason: payload.reason?.trim() || (payload.type === "Wasted" ? "Handling/cut loss" : "Site execution"),
    };

    setMaterialUsageLogs((prev) => [entry, ...prev]);
    appendMaterialActivity(
      entry.type === "Wasted" ? "Waste Recorded" : "Consumption Recorded",
      `${mat.name} (${qty} ${mat.unit}) for ${entry.activity} (${proj?.name || ""})`,
      entry.recordedBy
    );
    showToast(
      `${entry.type === "Wasted" ? "Wastage" : "Consumption"} logged: ${qty} ${mat.unit} ${mat.name}.`
    );
    return { ok: true, entry };
  };

  // Module 6: Material Planner
  const addMaterialPlan = (payload) => {
    const existingIds = new Set(materialPlans.map((p) => p.id));
    let num = materialPlans.length + 101;
    while (existingIds.has(`PLN-${num}`)) num += 1;

    const mat = materials.find((m) => m.id === payload.materialId);
    const proj = projects.find((p) => p.id === (payload.projectId || mat?.projectId)) || selectedProject;

    const newPlan = {
      id: `PLN-${num}`,
      projectId: proj?.id || selectedProjectId,
      projectName: proj?.name || "ABC Residential Building",
      activityName: payload.activityName || "Slab Casting",
      plannedDate: payload.plannedDate || getLocalDateStr(),
      materialId: mat?.id || payload.materialId,
      materialName: mat?.name || "",
      requiredQty: Math.max(0.1, Number(Number(payload.requiredQty).toFixed(2))),
      unit: mat?.unit || payload.unit || "Nos",
      remarks: payload.remarks?.trim() || "",
    };

    setMaterialPlans((prev) => [newPlan, ...prev]);
    appendMaterialActivity(
      "Material plan added",
      `${newPlan.activityName}: ${newPlan.requiredQty} ${newPlan.unit} ${newPlan.materialName}`
    );
    showToast(`Material plan ${newPlan.id} added for ${newPlan.activityName}.`);
    return newPlan;
  };

  const updateMaterialPlan = (planId, patch) => {
    const mat = patch.materialId ? materials.find((m) => m.id === patch.materialId) : null;
    const proj = patch.projectId ? projects.find((p) => p.id === patch.projectId) : null;

    setMaterialPlans((prev) =>
      prev.map((pl) =>
        pl.id === planId
          ? {
              ...pl,
              ...patch,
              materialId: mat?.id || pl.materialId,
              materialName: mat?.name || pl.materialName,
              unit: mat?.unit || pl.unit,
              projectId: proj?.id || pl.projectId,
              projectName: proj?.name || pl.projectName,
              requiredQty:
                patch.requiredQty !== undefined
                  ? Math.max(0.1, Number(Number(patch.requiredQty).toFixed(2)))
                  : pl.requiredQty,
            }
          : pl
      )
    );
    showToast(`Material plan ${planId} updated.`);
  };

  const deleteMaterialPlan = (planId) => {
    setMaterialPlans((prev) => prev.filter((p) => p.id !== planId));
    showToast(`Material plan ${planId} removed.`, "warning");
  };

  const appendWorkerActivity = (title, detail, actor = user.name) => {
    setRecentActivities((prev) => [
      {
        id: `rec-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
        module: "Worker Management",
        title,
        detail,
        time: "Just now",
        user: actor,
        tone: "purple",
      },
      ...prev.slice(0, 29),
    ]);
  };

  const syncWorkforceAttendanceAlert = (nextWorkers, nextAttendance) => {
    const todayStr = getLocalDateStr();
    const summary = computeAttendanceSummary(nextWorkers, nextAttendance, todayStr);
    const away = summary.absent + summary.onLeave;
    setAlerts((prev) =>
      prev.map((a) => {
        if (a.id !== "al-5") return a;
        if (away === 0 && summary.attendancePct >= 90) {
          return {
            ...a,
            resolved: true,
            severity: "success",
            actionLabel: "Resolved",
            title: `Full attendance logged (${summary.attendancePct}%)`,
            description: `${summary.presentTotal}/${summary.totalWorkers} workers present today`,
          };
        }
        return {
          ...a,
          resolved: false,
          severity: summary.attendancePct < 75 ? "critical" : "warning",
          actionLabel: "View",
          title: `${away} worker${away === 1 ? "" : "s"} absent / on leave today`,
          description: `${summary.presentTotal}/${summary.totalWorkers} on site (${summary.attendancePct}% attendance)`,
        };
      })
    );
  };

  // Worker Management CRUD
  const addWorker = (payload) => {
    const existingIds = new Set(workers.map((w) => w.id.toUpperCase()));
    let num = workers.length + 1;
    while (existingIds.has(`W-${String(num).padStart(3, "0")}`)) num += 1;
    const requestedId = payload.id?.trim().toUpperCase();
    if (requestedId && existingIds.has(requestedId)) {
      return { ok: false, error: `Worker ID "${requestedId}" already exists.` };
    }
    const id = requestedId || `W-${String(num).padStart(3, "0")}`;

    const cleanName = (payload.fullName || "").trim();
    const cleanMobile = (payload.mobile || "").trim();
    const mobileDigits = cleanMobile.replace(/\D/g, "").slice(-10);
    if (!cleanName || cleanName.length < 2) {
      return { ok: false, error: "Worker full name is required." };
    }
    if (mobileDigits.length < 10) {
      return { ok: false, error: "Please enter a valid 10-digit mobile number." };
    }
    const duplicateWorker = workers.find((w) => {
      const wDigits = String(w.mobile || "").replace(/\D/g, "").slice(-10);
      return wDigits && wDigits === mobileDigits;
    });
    if (duplicateWorker) {
      return {
        ok: false,
        error: `A worker with mobile ${cleanMobile} already exists (${duplicateWorker.fullName} · ${duplicateWorker.id}).`,
      };
    }

    const proj = projects.find((p) => p.id === payload.projectId) || selectedProject;
    const newWorker = {
      id,
      fullName: cleanName,
      photoUrl: payload.photoUrl?.trim() || "",
      mobile: cleanMobile,
      email: payload.email?.trim() || "",
      role: payload.role || "Mason",
      skillCategory: payload.skillCategory || "Skilled",
      employmentType: payload.employmentType || "Full-Time",
      projectId: proj?.id || selectedProjectId,
      projectName: proj?.name || "ABC Residential Building",
      joiningDate: payload.joiningDate || getLocalDateStr(),
      dailyWage: Math.max(0, Number(Number(payload.dailyWage || 0).toFixed(0))),
      availabilityStatus: payload.availabilityStatus || "Available",
      emergencyContact: payload.emergencyContact?.trim() || "",
      address: payload.address?.trim() || "",
    };

    const nextWorkers = [newWorker, ...workers];
    setWorkers(nextWorkers);
    syncWorkforceAttendanceAlert(nextWorkers, attendanceRecords);
    appendWorkerActivity(
      "New worker registered",
      `${newWorker.fullName} (${newWorker.id} • ${newWorker.role}) assigned to ${newWorker.projectName}`
    );
    showToast(`Worker "${newWorker.fullName}" (${newWorker.id}) added.`);
    return { ok: true, worker: newWorker };
  };

  const updateWorker = (workerId, patch) => {
    if (patch.mobile !== undefined) {
      const mobileDigits = String(patch.mobile || "").replace(/\D/g, "").slice(-10);
      if (mobileDigits.length < 10) {
        return { ok: false, error: "Please enter a valid 10-digit mobile number." };
      }
      const duplicateWorker = workers.find((w) => {
        if (w.id === workerId) return false;
        const wDigits = String(w.mobile || "").replace(/\D/g, "").slice(-10);
        return wDigits && wDigits === mobileDigits;
      });
      if (duplicateWorker) {
        return {
          ok: false,
          error: `Mobile number already belongs to ${duplicateWorker.fullName} (${duplicateWorker.id}).`,
        };
      }
    }

    const proj = patch.projectId ? projects.find((p) => p.id === patch.projectId) : null;
    let updatedWorker = null;
    const nextWorkers = workers.map((w) => {
      if (w.id !== workerId) return w;
      updatedWorker = {
        ...w,
        ...patch,
        fullName: patch.fullName !== undefined ? patch.fullName.trim() : w.fullName,
        mobile: patch.mobile !== undefined ? patch.mobile.trim() : w.mobile,
        email: patch.email !== undefined ? patch.email.trim() : w.email,
        emergencyContact:
          patch.emergencyContact !== undefined
            ? patch.emergencyContact.trim()
            : w.emergencyContact,
        address: patch.address !== undefined ? patch.address.trim() : w.address,
        dailyWage:
          patch.dailyWage !== undefined
            ? Math.max(0, Number(Number(patch.dailyWage).toFixed(0)))
            : w.dailyWage,
        projectId: proj?.id || patch.projectId || w.projectId,
        projectName: proj?.name || w.projectName,
      };
      return updatedWorker;
    });

    if (updatedWorker) {
      setWorkers(nextWorkers);
      setWorkAllocations((prev) =>
        prev.map((t) => {
          if (!Array.isArray(t.assignedWorkerIds) || !t.assignedWorkerIds.includes(workerId)) {
            return t;
          }
          const idx = t.assignedWorkerIds.indexOf(workerId);
          const nextNames = [...(t.assignedWorkerNames || [])];
          nextNames[idx] = updatedWorker.fullName;
          return { ...t, assignedWorkerNames: nextNames };
        })
      );
      setMachinery((prev) =>
        prev.map((m) =>
          m.operatorId === workerId ? { ...m, operatorName: updatedWorker.fullName } : m
        )
      );
      setAttendanceRecords((prev) =>
        prev.map((a) =>
          a.workerId === workerId
            ? {
                ...a,
                workerName: updatedWorker.fullName,
                role: updatedWorker.role,
                projectId: updatedWorker.projectId,
                projectName: updatedWorker.projectName,
              }
            : a
        )
      );
      setCuringPours((prev) =>
        prev.map((p) =>
          p.assignedWorkerId === workerId
            ? { ...p, assignedWorkerName: updatedWorker.fullName }
            : p
        )
      );
      syncWorkforceAttendanceAlert(nextWorkers, attendanceRecords);
      appendWorkerActivity(
        "Worker profile updated",
        `${updatedWorker.fullName} (${updatedWorker.id}) updated • Status: ${updatedWorker.availabilityStatus}`
      );
      showToast(`Worker "${updatedWorker.fullName}" updated.`);
      return { ok: true, worker: updatedWorker };
    }
    return { ok: false, error: "Worker not found." };
  };

  const deleteWorker = (workerId) => {
    const target = workers.find((w) => w.id === workerId);
    if (!target) return;
    const nextWorkers = workers.filter((w) => w.id !== workerId);
    setWorkers(nextWorkers);

    // Preserve historical attendance records (do NOT silently destroy audit history)
    setAttendanceRecords((prev) =>
      prev.map((a) =>
        a.workerId === workerId && !String(a.notes || "").includes("[Former Worker]")
          ? { ...a, workerDeleted: true }
          : a
      )
    );

    setMachinery((prev) =>
      prev.map((m) =>
        m.operatorId === workerId ? { ...m, operatorId: "", operatorName: "Unassigned" } : m
      )
    );

    // Preserve Completed work allocations & retain non-completed tasks as unassigned/On Hold
    // instead of silently destroying work history
    setWorkAllocations((prev) =>
      prev.map((t) => {
        if (!Array.isArray(t.assignedWorkerIds) || !t.assignedWorkerIds.includes(workerId)) {
          return t;
        }
        if (t.status === "Completed") {
          const nextNames = (t.assignedWorkerNames || []).map((name, idx) =>
            t.assignedWorkerIds[idx] === workerId && !String(name).includes("(Removed)")
              ? `${name} (Removed)`
              : name
          );
          return { ...t, assignedWorkerNames: nextNames };
        }
        const nextIds = t.assignedWorkerIds.filter((id) => id !== workerId);
        if (nextIds.length > 0) {
          const nextNames = nextIds.map(
            (id) => nextWorkers.find((w) => w.id === id)?.fullName || id
          );
          return { ...t, assignedWorkerIds: nextIds, assignedWorkerNames: nextNames };
        }
        return {
          ...t,
          assignedWorkerIds: [],
          assignedWorkerNames: [`${target.fullName} (Unassigned - Removed)`],
          status: t.status === "In Progress" || t.status === "Assigned" ? "On Hold" : t.status,
        };
      })
    );

    // Preserve historical curing pours / logs while clearing active assignment reference
    setCuringPours((prev) =>
      prev.map((p) =>
        p.assignedWorkerId === workerId && p.status !== "Completed"
          ? { ...p, assignedWorkerId: "", assignedWorkerName: `${target.fullName} (Removed)` }
          : p
      )
    );

    syncWorkforceAttendanceAlert(nextWorkers, attendanceRecords);
    appendWorkerActivity(
      "Worker removed",
      `${target.fullName} (${target.id}) removed from active roster (historical records preserved)`
    );
    showToast(`Worker "${target.fullName}" removed (historical logs preserved).`, "warning");
  };

  // Machinery Management CRUD
  const addMachinery = (payload) => {
    const existingIds = new Set(machinery.map((m) => m.id));
    let num = machinery.length + 1;
    while (existingIds.has(`MCH-${String(num).padStart(3, "0")}`)) num += 1;
    const id = payload.id?.trim().toUpperCase() || `MCH-${String(num).padStart(3, "0")}`;

    const proj = projects.find((p) => p.id === payload.projectId) || selectedProject;
    const op = workers.find((w) => w.id === payload.operatorId);
    const newMachine = {
      id,
      name: payload.name.trim(),
      category: payload.category || "Other",
      registrationNumber: payload.registrationNumber.trim().toUpperCase(),
      projectId: proj?.id || selectedProjectId,
      projectName: proj?.name || "ABC Residential Building",
      operatorId: op?.id || "",
      operatorName: op?.fullName || "Unassigned",
      status: payload.status || "Available",
      purchaseDate: payload.purchaseDate || "",
      lastMaintenanceDate: payload.lastMaintenanceDate || "",
      nextMaintenanceDue: payload.nextMaintenanceDue || "",
      notes: payload.notes?.trim() || "",
    };

    setMachinery((prev) => [newMachine, ...prev]);
    const urg = getMaintenanceUrgency(newMachine);
    if (urg.isDue) {
      setAlerts((prev) => [
        {
          id: `al-mach-${newMachine.id}`,
          type: "Machinery Maintenance",
          title: `${newMachine.name} (${newMachine.id}) maintenance check`,
          description: `${newMachine.projectName} • ${urg.label}`,
          severity: urg.tone === "rose" ? "critical" : "warning",
          actionLabel: "View",
          actionType: "workers",
          resolved: false,
        },
        ...prev,
      ]);
    }
    appendWorkerActivity(
      "Machinery registered",
      `${newMachine.name} (${newMachine.id}) assigned to ${newMachine.projectName}`
    );
    showToast(`Machinery "${newMachine.name}" (${newMachine.id}) added.`);
    return newMachine;
  };

  const updateMachinery = (machineId, patch) => {
    const existing = machinery.find((m) => m.id === machineId);
    if (!existing) return null;
    const proj = patch.projectId ? projects.find((p) => p.id === patch.projectId) : null;
    const op =
      patch.operatorId !== undefined
        ? workers.find((w) => w.id === patch.operatorId)
        : null;
    const updated = {
      ...existing,
      ...patch,
      name: patch.name !== undefined ? patch.name.trim() : existing.name,
      registrationNumber:
        patch.registrationNumber !== undefined
          ? patch.registrationNumber.trim().toUpperCase()
          : existing.registrationNumber,
      notes: patch.notes !== undefined ? patch.notes.trim() : existing.notes,
      projectId: proj?.id || patch.projectId || existing.projectId,
      projectName: proj?.name || existing.projectName,
      operatorId: patch.operatorId !== undefined ? patch.operatorId : existing.operatorId,
      operatorName:
        patch.operatorId !== undefined
          ? op?.fullName || "Unassigned"
          : existing.operatorName,
    };

    setMachinery((prev) => prev.map((m) => (m.id === machineId ? updated : m)));

    const urg = getMaintenanceUrgency(updated);
    setAlerts((prev) => {
      const alertId = `al-mach-${updated.id}`;
      const idx = prev.findIndex((a) => a.id === alertId);
      if (!urg.isDue) {
        if (idx === -1) return prev;
        return prev.map((a, i) =>
          i === idx
            ? { ...a, resolved: true, severity: "success", actionLabel: "Resolved" }
            : a
        );
      }
      const nextAlert = {
        id: alertId,
        type: "Machinery Maintenance",
        title: `${updated.name} (${updated.id}) maintenance check`,
        description: `${updated.projectName} • ${urg.label}`,
        severity: urg.tone === "rose" ? "critical" : "warning",
        actionLabel: "View",
        actionType: "workers",
        resolved: false,
      };
      return idx !== -1
        ? prev.map((a, i) => (i === idx ? nextAlert : a))
        : [nextAlert, ...prev];
    });
    appendWorkerActivity(
      "Machinery updated",
      `${updated.name} (${updated.id}) • Status: ${updated.status}`
    );
    showToast(`Machinery "${updated.name}" updated.`);
    return updated;
  };

  const deleteMachinery = (machineId) => {
    const target = machinery.find((m) => m.id === machineId);
    if (!target) return;
    setMachinery((prev) => prev.filter((m) => m.id !== machineId));
    setAlerts((prev) => prev.filter((a) => a.id !== `al-mach-${machineId}`));
    appendWorkerActivity(
      "Machinery removed",
      `${target.name} (${target.id}) removed from equipment register`
    );
    showToast(`Machinery "${target.name}" removed.`, "warning");
  };

  // Attendance CRUD with Duplicate Entry Prevention (workerId + date unique)
  const markWorkerAttendance = (payload) => {
    const worker = workers.find((w) => w.id === payload.workerId);
    if (!worker) {
      return { ok: false, error: "Selected worker not found." };
    }
    const todayStr = getLocalDateStr();
    const date = payload.date || todayStr;
    if (date > todayStr) {
      return {
        ok: false,
        error: `Cannot mark attendance for a future date (${date}).`,
      };
    }
    const duplicate = attendanceRecords.find(
      (r) => r.workerId === worker.id && r.date === date
    );
    if (duplicate) {
      return {
        ok: false,
        duplicateRecord: duplicate,
        error: `Attendance already recorded for ${worker.fullName} on ${date} (${duplicate.status}). Use Edit Attendance to modify it.`,
      };
    }

    const status = payload.status || "Present";
    const proj = projects.find((p) => p.id === (payload.projectId || worker.projectId));
    const entry = {
      id: `ATT-${date}-${worker.id}`,
      workerId: worker.id,
      workerName: worker.fullName,
      role: worker.role,
      projectId: proj?.id || worker.projectId,
      projectName: proj?.name || worker.projectName,
      date,
      status,
      shift: payload.shift || "Morning",
      checkInTime:
        status === "Present" || status === "Half Day" ? payload.checkInTime || "08:30" : "",
      notes: payload.notes?.trim() || "",
    };

    const nextAttendance = [entry, ...attendanceRecords];
    setAttendanceRecords(nextAttendance);

    // Sync worker availability if marked On Leave / Present for today
    const hasActiveTask = workAllocations.some(
      (t) =>
        (t.status === "Assigned" || t.status === "In Progress") &&
        Array.isArray(t.assignedWorkerIds) &&
        t.assignedWorkerIds.includes(worker.id)
    );
    let nextWorkers = workers;
    if (date === todayStr) {
      if (status === "On Leave" && worker.availabilityStatus !== "On Leave") {
        nextWorkers = workers.map((w) =>
          w.id === worker.id ? { ...w, availabilityStatus: "On Leave" } : w
        );
        setWorkers(nextWorkers);
      } else if (
        (status === "Present" || status === "Half Day") &&
        worker.availabilityStatus === "On Leave"
      ) {
        nextWorkers = workers.map((w) =>
          w.id === worker.id
            ? { ...w, availabilityStatus: hasActiveTask ? "Assigned" : "Available" }
            : w
        );
        setWorkers(nextWorkers);
      }
    }

    syncWorkforceAttendanceAlert(nextWorkers, nextAttendance);
    appendWorkerActivity(
      "Attendance marked",
      `${worker.fullName} (${worker.id}) marked ${status} on ${date}`
    );
    showToast(`${worker.fullName} marked ${status} for ${date}.`);
    return { ok: true, record: entry };
  };

  const updateWorkerAttendanceRecord = (recordId, patch) => {
    const existing = attendanceRecords.find((r) => r.id === recordId);
    if (!existing) {
      return { ok: false, error: "Attendance record not found." };
    }
    const todayStr = getLocalDateStr();
    const nextDate = patch.date || existing.date;
    if (nextDate > todayStr) {
      return {
        ok: false,
        error: `Cannot set attendance for a future date (${nextDate}).`,
      };
    }
    const conflict = attendanceRecords.find(
      (r) => r.id !== recordId && r.workerId === existing.workerId && r.date === nextDate
    );
    if (conflict) {
      return {
        ok: false,
        error: `Duplicate attendance prevented: ${existing.workerName} already has an entry for ${nextDate}.`,
      };
    }

    const nextStatus = patch.status || existing.status;
    const updated = {
      ...existing,
      ...patch,
      date: nextDate,
      status: nextStatus,
      checkInTime:
        nextStatus === "Absent" || nextStatus === "On Leave"
          ? ""
          : patch.checkInTime || existing.checkInTime || "08:30",
      notes: patch.notes !== undefined ? patch.notes.trim() : existing.notes,
    };

    const nextAttendance = attendanceRecords.map((r) => (r.id === recordId ? updated : r));
    setAttendanceRecords(nextAttendance);

    const hasActiveTask = workAllocations.some(
      (t) =>
        (t.status === "Assigned" || t.status === "In Progress") &&
        Array.isArray(t.assignedWorkerIds) &&
        t.assignedWorkerIds.includes(existing.workerId)
    );
    let nextWorkers = workers;
    if (nextDate === todayStr) {
      const worker = workers.find((w) => w.id === existing.workerId);
      if (worker) {
        if (updated.status === "On Leave" && worker.availabilityStatus !== "On Leave") {
          nextWorkers = workers.map((w) =>
            w.id === worker.id ? { ...w, availabilityStatus: "On Leave" } : w
          );
          setWorkers(nextWorkers);
        } else if (
          (updated.status === "Present" || updated.status === "Half Day") &&
          worker.availabilityStatus === "On Leave"
        ) {
          nextWorkers = workers.map((w) =>
            w.id === worker.id
              ? { ...w, availabilityStatus: hasActiveTask ? "Assigned" : "Available" }
              : w
          );
          setWorkers(nextWorkers);
        }
      }
    }

    syncWorkforceAttendanceAlert(nextWorkers, nextAttendance);
    appendWorkerActivity(
      "Attendance updated",
      `${updated.workerName} (${updated.date}) updated to ${updated.status}`
    );
    showToast(`Attendance updated for ${updated.workerName} (${updated.status}).`);
    return { ok: true, record: updated };
  };

  const upsertDailyWorkerAttendance = (workerId, date, status, extra = {}) => {
    const existing = attendanceRecords.find(
      (r) => r.workerId === workerId && r.date === date
    );
    if (existing) {
      return updateWorkerAttendanceRecord(existing.id, { status, ...extra });
    }
    return markWorkerAttendance({ workerId, date, status, ...extra });
  };

  // Work Allocation CRUD
  const addWorkAllocation = (payload) => {
    const todayStr = getLocalDateStr();
    const workerIds = Array.isArray(payload.assignedWorkerIds)
      ? payload.assignedWorkerIds
      : [];
    if (workerIds.length === 0) {
      return { ok: false, error: "Select at least one worker for work allocation." };
    }
    const status = payload.status || "Assigned";
    if (status !== "Completed") {
      const inactive = workerIds
        .map((id) => workers.find((w) => w.id === id))
        .filter((w) => w && w.availabilityStatus === "Inactive");
      if (inactive.length > 0) {
        return {
          ok: false,
          error: `Cannot assign active work to Inactive worker(s): ${inactive.map((w) => w.fullName).join(", ")}.`,
        };
      }
      if (!payload.allowUnavailableOverride) {
        const unavailable = workerIds
          .map((id) => {
            const w = workers.find((item) => item.id === id);
            if (!w) return null;
            const todayAtt = attendanceRecords.find((a) => a.workerId === w.id && a.date === todayStr);
            if (
              w.availabilityStatus === "On Leave" ||
              todayAtt?.status === "On Leave" ||
              todayAtt?.status === "Absent"
            ) {
              return `${w.fullName} (${todayAtt?.status || w.availabilityStatus})`;
            }
            return null;
          })
          .filter(Boolean);
        if (unavailable.length > 0) {
          return {
            ok: false,
            error: `Unavailable worker(s): ${unavailable.join(", ")}. Confirm supervisor override to assign.`,
          };
        }
      }
    }

    const existingIds = new Set(workAllocations.map((t) => t.id));
    let num = workAllocations.length + 101;
    while (existingIds.has(`TSK-${num}`)) num += 1;

    const proj = projects.find((p) => p.id === payload.projectId) || selectedProject;
    const workerNames = workerIds.map(
      (id) => workers.find((w) => w.id === id)?.fullName || id
    );

    const newTask = {
      id: `TSK-${num}`,
      projectId: proj?.id || selectedProjectId,
      projectName: proj?.name || "ABC Residential Building",
      taskName: payload.taskName.trim(),
      description: payload.description?.trim() || "",
      location: payload.location.trim(),
      startDate: payload.startDate || todayStr,
      dueDate: payload.dueDate || todayStr,
      priority: payload.priority || "Medium",
      status,
      assignedWorkerIds: workerIds,
      assignedWorkerNames: workerNames,
      createdAt: todayStr,
    };

    setWorkAllocations((prev) => [newTask, ...prev]);

    // Update Available workers to Assigned when allocated active work
    if (newTask.status === "Assigned" || newTask.status === "In Progress") {
      setWorkers((prev) =>
        prev.map((w) =>
          workerIds.includes(w.id) && w.availabilityStatus === "Available"
            ? { ...w, availabilityStatus: "Assigned" }
            : w
        )
      );
    }

    appendWorkerActivity(
      "Work allocated",
      `${newTask.taskName} (${newTask.location}) assigned to ${workerNames.join(", ")}`
    );
    showToast(`Task "${newTask.taskName}" (${newTask.id}) assigned.`);
    return { ok: true, task: newTask };
  };

  const updateWorkAllocation = (taskId, patch) => {
    const existingTask = workAllocations.find((t) => t.id === taskId);
    if (!existingTask) return { ok: false, error: "Task not found." };
    const todayStr = getLocalDateStr();
    const nextWorkerIds = Array.isArray(patch.assignedWorkerIds)
      ? patch.assignedWorkerIds
      : existingTask.assignedWorkerIds;
    const nextStatus = patch.status || existingTask.status;

    if (
      (patch.assignedWorkerIds !== undefined || (patch.status && patch.status !== "Completed" && existingTask.status === "Completed")) &&
      nextStatus !== "Completed"
    ) {
      const inactive = nextWorkerIds
        .map((id) => workers.find((w) => w.id === id))
        .filter((w) => w && w.availabilityStatus === "Inactive");
      if (inactive.length > 0) {
        return {
          ok: false,
          error: `Cannot assign active work to Inactive worker(s): ${inactive.map((w) => w.fullName).join(", ")}.`,
        };
      }
      if (!patch.allowUnavailableOverride && patch.assignedWorkerIds !== undefined) {
        const unavailable = nextWorkerIds
          .map((id) => {
            const w = workers.find((item) => item.id === id);
            if (!w) return null;
            const todayAtt = attendanceRecords.find((a) => a.workerId === w.id && a.date === todayStr);
            if (
              w.availabilityStatus === "On Leave" ||
              todayAtt?.status === "On Leave" ||
              todayAtt?.status === "Absent"
            ) {
              return `${w.fullName} (${todayAtt?.status || w.availabilityStatus})`;
            }
            return null;
          })
          .filter(Boolean);
        if (unavailable.length > 0) {
          return {
            ok: false,
            error: `Unavailable worker(s): ${unavailable.join(", ")}. Confirm supervisor override to assign.`,
          };
        }
      }
    }

    const proj = patch.projectId ? projects.find((p) => p.id === patch.projectId) : null;
    let updated = null;
    const nextTasks = workAllocations.map((t) => {
      if (t.id !== taskId) return t;
      const workerIds = Array.isArray(patch.assignedWorkerIds)
        ? patch.assignedWorkerIds
        : t.assignedWorkerIds;
      const workerNames = workerIds.map(
        (id) => workers.find((w) => w.id === id)?.fullName || id
      );
      updated = {
        ...t,
        ...patch,
        taskName: patch.taskName !== undefined ? patch.taskName.trim() : t.taskName,
        description:
          patch.description !== undefined ? patch.description.trim() : t.description,
        location: patch.location !== undefined ? patch.location.trim() : t.location,
        projectId: proj?.id || patch.projectId || t.projectId,
        projectName: proj?.name || t.projectName,
        assignedWorkerIds: workerIds,
        assignedWorkerNames: workerIds.length ? workerNames : t.assignedWorkerNames,
      };
      return updated;
    });

    if (updated) {
      setWorkAllocations(nextTasks);

      // Keep worker availability synchronized when tasks complete
      const activeAssignedIds = new Set();
      nextTasks
        .filter((t) => t.status === "Assigned" || t.status === "In Progress")
        .forEach((t) => (t.assignedWorkerIds || []).forEach((id) => activeAssignedIds.add(id)));

      setWorkers((prev) =>
        prev.map((w) => {
          if (w.availabilityStatus === "On Leave" || w.availabilityStatus === "Inactive") {
            return w;
          }
          return {
            ...w,
            availabilityStatus: activeAssignedIds.has(w.id) ? "Assigned" : "Available",
          };
        })
      );

      appendWorkerActivity(
        "Task status updated",
        `${updated.taskName} (${updated.id}) • ${updated.status}`
      );
      showToast(`Task "${updated.taskName}" updated (${updated.status}).`);
      return { ok: true, task: updated };
    }
    return { ok: false, error: "Task not found." };
  };

  const deleteWorkAllocation = (taskId) => {
    const target = workAllocations.find((t) => t.id === taskId);
    if (!target) return;
    const nextTasks = workAllocations.filter((t) => t.id !== taskId);
    setWorkAllocations(nextTasks);

    const activeAssignedIds = new Set();
    nextTasks
      .filter((t) => t.status === "Assigned" || t.status === "In Progress")
      .forEach((t) => (t.assignedWorkerIds || []).forEach((id) => activeAssignedIds.add(id)));

    setWorkers((prev) =>
      prev.map((w) => {
        if (w.availabilityStatus === "On Leave" || w.availabilityStatus === "Inactive") {
          return w;
        }
        return {
          ...w,
          availabilityStatus: activeAssignedIds.has(w.id) ? "Assigned" : "Available",
        };
      })
    );

    appendWorkerActivity(
      "Work allocation removed",
      `${target.taskName} (${target.id}) removed`
    );
    showToast(`Task "${target.taskName}" deleted.`, "warning");
  };

  const updateAttendance = (payload) => {
    const todayStr = getLocalDateStr();
    const maxWorkers = workers.length || 1;
    const requestedTotal = Number(payload.totalWorkers);
    const requestedPresent = Number(payload.presentWorkers);
    if (!Number.isFinite(requestedTotal) || requestedTotal < 1 || requestedTotal > maxWorkers) {
      return {
        ok: false,
        error: `Total rostered workers must be between 1 and ${maxWorkers} (current directory size).`,
      };
    }
    if (!Number.isFinite(requestedPresent) || requestedPresent < 0 || requestedPresent > requestedTotal) {
      return {
        ok: false,
        error: "Present workers must be between 0 and total rostered workers.",
      };
    }

    const total = Math.round(requestedTotal);
    const present = Math.round(requestedPresent);
    const shift = payload.shift || "Morning";

    const targetWorkers = workers.slice(0, total);
    const updatedMap = new Map();
    targetWorkers.forEach((w, idx) => {
      const status = idx < present ? "Present" : w.availabilityStatus === "On Leave" ? "On Leave" : "Absent";
      updatedMap.set(w.id, {
        id: `ATT-${todayStr}-${w.id}`,
        workerId: w.id,
        workerName: w.fullName,
        role: w.role,
        projectId: w.projectId,
        projectName: w.projectName,
        date: todayStr,
        status,
        shift,
        checkInTime: status === "Present" ? "08:30" : "",
        notes: "Updated via Dashboard Quick Attendance",
      });
    });

    const nextAttendance = [
      ...Array.from(updatedMap.values()),
      ...attendanceRecords.filter(
        (r) => !(r.date === todayStr && updatedMap.has(r.workerId))
      ),
    ];

    setAttendanceRecords(nextAttendance);
    syncWorkforceAttendanceAlert(workers, nextAttendance);
    appendWorkerActivity(
      "Worker attendance updated",
      `${shift} shift logged: ${present}/${total} workers present (${Math.round(
        (present / total) * 100
      )}%)`
    );
    showToast(`Attendance saved: ${present}/${total} workers present.`);
    return { ok: true };
  };

  const curingSummary = useMemo(
    () =>
      computeCuringMetrics({
        pours: curingPours,
        schedules: curingSchedules,
        tasks: curingTasks,
        logs: curingActivityLogs,
        projects,
      }),
    [curingPours, curingSchedules, curingTasks, curingActivityLogs, projects]
  );

  const curingAlerts = useMemo(
    () =>
      evaluateCuringAlerts({
        pours: curingPours,
        schedules: curingSchedules,
        tasks: curingTasks,
        logs: curingActivityLogs,
        weather,
        resolvedMap: curingAlertsResolvedMap,
      }),
    [curingPours, curingSchedules, curingTasks, curingActivityLogs, weather, curingAlertsResolvedMap]
  );

  const appendCuringRecentActivity = (title, detail, actor = user.name) => {
    setRecentActivities((prev) => {
      const nextEntry = {
        id: `rec-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
        module: "Curing Assistant",
        title,
        detail,
        time: "Just now",
        user: actor,
        tone: "green",
      };
      // Avoid immediate identical duplicate entries
      if (prev[0]?.module === "Curing Assistant" && prev[0]?.title === title && prev[0]?.detail === detail) {
        return prev;
      }
      return [nextEntry, ...prev.slice(0, 29)];
    });
  };

  // Concrete Pour CRUD
  const addCuringPour = (payload) => {
    if (!payload?.elementName?.trim()) {
      return { ok: false, error: "Structural element name is required." };
    }
    const existingIds = new Set(curingPours.map((p) => p.id.toUpperCase()));
    let num = curingPours.length + 101;
    while (existingIds.has(`POUR-${num}`)) num += 1;
    const requestedId = payload.id?.trim().toUpperCase();
    if (requestedId && existingIds.has(requestedId)) {
      return { ok: false, error: `Pour ID "${requestedId}" already exists.` };
    }
    const id = requestedId || `POUR-${num}`;

    const assignedWorker = workers.find((w) => w.id === payload.assignedWorkerId);
    if (payload.assignedWorkerId && assignedWorker?.availabilityStatus === "Inactive") {
      return {
        ok: false,
        error: `Cannot assign Inactive worker ${assignedWorker.fullName} to a concrete pour.`,
      };
    }

    const proj = projects.find((p) => p.id === (payload.projectId || selectedProjectId)) || selectedProject;
    const startDate = payload.curingStartDate || payload.castingDate || getLocalDateStr();
    const durationDays = Math.max(1, Math.min(60, Number(payload.plannedDurationDays) || 7));
    const expectedCompletionDate =
      payload.expectedCompletionDate || addDaysStr(startDate, durationDays - 1);

    const newPour = normalizeCuringPour(
      {
        ...payload,
        id,
        projectId: proj?.id || selectedProjectId,
        projectName: proj?.name || "ABC Residential Building",
        assignedWorkerId: assignedWorker?.id || payload.assignedWorkerId || "",
        assignedWorkerName: assignedWorker?.fullName || payload.assignedWorkerName || "",
        curingStartDate: startDate,
        plannedDurationDays: durationDays,
        expectedCompletionDate,
        status: payload.status || "Active",
      },
      projects
    );

    setCuringPours((prev) => [newPour, ...prev]);
    setCuringLastUpdated(new Date().toISOString());
    appendCuringRecentActivity(
      "New concrete pour registered",
      `${newPour.elementName} (${newPour.concreteGrade}) at ${newPour.location} • ${newPour.projectName}`,
      newPour.supervisor
    );
    showToast(`Concrete pour "${newPour.elementName}" (${newPour.id}) added.`);
    return { ok: true, pour: newPour };
  };

  const updateCuringPour = (pourId, patch) => {
    const existing = curingPours.find((p) => p.id === pourId);
    if (!existing) return { ok: false, error: "Pour record not found." };

    const assignedWorker =
      patch.assignedWorkerId !== undefined
        ? workers.find((w) => w.id === patch.assignedWorkerId)
        : null;
    if (patch.assignedWorkerId && assignedWorker?.availabilityStatus === "Inactive") {
      return {
        ok: false,
        error: `Cannot assign Inactive worker ${assignedWorker.fullName} to a concrete pour.`,
      };
    }

    const proj = patch.projectId ? projects.find((p) => p.id === patch.projectId) : null;
    const nextStart = patch.curingStartDate ?? existing.curingStartDate;
    const nextDuration = Math.max(
      1,
      Math.min(60, Number(patch.plannedDurationDays ?? existing.plannedDurationDays) || 7)
    );
    const scheduleTimingChanged =
      (patch.curingStartDate !== undefined && patch.curingStartDate !== existing.curingStartDate) ||
      (patch.plannedDurationDays !== undefined && Number(patch.plannedDurationDays) !== existing.plannedDurationDays);
    const nextExpectedEnd =
      patch.expectedCompletionDate !== undefined && !scheduleTimingChanged
        ? patch.expectedCompletionDate
        : patch.expectedCompletionDate && patch.expectedCompletionDate !== existing.expectedCompletionDate
        ? patch.expectedCompletionDate
        : addDaysStr(nextStart, nextDuration - 1);

    const nextStatus = patch.status || existing.status;
    const updated = normalizeCuringPour(
      {
        ...existing,
        ...patch,
        curingStartDate: nextStart,
        plannedDurationDays: nextDuration,
        expectedCompletionDate: nextExpectedEnd,
        actualCompletionDate:
          nextStatus === "Completed"
            ? patch.actualCompletionDate || existing.actualCompletionDate || getLocalDateStr()
            : patch.actualCompletionDate ?? existing.actualCompletionDate,
        projectId: proj?.id || patch.projectId || existing.projectId,
        projectName: proj?.name || existing.projectName,
        assignedWorkerId:
          patch.assignedWorkerId !== undefined ? patch.assignedWorkerId : existing.assignedWorkerId,
        assignedWorkerName:
          patch.assignedWorkerId !== undefined
            ? assignedWorker?.fullName || ""
            : existing.assignedWorkerName,
      },
      projects
    );

    const scheduleParamsChanged =
      updated.curingStartDate !== existing.curingStartDate ||
      updated.plannedDurationDays !== existing.plannedDurationDays ||
      updated.curingMethod !== existing.curingMethod ||
      updated.specificationRef !== existing.specificationRef;

    setCuringPours((prev) => prev.map((p) => (p.id === pourId ? updated : p)));

    const linkedSchedule = curingSchedules.find((s) => s.pourId === pourId);
    if (linkedSchedule) {
      const schDuration = Math.max(1, Math.min(30, updated.plannedDurationDays));
      const schEnd = addDaysStr(updated.curingStartDate, schDuration - 1);
      const schStatus =
        updated.status === "Completed"
          ? "Completed"
          : linkedSchedule.status === "Completed" && updated.status === "Active"
          ? "Active"
          : linkedSchedule.status;

      setCuringSchedules((prev) =>
        prev.map((s) =>
          s.pourId === pourId
            ? {
                ...s,
                elementName: updated.elementName,
                projectId: updated.projectId,
                method: updated.curingMethod,
                startDate: updated.curingStartDate,
                durationDays: schDuration,
                endDate: schEnd,
                specificationRef: updated.specificationRef,
                status: schStatus,
              }
            : s
        )
      );

      if (scheduleParamsChanged) {
        const freshTasks = generateTasksFromSchedule({
          pour: updated,
          scheduleId: linkedSchedule.id,
          startDate: updated.curingStartDate,
          durationDays: schDuration,
          shifts: linkedSchedule.shifts,
          method: updated.curingMethod,
        });

        // Strictly preserve all completed / missed / logged task history
        const preservedHistoryTasks = curingTasks
          .filter(
            (t) =>
              t.pourId === pourId &&
              (t.status === "Completed" || t.status === "Missed" || Boolean(t.logId))
          )
          .map((t) => ({
            ...t,
            elementName: updated.elementName,
            projectId: updated.projectId,
            projectName: updated.projectName,
          }));

        const historyByKey = new Map();
        preservedHistoryTasks.forEach((t) =>
          historyByKey.set(`${t.plannedDate}|${t.shift}`, t)
        );

        const merged = freshTasks.map((t) => {
          const hit = historyByKey.get(`${t.plannedDate}|${t.shift}`);
          return hit ? { ...hit, dayNumber: t.dayNumber, scheduleId: linkedSchedule.id } : t;
        });

        const mergedKeys = new Set(merged.map((t) => `${t.plannedDate}|${t.shift}`));
        const outsideWindowHistory = preservedHistoryTasks.filter(
          (t) => !mergedKeys.has(`${t.plannedDate}|${t.shift}`)
        );

        setCuringTasks((prev) => [
          ...prev.filter((t) => t.pourId !== pourId),
          ...outsideWindowHistory,
          ...merged,
        ]);
      } else {
        setCuringTasks((prev) =>
          prev.map((t) =>
            t.pourId === pourId
              ? {
                  ...t,
                  elementName: updated.elementName,
                  projectId: updated.projectId,
                  projectName: updated.projectName,
                }
              : t
          )
        );
      }
    } else {
      setCuringTasks((prev) =>
        prev.map((t) =>
          t.pourId === pourId
            ? {
                ...t,
                elementName: updated.elementName,
                projectId: updated.projectId,
                projectName: updated.projectName,
              }
            : t
        )
      );
    }

    if (
      updated.elementName !== existing.elementName ||
      updated.projectId !== existing.projectId
    ) {
      setCuringActivityLogs((prev) =>
        prev.map((l) =>
          l.pourId === pourId
            ? {
                ...l,
                elementName: updated.elementName,
                projectId: updated.projectId,
                projectName: updated.projectName,
              }
            : l
        )
      );
    }

    setCuringLastUpdated(new Date().toISOString());
    appendCuringRecentActivity(
      "Concrete pour updated",
      `${updated.elementName} (${updated.id}) • Status: ${updated.status}`
    );
    showToast(`Pour "${updated.elementName}" (${updated.id}) updated.`);
    return { ok: true, pour: updated };
  };

  const deleteCuringPour = (pourId) => {
    const target = curingPours.find((p) => p.id === pourId);
    if (!target) return;
    setCuringPours((prev) => prev.filter((p) => p.id !== pourId));
    setCuringSchedules((prev) => prev.filter((s) => s.pourId !== pourId));
    setCuringTasks((prev) => prev.filter((t) => t.pourId !== pourId));
    setCuringActivityLogs((prev) => prev.filter((l) => l.pourId !== pourId));
    setCuringLastUpdated(new Date().toISOString());
    appendCuringRecentActivity(
      "Concrete pour deleted",
      `${target.elementName} (${target.id}) removed from curing register`
    );
    showToast(`Pour "${target.elementName}" (${target.id}) deleted.`, "warning");
  };

  // Curing Schedule Generator & Approval
  const generateAndSaveCuringSchedule = (payload) => {
    const pour = curingPours.find((p) => p.id === payload.pourId);
    if (!pour) return { ok: false, error: "Selected concrete pour was not found." };

    const existingSchedule = curingSchedules.find((s) => s.pourId === pour.id);
    if (existingSchedule && !payload.allowRegenerate) {
      return {
        ok: false,
        duplicate: true,
        error: `A curing schedule (${existingSchedule.id}) already exists for ${pour.elementName}. Enable regeneration with engineer confirmation to replace it.`,
      };
    }

    const durationDays = Math.max(1, Math.min(30, Number(payload.durationDays) || pour.plannedDurationDays || 7));
    const startDate = payload.startDate || pour.curingStartDate || pour.castingDate;
    const endDate = addDaysStr(startDate, durationDays - 1);
    const shifts =
      Array.isArray(payload.shifts) && payload.shifts.length > 0
        ? payload.shifts
        : ["Morning", "Evening"];
    const method = payload.method || pour.curingMethod;

    const existingIds = new Set(curingSchedules.map((s) => s.id));
    let num = curingSchedules.length + 101;
    while (existingIds.has(`SCH-${num}`)) num += 1;
    const scheduleId = existingSchedule?.id || `SCH-${num}`;

    const approved = Boolean(payload.approveNow);
    const newSchedule = {
      id: scheduleId,
      pourId: pour.id,
      projectId: pour.projectId,
      elementName: pour.elementName,
      method,
      startDate,
      durationDays,
      endDate,
      shifts,
      specificationRef: payload.specificationRef?.trim() || pour.specificationRef,
      basisNote: payload.basisNote?.trim() || "Engineer-configured schedule.",
      approved,
      approvedBy: approved ? payload.approvedBy?.trim() || user.name : "",
      approvedAt: approved ? getLocalDateStr() : "",
      status: approved ? "Active" : "Draft",
    };

    const generatedTasks = generateTasksFromSchedule({
      pour,
      scheduleId,
      startDate,
      durationDays,
      shifts,
      method,
    });

    // Preserve already completed logs/tasks if regenerating
    const completedByKey = new Map();
    curingTasks
      .filter((t) => t.pourId === pour.id && t.status === "Completed")
      .forEach((t) => completedByKey.set(`${t.plannedDate}|${t.shift}`, t));

    const mergedTasks = generatedTasks.map((t) => {
      const prevCompleted = completedByKey.get(`${t.plannedDate}|${t.shift}`);
      if (prevCompleted) {
        return {
          ...t,
          status: "Completed",
          completedAt: prevCompleted.completedAt,
          logId: prevCompleted.logId,
        };
      }
      return t;
    });

    setCuringSchedules((prev) =>
      existingSchedule
        ? prev.map((s) => (s.id === existingSchedule.id ? newSchedule : s))
        : [newSchedule, ...prev]
    );
    setCuringTasks((prev) => [
      ...prev.filter((t) => t.pourId !== pour.id),
      ...mergedTasks,
    ]);
    setCuringPours((prev) =>
      prev.map((p) =>
        p.id === pour.id
          ? {
              ...p,
              curingMethod: method,
              plannedDurationDays: durationDays,
              curingStartDate: startDate,
              expectedCompletionDate: endDate,
              specificationRef: newSchedule.specificationRef,
              status: approved && p.status === "Scheduled" ? "Active" : p.status,
            }
          : p
      )
    );
    setCuringLastUpdated(new Date().toISOString());
    appendCuringRecentActivity(
      approved ? "Curing schedule approved" : "Curing schedule drafted",
      `${pour.elementName} (${durationDays} days • ${method} • ${mergedTasks.length} scheduled shifts)`
    );
    showToast(
      `Schedule ${newSchedule.id} ${approved ? "approved & activated" : "saved as draft"} (${mergedTasks.length} tasks).`
    );
    return { ok: true, schedule: newSchedule, tasksCount: mergedTasks.length };
  };

  const approveCuringSchedule = (scheduleId, approverName = user.name) => {
    const target = curingSchedules.find((s) => s.id === scheduleId);
    if (!target) return;
    setCuringSchedules((prev) =>
      prev.map((s) =>
        s.id === scheduleId
          ? {
              ...s,
              approved: true,
              approvedBy: approverName,
              approvedAt: getLocalDateStr(),
              status: "Active",
            }
          : s
      )
    );
    setCuringPours((prev) =>
      prev.map((p) =>
        p.id === target.pourId && p.status === "Scheduled" ? { ...p, status: "Active" } : p
      )
    );
    setCuringLastUpdated(new Date().toISOString());
    appendCuringRecentActivity(
      "Curing schedule approved",
      `${target.elementName} (${target.id}) activated by ${approverName}`
    );
    showToast(`Schedule ${scheduleId} approved & marked Active.`);
  };

  const updateCuringSchedule = (scheduleId, patch) => {
    const target = curingSchedules.find((s) => s.id === scheduleId);
    if (!target) return { ok: false, error: "Schedule not found." };
    const pour = curingPours.find((p) => p.id === target.pourId);

    if (patch.durationDays !== undefined) {
      const d = Number(patch.durationDays);
      if (!Number.isFinite(d) || d < 1 || d > 30) {
        return { ok: false, error: "Schedule duration must be between 1 and 30 days." };
      }
    }
    if (patch.startDate !== undefined && !/^\d{4}-\d{2}-\d{2}$/.test(String(patch.startDate))) {
      return { ok: false, error: "Please enter a valid start date (YYYY-MM-DD)." };
    }

    const nextStart = patch.startDate || target.startDate;
    const nextDuration = Math.max(1, Math.min(30, Number(patch.durationDays ?? target.durationDays)));
    const nextEnd = addDaysStr(nextStart, nextDuration - 1);
    const nextShifts =
      Array.isArray(patch.shifts) && patch.shifts.length > 0 ? patch.shifts : target.shifts;
    const nextMethod = patch.method || target.method;
    const nextStatus = patch.status || target.status;

    const updated = {
      ...target,
      ...patch,
      startDate: nextStart,
      durationDays: nextDuration,
      endDate: nextEnd,
      shifts: nextShifts,
      method: nextMethod,
      status: nextStatus,
    };

    const scheduleParamsChanged =
      (patch.startDate !== undefined && patch.startDate !== target.startDate) ||
      (patch.durationDays !== undefined && Number(patch.durationDays) !== target.durationDays) ||
      patch.shifts !== undefined ||
      (patch.method !== undefined && patch.method !== target.method);

    setCuringSchedules((prev) => prev.map((s) => (s.id === scheduleId ? updated : s)));

    if (scheduleParamsChanged && pour) {
      const freshTasks = generateTasksFromSchedule({
        pour,
        scheduleId,
        startDate: nextStart,
        durationDays: nextDuration,
        shifts: nextShifts,
        method: nextMethod,
      });
      // Strictly preserve Completed, Missed, and logged task history
      const preservedHistory = curingTasks.filter(
        (t) =>
          t.pourId === pour.id &&
          (t.status === "Completed" || t.status === "Missed" || Boolean(t.logId))
      );
      const historyByKey = new Map();
      preservedHistory.forEach((t) => historyByKey.set(`${t.plannedDate}|${t.shift}`, t));

      const merged = freshTasks.map((t) => {
        const hit = historyByKey.get(`${t.plannedDate}|${t.shift}`);
        return hit ? { ...hit, dayNumber: t.dayNumber, scheduleId } : t;
      });
      const mergedKeys = new Set(merged.map((t) => `${t.plannedDate}|${t.shift}`));
      const outsideWindowHistory = preservedHistory.filter(
        (t) => !mergedKeys.has(`${t.plannedDate}|${t.shift}`)
      );

      setCuringTasks((prev) => [
        ...prev.filter((t) => t.pourId !== pour.id),
        ...outsideWindowHistory,
        ...merged,
      ]);
      setCuringPours((prev) =>
        prev.map((p) =>
          p.id === pour.id
            ? {
                ...p,
                curingMethod: nextMethod,
                plannedDurationDays: nextDuration,
                curingStartDate: nextStart,
                expectedCompletionDate: nextEnd,
              }
            : p
        )
      );
    }

    if (nextStatus === "Completed" && pour) {
      setCuringPours((prev) =>
        prev.map((p) =>
          p.id === pour.id
            ? {
                ...p,
                status: "Completed",
                actualCompletionDate: p.actualCompletionDate || getLocalDateStr(),
              }
            : p
        )
      );
    } else if (nextStatus === "Active" && pour && pour.status !== "Active") {
      setCuringPours((prev) =>
        prev.map((p) =>
          p.id === pour.id ? { ...p, status: "Active", actualCompletionDate: "" } : p
        )
      );
    }

    setCuringLastUpdated(new Date().toISOString());
    showToast(`Schedule ${scheduleId} updated (${nextStatus}).`);
    return { ok: true, schedule: updated };
  };

  // Daily Curing Activity Logging
  const addCuringActivityLog = (payload) => {
    const todayStr = getLocalDateStr();
    const date = payload.date || todayStr;
    const shift = payload.shift || "Morning";
    const status = payload.status || "Completed";
    const durationHours = Number(payload.durationHours ?? payload.durationHrs ?? 2);

    if (status === "Completed" && date > todayStr) {
      return {
        ok: false,
        error: "Completed curing logs cannot be recorded for a future date.",
      };
    }

    if (!Number.isFinite(durationHours) || durationHours <= 0 || durationHours > 72) {
      return { ok: false, error: "Duration must be between 0.5 and 72 hours." };
    }

    const pour =
      curingPours.find((p) => p.id === payload.pourId) ||
      curingPours.find(
        (p) =>
          p.elementName.toLowerCase() === String(payload.element || "").trim().toLowerCase()
      ) ||
      curingPours.find((p) => p.projectId === selectedProjectId && p.status === "Active") ||
      curingPours[0];

    if (!pour && !payload.element?.trim()) {
      return { ok: false, error: "Please select a concrete element / pour." };
    }

    const workerObj = workers.find((w) => w.id === payload.workerId);
    if (payload.workerId && workerObj?.availabilityStatus === "Inactive") {
      return {
        ok: false,
        error: `Cannot log curing with Inactive worker ${workerObj.fullName}. Select an active worker.`,
      };
    }

    const targetPourId = pour?.id || "POUR-CUSTOM";
    const targetElementName = pour?.elementName || payload.element.trim();
    const targetProjectId = pour?.projectId || selectedProjectId;
    const targetProjectName =
      pour?.projectName ||
      projects.find((p) => p.id === targetProjectId)?.name ||
      selectedProject?.name ||
      "ABC Residential Building";

    // Duplicate check: same pourId + date + shift already logged
    const existingDuplicate = curingActivityLogs.find(
      (l) => l.pourId === targetPourId && l.date === date && l.shift === shift
    );
    if (existingDuplicate && !payload.allowDuplicate) {
      return {
        ok: false,
        duplicate: true,
        error: `Curing activity for ${targetElementName} on ${date} (${shift} shift) is already logged (${existingDuplicate.id} • ${existingDuplicate.status}). Edit the existing log or choose another shift.`,
      };
    }

    // Optional material consumption check (never silent, never negative!)
    let materialConsumed = null;
    if (payload.consumeMaterial && payload.materialId) {
      const qty = Number(payload.materialQty);
      if (!payload.confirmMaterialDeduction) {
        return {
          ok: false,
          error: "Please confirm material inventory deduction before saving.",
        };
      }
      if (!Number.isFinite(qty) || qty <= 0) {
        return { ok: false, error: "Consumed material quantity must be greater than zero." };
      }
      const mat = materials.find((m) => m.id === payload.materialId);
      if (!mat) {
        return { ok: false, error: "Selected material not found in inventory." };
      }
      if (qty > mat.stock) {
        return {
          ok: false,
          error: `Insufficient ${mat.name} stock: requested ${qty} ${mat.unit}, only ${mat.stock} ${mat.unit} available.`,
        };
      }
      const outwardRes = recordStockOutward({
        materialId: mat.id,
        quantity: qty,
        projectId: targetProjectId,
        issuedTo: workerObj?.fullName || payload.workerName || pour?.supervisor || user.name,
        responsibleEngineer: payload.supervisor || user.name,
        purpose: `Curing (${targetElementName})`,
        issueDate: date,
        remarks: `Curing activity log (${shift} shift)`,
      });
      if (!outwardRes.ok) {
        return outwardRes;
      }
      recordMaterialUsageOrWastage({
        type: "Consumed",
        materialId: mat.id,
        quantity: qty,
        projectId: targetProjectId,
        date,
        activity: "Concrete Curing",
        recordedBy: payload.supervisor || user.name,
        reason: `Curing ${targetElementName} (${payload.method || pour?.curingMethod})`,
      });
      materialConsumed = {
        materialId: mat.id,
        materialName: mat.name,
        quantity: qty,
        unit: mat.unit,
        txnId: outwardRes.transaction?.id || "",
      };
    }

    const workerName =
      workerObj?.fullName || payload.workerName || pour?.assignedWorkerName || user.name;
    const supervisor = payload.supervisor?.trim() || pour?.supervisor || user.name;
    const method = payload.method || pour?.curingMethod || "Ponding";
    const time =
      payload.time ||
      new Date().toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });

    const existingLogIds = new Set(curingActivityLogs.map((l) => l.id));
    let logNum = curingActivityLogs.length + 101;
    while (existingLogIds.has(`CLOG-${logNum}`)) logNum += 1;
    const logId = `CLOG-${logNum}`;

    // Find matching task if any
    const matchedTask =
      (payload.taskId && curingTasks.find((t) => t.id === payload.taskId)) ||
      curingTasks.find(
        (t) => t.pourId === targetPourId && t.plannedDate === date && t.shift === shift
      ) ||
      null;

    const newLog = {
      id: logId,
      taskId: matchedTask?.id || "",
      pourId: targetPourId,
      projectId: targetProjectId,
      projectName: targetProjectName,
      elementName: targetElementName,
      date,
      time,
      shift,
      method,
      durationHours,
      status,
      moistureCondition: payload.moistureCondition || "Surface Wet / Ponded",
      workerId: workerObj?.id || payload.workerId || "",
      workerName,
      supervisor,
      remarks: payload.remarks?.trim() || "Curing inspection recorded.",
      photoName: payload.photoName || "",
      photoDataUrl: payload.photoDataUrl || "",
      materialConsumed,
    };

    // Update linked task (or create a deterministic task record if none existed for this date/shift)
    let updatedTasks = curingTasks;
    let resolvedTaskId = matchedTask?.id || "";
    if (matchedTask) {
      updatedTasks = curingTasks.map((t) =>
        t.id === matchedTask.id
          ? {
              ...t,
              status,
              completedAt: status === "Completed" ? `${date} ${time}` : "",
              logId,
              method,
            }
          : t
      );
    } else if (pour) {
      const sch = curingSchedules.find((s) => s.pourId === pour.id);
      const existingTaskIds = new Set(curingTasks.map((t) => t.id));
      let extraIdx = 1;
      const baseTaskId = `CTSK-${pour.id}-${date}-${shift.slice(0, 3).toUpperCase()}-LOG`;
      let extraTaskId = `${baseTaskId}${extraIdx}`;
      while (existingTaskIds.has(extraTaskId)) {
        extraIdx += 1;
        extraTaskId = `${baseTaskId}${extraIdx}`;
      }
      resolvedTaskId = extraTaskId;
      const newTask = {
        id: extraTaskId,
        scheduleId: sch?.id || "",
        pourId: pour.id,
        projectId: targetProjectId,
        projectName: targetProjectName,
        elementName: targetElementName,
        dayNumber: 1,
        plannedDate: date,
        shift,
        shiftLabel: `${shift} Shift`,
        plannedTime: time,
        method,
        status,
        completedAt: status === "Completed" ? `${date} ${time}` : "",
        logId,
      };
      updatedTasks = [newTask, ...curingTasks];
    }
    const persistedLog = { ...newLog, taskId: resolvedTaskId };
    setCuringActivityLogs((prev) => [persistedLog, ...prev]);
    setCuringTasks(updatedTasks);

    // Keep pour and schedule completion status synchronized with tasks
    if (pour) {
      const pourTasks = updatedTasks.filter((t) => t.pourId === pour.id);
      if (status === "Completed" && pourTasks.length > 0 && pourTasks.every((t) => t.status === "Completed")) {
        setCuringPours((prev) =>
          prev.map((p) =>
            p.id === pour.id
              ? {
                  ...p,
                  status: "Completed",
                  actualCompletionDate: p.actualCompletionDate || date,
                }
              : p
          )
        );
        setCuringSchedules((prev) =>
          prev.map((s) => (s.pourId === pour.id ? { ...s, status: "Completed" } : s))
        );
      } else if (status !== "Completed" && pour.status === "Completed") {
        setCuringPours((prev) =>
          prev.map((p) =>
            p.id === pour.id ? { ...p, status: "Active", actualCompletionDate: "" } : p
          )
        );
        setCuringSchedules((prev) =>
          prev.map((s) => (s.pourId === pour.id ? { ...s, status: "Active" } : s))
        );
      }
    }

    // Update Dashboard Today's Site Activities & Alerts without duplicate entries
    setTodayActivities((prev) => {
      const hasExisting = prev.some(
        (act) => act.id === "act-2" && act.status !== "Completed"
      );
      if (hasExisting && status === "Completed") {
        return prev.map((act) =>
          act.id === "act-2"
            ? {
                ...act,
                title: `Curing: ${targetElementName}`,
                status: "Completed",
                meta: `Completed • ${time}`,
                dotColor: "green",
              }
            : act
        );
      }
      const newAct = {
        id: `act-${logId}`,
        title: `Curing (${shift}): ${targetElementName}`,
        meta: `${status} • ${time}`,
        status,
        dotColor: status === "Completed" ? "green" : status === "Pending" ? "amber" : "blue",
        module: "Curing Assistant",
      };
      return [newAct, ...prev.filter((a) => a.id !== newAct.id).slice(0, 9)];
    });

    if (status === "Completed") {
      setAlerts((prev) =>
        prev.map((a) =>
          a.type === "Curing Reminder"
            ? { ...a, resolved: true, severity: "success", actionLabel: "Logged" }
            : a
        )
      );
    }

    setCuringLastUpdated(new Date().toISOString());
    appendCuringRecentActivity(
      status === "Completed"
        ? "Concrete curing activity completed"
        : `Curing activity marked ${status}`,
      `${targetElementName} (${method}) · ${durationHours}h · ${shift} shift`,
      workerName
    );
    showToast(`Curing activity ${logId} saved for ${targetElementName} (${status}).`);
    return { ok: true, log: persistedLog };
  };

  const updateCuringActivityLog = (logId, patch) => {
    const existing = curingActivityLogs.find((l) => l.id === logId);
    if (!existing) return { ok: false, error: "Activity log not found." };

    const nextDate = patch.date ?? existing.date;
    const nextShift = patch.shift ?? existing.shift;
    if (
      (nextDate !== existing.date || nextShift !== existing.shift) &&
      curingActivityLogs.some(
        (l) =>
          l.id !== logId &&
          l.pourId === existing.pourId &&
          l.date === nextDate &&
          l.shift === nextShift
      )
    ) {
      return {
        ok: false,
        error: `Another curing log already exists for ${existing.elementName} on ${nextDate} (${nextShift} shift).`,
      };
    }

    const updated = { ...existing, ...patch, date: nextDate, shift: nextShift };
    setCuringActivityLogs((prev) => prev.map((l) => (l.id === logId ? updated : l)));

    const linkedTaskId = existing.taskId;
    if (linkedTaskId) {
      const updatedTasks = curingTasks.map((t) =>
        t.id === linkedTaskId
          ? {
              ...t,
              status: updated.status,
              method: updated.method,
              completedAt:
                updated.status === "Completed" ? `${updated.date} ${updated.time}` : "",
            }
          : t
      );
      setCuringTasks(updatedTasks);

      const pourTasks = updatedTasks.filter((t) => t.pourId === existing.pourId);
      const allCompleted =
        pourTasks.length > 0 && pourTasks.every((t) => t.status === "Completed");
      setCuringPours((prev) =>
        prev.map((p) => {
          if (p.id !== existing.pourId) return p;
          if (allCompleted) {
            return {
              ...p,
              status: "Completed",
              actualCompletionDate: p.actualCompletionDate || updated.date,
            };
          }
          if (p.status === "Completed") {
            return { ...p, status: "Active", actualCompletionDate: "" };
          }
          return p;
        })
      );
      setCuringSchedules((prev) =>
        prev.map((s) => {
          if (s.pourId !== existing.pourId) return s;
          if (allCompleted) return { ...s, status: "Completed" };
          if (s.status === "Completed") return { ...s, status: "Active" };
          return s;
        })
      );
    }

    setCuringLastUpdated(new Date().toISOString());
    showToast(`Curing log ${logId} updated.`);
    return { ok: true, log: updated };
  };

  const deleteCuringActivityLog = (logId) => {
    const existing = curingActivityLogs.find((l) => l.id === logId);
    if (!existing) return;
    setCuringActivityLogs((prev) => prev.filter((l) => l.id !== logId));
    if (existing.taskId) {
      const todayStr = getLocalDateStr();
      const updatedTasks = curingTasks.map((t) =>
        t.id === existing.taskId
          ? {
              ...t,
              status: t.plannedDate < todayStr ? "Overdue" : "Pending",
              completedAt: "",
              logId: "",
            }
          : t
      );
      setCuringTasks(updatedTasks);
      setCuringPours((prev) =>
        prev.map((p) =>
          p.id === existing.pourId && p.status === "Completed"
            ? { ...p, status: "Active", actualCompletionDate: "" }
            : p
        )
      );
      setCuringSchedules((prev) =>
        prev.map((s) =>
          s.pourId === existing.pourId && s.status === "Completed"
            ? { ...s, status: "Active" }
            : s
        )
      );
    }
    setCuringLastUpdated(new Date().toISOString());
    showToast(`Curing log ${logId} removed.`, "warning");
  };

  // Backward-compatible wrapper used by Dashboard Quick Actions modal
  const logCuringActivity = (payload) => {
    return addCuringActivityLog({
      pourId: payload.pourId,
      element: payload.element,
      method: payload.method,
      durationHours: Number(payload.durationHrs ?? payload.durationHours ?? 2),
      shift: payload.shift || "Morning",
      date: payload.date || getLocalDateStr(),
      status: "Completed",
      moistureCondition: payload.moistureCondition || "Surface Wet / Ponded",
      remarks: payload.remarks || "Logged via Dashboard Quick Actions",
      allowDuplicate: Boolean(payload.allowDuplicate),
    });
  };

  const resolveCuringAlert = (alertId) => {
    setCuringAlertsResolvedMap((prev) => ({ ...prev, [alertId]: true }));
    showToast("Curing alert marked as resolved.");
  };

  const reopenCuringAlert = (alertId) => {
    setCuringAlertsResolvedMap((prev) => {
      const next = { ...prev };
      delete next[alertId];
      return next;
    });
    showToast("Curing alert reopened.", "info");
  };

  const resolveAlert = (alertId) => {
    setAlerts((prev) =>
      prev.map((a) =>
        a.id === alertId
          ? { ...a, resolved: true, severity: "success", actionLabel: "Resolved" }
          : a
      )
    );
    showToast("Alert marked as resolved.");
  };

  // ============================================================================
  // PROGRESS TRACKER CRUD & CROSS-MODULE SYNC
  // ============================================================================
  const syncProjectFromActivities = (projectId, nextActivities, options = {}) => {
    const todayStr = getLocalDateStr();
    const projActs = nextActivities.filter((a) => a.projectId === projectId);
    const targetProj = projects.find((p) => p.id === projectId);
    if (!targetProj) return;

    const weighted = calculateWeightedProgress(projActs, targetProj.progress);
    const nextProgress =
      projActs.length > 0
        ? weighted.progress
        : options.resetOnEmpty
        ? 0
        : targetProj.progress;
    const hasPastDueIncomplete = projActs.some(
      (a) => clampPercent(a.completion) < 100 && a.deadline && a.deadline < todayStr
    );
    const nextStatus =
      nextProgress >= 100
        ? "Completed"
        : hasPastDueIncomplete || nextProgress < (Number(targetProj.plannedProgress) || 0)
        ? "Delayed"
        : "On Track";

    setProjects((prev) =>
      prev.map((p) => {
        if (p.id !== projectId) return p;
        let nextMilestones = p.milestones || [];
        if (options.syncMilestoneId) {
          const linkedActs = projActs.filter((a) => a.milestoneId === options.syncMilestoneId);
          if (linkedActs.length > 0) {
            const msWeighted = calculateWeightedProgress(linkedActs, 0);
            const msPct = msWeighted.progress;
            nextMilestones = nextMilestones.map((ms) =>
              ms.id === options.syncMilestoneId
                ? normalizeMilestoneRecord({
                    ...ms,
                    progress: msPct,
                    status:
                      msPct >= 100
                        ? "Completed"
                        : ms.expectedDate && ms.expectedDate < todayStr
                        ? "Delayed"
                        : msPct > 0
                        ? "In Progress"
                        : "Pending",
                    actualCompletionDate:
                      msPct >= 100 ? ms.actualCompletionDate || options.snapshotDate || todayStr : "",
                  })
                : ms
            );
          } else if (options.resetEmptyMilestone) {
            nextMilestones = nextMilestones.map((ms) =>
              ms.id === options.syncMilestoneId
                ? normalizeMilestoneRecord({
                    ...ms,
                    progress: 0,
                    status: ms.expectedDate && ms.expectedDate < todayStr ? "Delayed" : "Pending",
                    actualCompletionDate: "",
                  })
                : ms
            );
          }
        }
        return {
          ...p,
          progress: nextProgress,
          status: nextStatus,
          milestones: nextMilestones,
        };
      })
    );

    if (options.snapshotDate) {
      setProgressSnapshots((prev) => {
        const idx = prev.findIndex(
          (s) => s.projectId === projectId && s.date === options.snapshotDate
        );
        const snap = {
          projectId,
          date: options.snapshotDate,
          actual: nextProgress,
          planned: Number(targetProj.plannedProgress) || nextProgress,
        };
        if (idx >= 0) {
          const copy = [...prev];
          copy[idx] = snap;
          return copy;
        }
        return [...prev, snap].sort((a, b) => a.date.localeCompare(b.date));
      });
    }
  };

  const addProgressActivity = (payload) => {
    const projectId = payload.projectId || selectedProjectId;
    const name = String(payload.name || "").trim();
    if (!name) return { ok: false, error: "Activity name is required." };

    const startDate = String(payload.startDate || "").trim();
    const deadline = String(payload.deadline || "").trim();
    if (!startDate || !deadline) {
      return { ok: false, error: "Start date and deadline are required." };
    }
    if (deadline < startDate) {
      return { ok: false, error: "Deadline cannot be earlier than start date." };
    }

    const completion = Number(payload.completion ?? 0);
    if (!Number.isFinite(completion) || completion < 0 || completion > 100) {
      return { ok: false, error: "Completion must be between 0% and 100%." };
    }

    const projActs = progressActivities.filter((a) => a.projectId === projectId);
    const weightCheck = validateActivityWeightage(projActs, payload.weightage, null);
    if (!weightCheck.ok) return weightCheck;

    const todayStr = getLocalDateStr();
    let status = payload.status || (completion >= 100 ? "Completed" : completion > 0 ? "In Progress" : "Pending");
    if (status === "Delayed" && deadline >= todayStr) {
      return {
        ok: false,
        error: "Future-dated activities cannot be classified as Delayed before their deadline passes.",
      };
    }
    if (completion >= 100) status = "Completed";

    const newAct = normalizeProgressActivity(
      {
        id: nextMonotonicId("ACT"),
        projectId,
        name,
        category: payload.category || "General",
        weightage: Number(payload.weightage),
        completion: status === "Completed" ? 100 : Math.round(completion),
        status,
        startDate,
        deadline,
        actualCompletionDate: status === "Completed" ? payload.actualCompletionDate || todayStr : "",
        milestoneId: payload.milestoneId || "",
        responsibleEngineer: payload.responsibleEngineer || user.name,
        notes: payload.notes || "",
      },
      projects
    );

    const nextList = [newAct, ...progressActivities];
    setProgressActivities(nextList);
    syncProjectFromActivities(projectId, nextList, {
      syncMilestoneId: newAct.milestoneId || undefined,
    });

    const proj = projects.find((p) => p.id === projectId);
    setRecentActivities((prev) => [
      {
        id: `rec-${Date.now()}`,
        module: "Progress Tracker",
        title: "Activity added",
        detail: `${newAct.name} (${newAct.weightage}% weight) added to ${proj?.name || projectId}`,
        time: "Just now",
        user: newAct.responsibleEngineer,
        tone: "cyan",
      },
      ...prev,
    ]);
    showToast(`Activity "${newAct.name}" added.`);
    return { ok: true, activity: newAct };
  };

  const updateProgressActivity = (activityId, patch) => {
    const existing = progressActivities.find((a) => a.id === activityId);
    if (!existing) return { ok: false, error: "Activity not found." };

    const projectId = patch.projectId || existing.projectId;
    const name = patch.name !== undefined ? String(patch.name).trim() : existing.name;
    if (!name) return { ok: false, error: "Activity name cannot be empty." };

    const startDate = patch.startDate ?? existing.startDate;
    const deadline = patch.deadline ?? existing.deadline;
    if (!startDate || !deadline) {
      return { ok: false, error: "Start date and deadline are required." };
    }
    if (deadline < startDate) {
      return { ok: false, error: "Deadline cannot be earlier than start date." };
    }

    const completion =
      patch.completion !== undefined ? Number(patch.completion) : existing.completion;
    if (!Number.isFinite(completion) || completion < 0 || completion > 100) {
      return { ok: false, error: "Completion must be between 0% and 100%." };
    }

    const nextWeight =
      patch.weightage !== undefined ? Number(patch.weightage) : existing.weightage;
    const projActs = progressActivities.filter((a) => a.projectId === projectId);
    const weightCheck = validateActivityWeightage(projActs, nextWeight, activityId);
    if (!weightCheck.ok) return weightCheck;

    const todayStr = getLocalDateStr();
    let nextStatus = patch.status ?? existing.status;
    if (nextStatus === "Delayed" && deadline >= todayStr) {
      return {
        ok: false,
        error: "Future-dated activities cannot be marked Delayed before their deadline passes.",
      };
    }
    if (completion >= 100) nextStatus = "Completed";
    else if (nextStatus === "Completed" && completion < 100) {
      nextStatus = completion > 0 ? "In Progress" : "Pending";
    }

    const updated = normalizeProgressActivity(
      {
        ...existing,
        ...patch,
        projectId,
        name,
        weightage: nextWeight,
        completion: nextStatus === "Completed" ? 100 : Math.round(completion),
        status: nextStatus,
        startDate,
        deadline,
        actualCompletionDate:
          nextStatus === "Completed"
            ? patch.actualCompletionDate || existing.actualCompletionDate || todayStr
            : "",
      },
      projects
    );

    const nextList = progressActivities.map((a) => (a.id === activityId ? updated : a));
    setProgressActivities(nextList);
    syncProjectFromActivities(projectId, nextList, {
      syncMilestoneId: updated.milestoneId || undefined,
    });
    if (projectId !== existing.projectId) {
      syncProjectFromActivities(existing.projectId, nextList);
    }

    showToast(`Activity "${updated.name}" updated (${updated.completion}%).`);
    return { ok: true, activity: updated };
  };

  const deleteProgressActivity = (activityId) => {
    const existing = progressActivities.find((a) => a.id === activityId);
    if (!existing) return { ok: false, error: "Activity not found." };
    const nextList = progressActivities.filter((a) => a.id !== activityId);
    setProgressActivities(nextList);

    // Preserve historical progress logs and photos, labelling removed activity cleanly
    setDailyProgressEntries((prev) =>
      prev.map((e) =>
        e.activityId === activityId
          ? {
              ...e,
              activityDeleted: true,
              activityName: String(e.activityName || "").includes("(Deleted)")
                ? e.activityName
                : `${e.activityName || existing.name} (Deleted)`,
            }
          : e
      )
    );
    setProgressPhotos((prev) =>
      prev.map((p) =>
        p.activityId === activityId
          ? {
              ...p,
              activityDeleted: true,
              activityName: String(p.activityName || "").includes("(Deleted)")
                ? p.activityName
                : `${p.activityName || existing.name} (Deleted)`,
            }
          : p
      )
    );

    syncProjectFromActivities(existing.projectId, nextList, {
      syncMilestoneId: existing.milestoneId || undefined,
      resetEmptyMilestone: Boolean(existing.milestoneId),
      resetOnEmpty: true,
    });
    showToast(`Activity "${existing.name}" deleted (historical logs preserved).`, "warning");
    return { ok: true };
  };

  const addProjectMilestone = (projectId, payload) => {
    const name = String(payload?.name || "").trim();
    if (!name) return { ok: false, error: "Milestone name is required." };
    if (!payload?.expectedDate) return { ok: false, error: "Expected date is required." };
    const progress = Number(payload.progress ?? 0);
    if (!Number.isFinite(progress) || progress < 0 || progress > 100) {
      return { ok: false, error: "Milestone completion must be between 0% and 100%." };
    }
    const todayStr = getLocalDateStr();
    if (payload.status === "Delayed" && payload.expectedDate >= todayStr) {
      return {
        ok: false,
        error: "Future-dated milestones cannot be marked Delayed before their expected date passes.",
      };
    }

    const newMs = normalizeMilestoneRecord({
      id: nextMonotonicId("ms"),
      name,
      progress,
      status: payload.status || (progress >= 100 ? "Completed" : progress > 0 ? "In Progress" : "Pending"),
      expectedDate: payload.expectedDate,
      actualCompletionDate:
        progress >= 100 || payload.status === "Completed"
          ? payload.actualCompletionDate || todayStr
          : "",
    });

    setProjects((prev) =>
      prev.map((p) =>
        p.id === projectId ? { ...p, milestones: [...(p.milestones || []), newMs] } : p
      )
    );
    showToast(`Milestone "${newMs.name}" added.`);
    return { ok: true, milestone: newMs };
  };

  const updateProjectMilestone = (projectId, milestoneId, patch) => {
    const proj = projects.find((p) => p.id === projectId);
    if (!proj) return { ok: false, error: "Project not found." };
    const existing = (proj.milestones || []).find((m) => m.id === milestoneId);
    if (!existing) return { ok: false, error: "Milestone not found." };

    const name = patch.name !== undefined ? String(patch.name).trim() : existing.name;
    if (!name) return { ok: false, error: "Milestone name cannot be empty." };
    const expectedDate = patch.expectedDate ?? existing.expectedDate;
    if (!expectedDate) return { ok: false, error: "Expected date is required." };
    const progress =
      patch.progress !== undefined ? Number(patch.progress) : existing.progress;
    if (!Number.isFinite(progress) || progress < 0 || progress > 100) {
      return { ok: false, error: "Milestone completion must be between 0% and 100%." };
    }
    const todayStr = getLocalDateStr();
    if (patch.status === "Delayed" && expectedDate >= todayStr) {
      return {
        ok: false,
        error: "Future-dated milestones cannot be marked Delayed before their expected date passes.",
      };
    }

    const updatedMs = normalizeMilestoneRecord({
      ...existing,
      ...patch,
      name,
      expectedDate,
      progress: patch.status === "Completed" ? 100 : progress,
      actualCompletionDate:
        patch.status === "Completed" || progress >= 100
          ? patch.actualCompletionDate || existing.actualCompletionDate || todayStr
          : "",
    });

    setProjects((prev) =>
      prev.map((p) =>
        p.id === projectId
          ? {
              ...p,
              milestones: (p.milestones || []).map((m) =>
                m.id === milestoneId ? updatedMs : m
              ),
            }
          : p
      )
    );
    showToast(`Milestone "${updatedMs.name}" updated (${updatedMs.progress}%).`);
    return { ok: true, milestone: updatedMs };
  };

  const deleteProjectMilestone = (projectId, milestoneId) => {
    setProjects((prev) =>
      prev.map((p) =>
        p.id === projectId
          ? { ...p, milestones: (p.milestones || []).filter((m) => m.id !== milestoneId) }
          : p
      )
    );
    setProgressActivities((prev) =>
      prev.map((a) =>
        a.projectId === projectId && a.milestoneId === milestoneId
          ? { ...a, milestoneId: "" }
          : a
      )
    );
    showToast("Milestone removed and unlinked from activities.", "warning");
    return { ok: true };
  };

  const recordDailyProgressEntry = (payload) => {
    const projectId = payload.projectId || selectedProjectId;
    const activity = progressActivities.find(
      (a) => a.id === payload.activityId && a.projectId === projectId
    );
    if (!activity) return { ok: false, error: "Please select a valid project activity." };

    const todayStr = getLocalDateStr();
    const date = String(payload.date || todayStr).trim();
    if (!date) return { ok: false, error: "Entry date is required." };
    if (date > todayStr) {
      return {
        ok: false,
        error: "Daily progress entries cannot be recorded for a future date.",
      };
    }

    const workCompletedToday = String(payload.workCompletedToday || "").trim();
    if (!workCompletedToday) {
      return { ok: false, error: "Please describe the work completed today." };
    }

    const completion = Number(payload.completion);
    if (!Number.isFinite(completion) || completion < 0 || completion > 100) {
      return { ok: false, error: "Completion percentage must be between 0% and 100%." };
    }

    const qty =
      payload.quantityCompleted !== "" && payload.quantityCompleted !== undefined
        ? Number(payload.quantityCompleted)
        : 0;
    if (!Number.isFinite(qty) || qty < 0) {
      return { ok: false, error: "Quantity completed cannot be negative." };
    }

    const engineer = String(payload.responsibleEngineer || user.name).trim() || user.name;
    const roundedCompletion = Math.round(completion);
    const nextStatus =
      roundedCompletion >= 100
        ? "Completed"
        : activity.deadline && activity.deadline < todayStr
        ? "Delayed"
        : roundedCompletion > 0
        ? "In Progress"
        : "Pending";

    const updatedAct = {
      ...activity,
      completion: nextStatus === "Completed" ? 100 : roundedCompletion,
      status: nextStatus,
      actualCompletionDate: nextStatus === "Completed" ? date : "",
    };

    const nextActivities = progressActivities.map((a) =>
      a.id === activity.id ? updatedAct : a
    );
    setProgressActivities(nextActivities);
    syncProjectFromActivities(projectId, nextActivities, {
      snapshotDate: date,
      syncMilestoneId: activity.milestoneId || undefined,
    });

    const newEntry = {
      id: nextMonotonicId("DPR"),
      projectId,
      activityId: activity.id,
      activityName: activity.name,
      date,
      workCompletedToday,
      previousCompletion: activity.completion,
      completion: updatedAct.completion,
      quantityCompleted: qty,
      unit: qty > 0 ? payload.unit || "m²" : "",
      remarks: String(payload.remarks || "").trim(),
      responsibleEngineer: engineer,
      photoName: payload.photoName || "",
      createdAt: new Date().toISOString(),
    };

    setDailyProgressEntries((prev) => [newEntry, ...prev]);

    if (payload.photoDataUrl) {
      const photoRec = {
        id: nextMonotonicId("PHT"),
        projectId,
        activityId: activity.id,
        activityName: activity.name,
        uploadDate: date,
        caption: workCompletedToday,
        fileName: payload.photoName || `site-progress-${date}.jpg`,
        dataUrl: payload.photoDataUrl,
        uploadedBy: engineer,
      };
      setProgressPhotos((prev) => [photoRec, ...prev]);
    }

    const proj = projects.find((p) => p.id === projectId);
    setTodayActivities((prev) => [
      {
        id: `act-${Date.now()}`,
        title: `${activity.name} (${updatedAct.completion}%)`,
        meta: `${updatedAct.status} • ${date}`,
        status: updatedAct.status === "Completed" ? "Completed" : "In Progress",
        dotColor: updatedAct.status === "Completed" ? "green" : "blue",
        module: "Progress Tracker",
      },
      ...prev,
    ]);
    setRecentActivities((prev) => [
      {
        id: `rec-${Date.now()}`,
        module: "Progress Tracker",
        title: "Daily progress entry recorded",
        detail: `${proj?.name || projectId}: ${activity.name} updated to ${updatedAct.completion}% (${workCompletedToday})`,
        time: "Just now",
        user: engineer,
        tone: "cyan",
      },
      ...prev,
    ]);

    showToast(`Daily progress recorded for "${activity.name}" (${updatedAct.completion}%).`);
    return { ok: true, entry: newEntry };
  };

  const addProgressPhoto = (payload) => {
    if (!payload?.dataUrl) return { ok: false, error: "Please select an image file." };
    if (String(payload.dataUrl).length > 700000) {
      return {
        ok: false,
        error:
          "Photo payload exceeds safe browser LocalStorage limit (~450 KB). Please compress or choose a smaller image.",
      };
    }
    const projectId = payload.projectId || selectedProjectId;
    const act = progressActivities.find((a) => a.id === payload.activityId);
    const newPhoto = {
      id: nextMonotonicId("PHT"),
      projectId,
      activityId: act?.id || payload.activityId || "",
      activityName: act?.name || payload.activityName || "General Site",
      uploadDate: payload.uploadDate || getLocalDateStr(),
      caption: String(payload.caption || "Site progress photo").trim(),
      fileName: payload.fileName || "site-progress.jpg",
      dataUrl: payload.dataUrl,
      uploadedBy: payload.uploadedBy || user.name,
    };
    setProgressPhotos((prev) => [newPhoto, ...prev]);
    showToast("Site progress photo uploaded.");
    return { ok: true, photo: newPhoto };
  };

  const deleteProgressPhoto = (photoId) => {
    setProgressPhotos((prev) => prev.filter((p) => p.id !== photoId));
    showToast("Site progress photo removed.", "warning");
    return { ok: true };
  };

  const WEATHER_CACHE_TTL_MS = 10 * 60 * 1000;

  const refreshLiveWeather = useCallback(
    async (customPlace, options = {}) => {
      const targetProj = options.projectOverride || selectedProject;
      const isCustomLookup =
        typeof customPlace === "string" &&
        customPlace.trim().length > 0 &&
        normalizeLocationKey(customPlace) !== normalizeLocationKey(targetProj?.location);
      const place =
        (typeof customPlace === "string" && customPlace.trim()) ||
        targetProj?.location?.trim() ||
        "";
      const parsedPlace = parseLocationParts(place);
      const locKey = normalizeLocationKey(place);
      const projCacheId = isCustomLookup ? "__custom__" : targetProj?.id || "__global__";
      const cacheKey = `${projCacheId}::${locKey}`;
      const force = options.force !== undefined ? Boolean(options.force) : true;
      const silent = Boolean(options.silent);

      if (!place) {
        setWeatherError("Site location is empty.");
        setWeatherNote("Enter or edit project location to fetch live Open-Meteo weather.");
        return { ok: false, error: "Site location is empty." };
      }

      const cachedEntry = weatherCacheRef.current[cacheKey];
      const nowMs = Date.now();
      if (!force && cachedEntry && nowMs - cachedEntry.cachedAtMs < WEATHER_CACHE_TTL_MS) {
        const cachedData = {
          ...cachedEntry.data,
          weatherStatus: "live",
          isDemo: false,
          isStale: false,
        };
        setWeather(cachedData);
        setWeatherError("");
        setWeatherNote(
          `Cached live Open-Meteo reading for ${cachedData.place} (auto-synced).`
        );
        return { ok: true, cached: true, weather: cachedData };
      }

      weatherAbortRef.current?.abort();
      const controller = new AbortController();
      weatherAbortRef.current = controller;
      weatherReqSeqRef.current += 1;
      const reqId = weatherReqSeqRef.current;

      // Immediately scope the displayed site name when switching projects so Project A's
      // live readings are never displayed under Project B's identity while fetching.
      if (!cachedEntry || weather.projectId !== projCacheId || normalizeLocationKey(weather.requestedLocation) !== locKey) {
        const fallbackRegion = parsedPlace.parts.slice(1).join(", ");
        setWeather({
          ...INITIAL_WEATHER,
          city: parsedPlace.city || place,
          region: fallbackRegion,
          place,
          forecast: [],
          requestedLocation: place,
          projectId: projCacheId,
          weatherStatus: "sample",
          isDemo: true,
          isStale: false,
          fetchedAt: "",
        });
      }

      setWeatherLoading(true);
      setWeatherNote("");
      setWeatherError("");

      try {
        const cachedGeo = geoCacheRef.current[locKey] || null;
        const live = await fetchWeather(place, {
          signal: controller.signal,
          resolvedLocation: cachedGeo,
        });

        if (reqId !== weatherReqSeqRef.current || controller.signal.aborted) {
          return { ok: false, aborted: true };
        }

        geoCacheRef.current[locKey] = {
          name: live.city,
          admin1: live.admin1,
          admin2: live.admin2,
          country: live.country,
          countryCode: live.countryCode,
          latitude: live.latitude,
          longitude: live.longitude,
          requestedLocation: place,
        };

        const nextWeather = {
          city: live.city || live.place.split(",")[0],
          region: live.region || live.place.split(",").slice(1).join(", ").trim(),
          country: live.country || "",
          countryCode: live.countryCode || "",
          latitude: live.latitude,
          longitude: live.longitude,
          place: live.place,
          requestedLocation: place,
          projectId: projCacheId,
          temperature: Math.round(live.temperature),
          condition: live.condition,
          humidity: live.humidity,
          precipitation: live.precipitation ?? 0,
          windSpeed: live.windSpeed ?? 0,
          rainForecast: live.precipitation > 0 ? `${live.precipitation} mm active` : "Dry conditions",
          forecast: live.forecast || [],
          precautions: live.precautions || [],
          alert: live.precautions?.[0] || "Standard curing protocol active.",
          fetchedAt: live.fetchedAt || new Date().toISOString(),
          weatherStatus: "live",
          isDemo: false,
          isStale: false,
        };

        weatherCacheRef.current[cacheKey] = {
          data: nextWeather,
          cachedAtMs: Date.now(),
        };

        setWeather(nextWeather);
        setCuringLastUpdated(new Date().toISOString());
        setWeatherNote("");
        setWeatherError("");
        if (!silent) {
          showToast(`Live Open-Meteo weather loaded for ${live.place}.`);
        }
        return { ok: true, weather: nextWeather };
      } catch (err) {
        if (
          err?.name === "AbortError" ||
          reqId !== weatherReqSeqRef.current ||
          controller.signal.aborted
        ) {
          return { ok: false, aborted: true };
        }

        const reason = err?.message || "Weather service unreachable";
        const previousForSameSite = weatherCacheRef.current[cacheKey];

        if (previousForSameSite?.data) {
          setWeather({
            ...previousForSameSite.data,
            weatherStatus: "stale",
            isDemo: false,
            isStale: true,
          });
          setWeatherError(reason);
          setWeatherNote(
            `Refresh failed (${reason}) — showing STALE cached weather from ${previousForSameSite.data.place}.`
          );
        } else {
          const fallbackRegion = parsedPlace.parts.slice(1).join(", ");
          setWeather({
            ...INITIAL_WEATHER,
            city: parsedPlace.city || place,
            region: fallbackRegion,
            place,
            forecast: [],
            requestedLocation: place,
            projectId: projCacheId,
            weatherStatus: "sample",
            isDemo: true,
            isStale: false,
            fetchedAt: "",
          });
          setWeatherError(reason);
          setWeatherNote(
            `Live weather failed (${reason}) — displaying SAMPLE/DEMO fallback data (not live telemetry).`
          );
        }

        if (!silent) {
          showToast(`Weather lookup failed (${reason}).`, "warning");
        }
        return { ok: false, error: reason };
      } finally {
        if (reqId === weatherReqSeqRef.current) {
          setWeatherLoading(false);
        }
      }
    },
    [selectedProject, weather.projectId, weather.requestedLocation]
  );

  // Automatic weather synchronization on app launch, selected project change, or location edit
  const activeProjectIdForWeather = selectedProject?.id || "";
  const activeProjectLocationForWeather = selectedProject?.location || "";
  useEffect(() => {
    if (!activeProjectIdForWeather || !activeProjectLocationForWeather) return;
    refreshLiveWeather(activeProjectLocationForWeather, {
      force: false,
      silent: true,
      projectOverride: selectedProject,
    });
    return () => {
      weatherAbortRef.current?.abort();
    };
  }, [activeProjectIdForWeather, activeProjectLocationForWeather]);

  const resetDemoData = () => {
    localStorage.removeItem(STORAGE_KEY);
    localStorage.removeItem(CORRUPTED_BACKUP_KEY);
    geoCacheRef.current = {};
    weatherCacheRef.current = {};
    setStorageError("");
    setUser(INITIAL_USER);
    setIsAuthenticated(true);
    setProjects(INITIAL_PROJECTS);
    setSelectedProjectId(INITIAL_PROJECTS[0].id);
    setMaterials(INITIAL_MATERIALS);
    setSuppliers(INITIAL_SUPPLIERS);
    setMaterialTransactions(INITIAL_MATERIAL_TRANSACTIONS);
    setPurchaseOrders(INITIAL_PURCHASE_ORDERS);
    setMaterialUsageLogs(INITIAL_MATERIAL_USAGE_LOGS);
    setMaterialPlans(INITIAL_MATERIAL_PLANS);
    setWorkers(INITIAL_WORKERS);
    setMachinery(INITIAL_MACHINERY);
    setAttendanceRecords(generateInitialAttendanceRecords(INITIAL_WORKERS));
    setWorkAllocations(INITIAL_WORK_ALLOCATIONS);
    setTodayActivities(INITIAL_TODAY_ACTIVITIES);
    setRecentActivities(INITIAL_RECENT_ACTIVITIES);
    setAlerts(INITIAL_ALERTS);
    setSurveyRecords(INITIAL_SURVEY_RECORDS);
    setBenchmarks(INITIAL_BENCHMARKS);
    setElevationCalculations(INITIAL_ELEVATION_CALCS);
    setSurveyActivities(INITIAL_SURVEY_ACTIVITIES);
    setAnomalyToleranceRL(15.0);
    setWeather({
      ...INITIAL_WEATHER,
      city: parseLocationParts(INITIAL_PROJECTS[0]?.location).city || INITIAL_WEATHER.city,
      region: parseLocationParts(INITIAL_PROJECTS[0]?.location).parts.slice(1).join(", "),
      weatherStatus: "sample",
      isDemo: true,
      isStale: false,
    });
    setWeatherNote("");
    setWeatherError("");
    setCuringPours(INITIAL_CURING_POURS);
    setCuringSchedules(INITIAL_CURING_SCHEDULES);
    setCuringTasks(INITIAL_CURING_TASKS);
    setCuringActivityLogs(INITIAL_CURING_ACTIVITY_LOGS);
    setCuringAlertsResolvedMap({});
    setCuringLastUpdated(new Date().toISOString());
    setProgressActivities(INITIAL_PROGRESS_ACTIVITIES);
    setDailyProgressEntries(INITIAL_DAILY_PROGRESS_ENTRIES);
    setProgressPhotos(INITIAL_PROGRESS_PHOTOS);
    setProgressSnapshots(INITIAL_PROGRESS_SNAPSHOTS);
    showToast("Workspace reset to default BUILDORA demo data.");
  };

  return (
    <BuildWiseContext.Provider
      value={{
        user,
        setUser,
        isAuthenticated,
        setIsAuthenticated,
        authSession,
        loginDemo,
        logout,
        projects,
        selectedProject,
        selectedProjectId,
        setSelectedProjectId,
        materials,
        suppliers,
        materialTransactions,
        purchaseOrders,
        materialUsageLogs,
        materialPlans,
        materialKpis,
        workers,
        machinery,
        attendanceRecords,
        workAllocations,
        workforce,
        todayActivities,
        recentActivities,
        alerts,
        unresolvedAlerts,
        weather,
        weatherLoading,
        weatherNote,
        weatherError,
        curingPours,
        curingSchedules,
        curingTasks,
        curingActivityLogs,
        curingAlerts,
        curingSummary,
        curingLastUpdated,
        progressActivities,
        dailyProgressEntries,
        progressPhotos,
        progressSnapshots,
        kpis,
        surveyRecords,
        benchmarks,
        elevationCalculations,
        surveyActivities,
        surveyAnomalies,
        surveyKpis,
        anomalyToleranceRL,
        setAnomalyToleranceRL,
        toast,
        setToast,
        showToast,
        storageError,
        dismissStorageError,
        exportWorkspaceBackup,
        previewWorkspaceBackup,
        importWorkspaceBackup,
        clearCuringPhotos,
        clearProgressPhotos,
        addProject,
        updateProject,
        addProgressActivity,
        updateProgressActivity,
        deleteProgressActivity,
        addProjectMilestone,
        updateProjectMilestone,
        deleteProjectMilestone,
        recordDailyProgressEntry,
        addProgressPhoto,
        deleteProgressPhoto,
        recordMeasurement,
        addSurveyRecord,
        updateSurveyRecord,
        deleteSurveyRecord,
        addBenchmark,
        updateBenchmark,
        deleteBenchmark,
        saveElevationCalculation,
        deleteElevationCalculation,
        logSurveyActivity,
        addMaterialItem,
        updateMaterialItem,
        deleteMaterialItem,
        recordStockInward,
        recordStockOutward,
        recordMaterialReturn,
        createPurchaseOrder,
        updatePurchaseOrder,
        receivePurchaseOrderMaterial,
        addSupplier,
        updateSupplier,
        deleteSupplier,
        recordMaterialUsageOrWastage,
        addMaterialPlan,
        updateMaterialPlan,
        deleteMaterialPlan,
        addOrUpdateMaterial,
        addWorker,
        updateWorker,
        deleteWorker,
        addMachinery,
        updateMachinery,
        deleteMachinery,
        markWorkerAttendance,
        updateWorkerAttendanceRecord,
        upsertDailyWorkerAttendance,
        addWorkAllocation,
        updateWorkAllocation,
        deleteWorkAllocation,
        updateAttendance,
        addCuringPour,
        updateCuringPour,
        deleteCuringPour,
        generateAndSaveCuringSchedule,
        approveCuringSchedule,
        updateCuringSchedule,
        addCuringActivityLog,
        updateCuringActivityLog,
        deleteCuringActivityLog,
        resolveCuringAlert,
        reopenCuringAlert,
        logCuringActivity,
        resolveAlert,
        refreshLiveWeather,
        resetDemoData,
      }}
    >
      {children}
    </BuildWiseContext.Provider>
  );
}

export function useBuildWise() {
  const ctx = useContext(BuildWiseContext);
  if (!ctx) throw new Error("useBuildWise must be used inside BuildWiseProvider");
  return ctx;
}
