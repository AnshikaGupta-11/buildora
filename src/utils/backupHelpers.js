/**
 * Validation & preview helpers for BuildWise workspace JSON backups.
 */

export const BACKUP_SCHEMA_VERSION = 1;

const REQUIRED_ARRAY_KEYS = ["projects", "materials", "workers", "surveyRecords"];
const OPTIONAL_ARRAY_KEYS = [
  "suppliers",
  "materialTransactions",
  "purchaseOrders",
  "materialUsageLogs",
  "materialPlans",
  "machinery",
  "attendanceRecords",
  "workAllocations",
  "todayActivities",
  "recentActivities",
  "alerts",
  "benchmarks",
  "elevationCalculations",
  "surveyActivities",
  "curingPours",
  "curingSchedules",
  "curingTasks",
  "curingActivityLogs",
  "progressActivities",
  "dailyProgressEntries",
  "progressPhotos",
  "progressSnapshots",
];

export function validateAndSummarizeBackup(input) {
  let parsed = input;
  if (typeof input === "string") {
    try {
      parsed = JSON.parse(input);
    } catch {
      return {
        ok: false,
        error: "Invalid JSON file. Could not parse backup contents.",
      };
    }
  }

  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    return {
      ok: false,
      error: "Backup payload must be a valid JSON object.",
    };
  }

  // Support either { platform: "BuildWise", ...collections } or wrapped { data: ... }
  const data =
    parsed.data && typeof parsed.data === "object" && !Array.isArray(parsed.data) && !parsed.projects
      ? parsed.data
      : parsed;

  if (parsed.platform && parsed.platform !== "BuildWise") {
    return {
      ok: false,
      error: `Unsupported backup platform "${parsed.platform}". Expected "BuildWise".`,
    };
  }

  for (const key of REQUIRED_ARRAY_KEYS) {
    if (!Array.isArray(data[key])) {
      return {
        ok: false,
        error: `Invalid backup schema: missing or invalid "${key}" collection.`,
      };
    }
  }

  if (data.projects.length === 0) {
    return {
      ok: false,
      error: "Backup must contain at least one construction project.",
    };
  }

  for (const proj of data.projects) {
    if (!proj || typeof proj !== "object" || !proj.id || !proj.name) {
      return {
        ok: false,
        error: "Backup contains invalid project records (missing id or name).",
      };
    }
  }

  for (const key of OPTIONAL_ARRAY_KEYS) {
    if (data[key] !== undefined && !Array.isArray(data[key])) {
      return {
        ok: false,
        error: `Invalid backup schema: "${key}" must be an array when present.`,
      };
    }
  }

  const summary = {
    schemaVersion: Number(parsed.schemaVersion) || BACKUP_SCHEMA_VERSION,
    exportedAt: parsed.exportedAt || data.exportedAt || "",
    projectsCount: data.projects.length,
    surveysCount: data.surveyRecords.length,
    materialsCount: data.materials.length,
    workersCount: data.workers.length,
    curingPoursCount: Array.isArray(data.curingPours) ? data.curingPours.length : 0,
    progressActivitiesCount: Array.isArray(data.progressActivities)
      ? data.progressActivities.length
      : 0,
  };

  return {
    ok: true,
    data,
    summary,
  };
}
