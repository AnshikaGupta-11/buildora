import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  CheckCircle2,
  Database,
  Download,
  FileJson,
  HardDrive,
  RotateCcw,
  ShieldAlert,
  Trash2,
  Upload,
  UserCheck,
} from "lucide-react";
import { useBuildWise } from "../../context/BuildWiseContext";

export default function SettingsCenter() {
  const {
    user,
    setUser,
    authSession,
    projects,
    surveyRecords,
    materials,
    workers,
    curingPours,
    progressActivities,
    progressPhotos,
    curingActivityLogs,
    exportWorkspaceBackup,
    previewWorkspaceBackup,
    importWorkspaceBackup,
    clearCuringPhotos,
    clearProgressPhotos,
    resetDemoData,
    showToast,
  } = useBuildWise();

  const [nameInput, setNameInput] = useState(user.name || "");
  const [emailInput, setEmailInput] = useState(user.email || "");
  const [roleInput, setRoleInput] = useState(user.designation || "");
  const [confirmReset, setConfirmReset] = useState(false);

  const fileInputRef = useRef(null);
  const [pendingBackupRaw, setPendingBackupRaw] = useState("");
  const [pendingBackupName, setPendingBackupName] = useState("");
  const [backupPreview, setBackupPreview] = useState(null);
  const [backupError, setBackupError] = useState("");

  useEffect(() => {
    setNameInput(user.name || "");
    setEmailInput(user.email || "");
    setRoleInput(user.designation || "");
  }, [user.name, user.email, user.designation]);

  const storageUsageKb = useMemo(() => {
    try {
      const raw = localStorage.getItem("buildwise_platform_state_v1") || "";
      return (raw.length / 1024).toFixed(1);
    } catch {
      return "—";
    }
  }, [projects, surveyRecords, materials, workers, curingPours, progressActivities, progressPhotos]);

  const curingPhotoCount = useMemo(
    () => curingActivityLogs.filter((l) => Boolean(l.photoDataUrl)).length,
    [curingActivityLogs]
  );

  const handleSaveProfile = (e) => {
    e.preventDefault();
    if (!nameInput.trim()) {
      showToast("Full name cannot be empty.", "warning");
      return;
    }
    const emailTrim = emailInput.trim();
    if (!emailTrim || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailTrim)) {
      showToast("Enter a valid workspace email address.", "warning");
      return;
    }
    const parts = nameInput.trim().split(/\s+/);
    const initials = parts
      .slice(0, 2)
      .map((p) => p[0].toUpperCase())
      .join("");
    setUser({
      ...user,
      name: nameInput.trim(),
      firstName: parts[0],
      email: emailTrim,
      designation: roleInput.trim() || "Site Manager",
      avatarInitials: initials || "AG",
    });
    showToast("Profile settings updated.");
  };

  const handleSelectBackupFile = (e) => {
    const file = e.target.files?.[0];
    setBackupError("");
    setBackupPreview(null);
    setPendingBackupRaw("");
    setPendingBackupName("");
    if (!file) return;

    if (!file.name.toLowerCase().endsWith(".json") && file.type !== "application/json") {
      setBackupError("Invalid file type. Please upload a .json BUILDORA backup file.");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setBackupError("Backup file exceeds the 5 MB browser safety limit.");
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const text = String(reader.result || "");
      const check = previewWorkspaceBackup(text);
      if (!check.ok) {
        setBackupError(check.error || "Backup validation failed.");
        return;
      }
      setPendingBackupRaw(text);
      setPendingBackupName(file.name);
      setBackupPreview(check.summary);
    };
    reader.onerror = () => {
      setBackupError("Unable to read selected JSON file.");
    };
    reader.readAsText(file);
  };

  const handleConfirmRestore = () => {
    if (!pendingBackupRaw) return;
    const res = importWorkspaceBackup(pendingBackupRaw);
    if (!res?.ok) {
      setBackupError(res?.error || "Restore failed.");
      return;
    }
    setPendingBackupRaw("");
    setPendingBackupName("");
    setBackupPreview(null);
    setBackupError("");
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const handleCancelRestore = () => {
    setPendingBackupRaw("");
    setPendingBackupName("");
    setBackupPreview(null);
    setBackupError("");
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
      {/* 1. Profile & Demo Auth Settings */}
      <form onSubmit={handleSaveProfile} className="bw-glass-card rounded-[24px] p-6">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-base font-bold text-slate-800">
              Profile &amp; Role Settings
            </h2>
            <p className="mt-0.5 text-xs font-medium text-slate-500">
              Changes reflect immediately across the Dashboard, Reports, and Sidebar
            </p>
          </div>
          <UserCheck className="h-5 w-5 text-[#1b3b6f]" />
        </div>

        <div className="mt-4 flex flex-col gap-3">
          <div>
            <label className="block text-xs font-bold text-slate-600">Full Name</label>
            <input
              required
              value={nameInput}
              onChange={(e) => setNameInput(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-800 outline-none focus:border-blue-500"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-600">Workspace Email</label>
            <input
              type="email"
              required
              value={emailInput}
              onChange={(e) => setEmailInput(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-800 outline-none focus:border-blue-500"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-600">Designation</label>
            <input
              required
              value={roleInput}
              onChange={(e) => setRoleInput(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-800 outline-none focus:border-blue-500"
            />
          </div>
          <button
            type="submit"
            className="mt-1 self-start rounded-xl bg-[#1b3b6f] px-4 py-2 text-xs font-bold text-white hover:bg-[#234b8e]"
          >
            Save Profile
          </button>
        </div>

        <div className="mt-4 rounded-xl border border-amber-200/80 bg-amber-50/70 p-3 text-[11px] text-amber-950">
          <div className="flex items-center gap-1.5 font-bold">
            <ShieldAlert className="h-3.5 w-3.5 text-amber-700" />
            Educational Prototype Auth Mode
          </div>
          <p className="mt-1 text-slate-600">
            Active Session: <strong>{authSession?.email || user.email}</strong> (client-side
            localStorage demo mode — not production backend authentication).
          </p>
        </div>
      </form>

      {/* 2. Workspace Info & Storage Telemetry */}
      <div className="bw-glass-card flex flex-col justify-between rounded-[24px] p-6">
        <div>
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-base font-bold text-slate-800">
                Workspace Information
              </h2>
              <p className="mt-0.5 text-xs font-medium text-slate-500">
                Live persistent store summary across all five integrated modules
              </p>
            </div>
            <Database className="h-5 w-5 text-emerald-700" />
          </div>

          <div className="mt-4 grid grid-cols-3 gap-2.5 text-center">
            <div className="rounded-xl bg-slate-50 p-2.5">
              <div className="font-display text-base font-extrabold text-slate-900">
                {projects.length}
              </div>
              <div className="text-[10.5px] font-bold text-slate-500">Projects</div>
            </div>
            <div className="rounded-xl bg-slate-50 p-2.5">
              <div className="font-display text-base font-extrabold text-slate-900">
                {surveyRecords.length}
              </div>
              <div className="text-[10.5px] font-bold text-slate-500">Surveys</div>
            </div>
            <div className="rounded-xl bg-slate-50 p-2.5">
              <div className="font-display text-base font-extrabold text-slate-900">
                {materials.length}
              </div>
              <div className="text-[10.5px] font-bold text-slate-500">Materials</div>
            </div>
            <div className="rounded-xl bg-slate-50 p-2.5">
              <div className="font-display text-base font-extrabold text-slate-900">
                {workers.length}
              </div>
              <div className="text-[10.5px] font-bold text-slate-500">Workers</div>
            </div>
            <div className="rounded-xl bg-slate-50 p-2.5">
              <div className="font-display text-base font-extrabold text-slate-900">
                {curingPours.length}
              </div>
              <div className="text-[10.5px] font-bold text-slate-500">Curing Pours</div>
            </div>
            <div className="rounded-xl bg-slate-50 p-2.5">
              <div className="font-display text-base font-extrabold text-slate-900">
                {progressActivities.length}
              </div>
              <div className="text-[10.5px] font-bold text-slate-500">Activities</div>
            </div>
          </div>

          <div className="mt-4 flex items-center justify-between rounded-xl border border-slate-100 bg-white/85 px-3 py-2 text-xs">
            <span className="flex items-center gap-1.5 font-semibold text-slate-600">
              <HardDrive className="h-4 w-4 text-slate-400" />
              Browser LocalStorage Footprint
            </span>
            <strong className="text-slate-900">{storageUsageKb} KB</strong>
          </div>
        </div>

        {(curingPhotoCount > 0 || progressPhotos.length > 0) && (
          <div className="mt-4 flex flex-wrap gap-2 border-t border-slate-100 pt-3">
            {curingPhotoCount > 0 && (
              <button
                type="button"
                onClick={clearCuringPhotos}
                className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-[11px] font-bold text-slate-600 hover:bg-slate-50"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Clear {curingPhotoCount} Curing Photos
              </button>
            )}
            {progressPhotos.length > 0 && (
              <button
                type="button"
                onClick={clearProgressPhotos}
                className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-[11px] font-bold text-slate-600 hover:bg-slate-50"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Clear {progressPhotos.length} Progress Photos
              </button>
            )}
          </div>
        )}
      </div>

      {/* 3. JSON Backup Export & Safe Restore / Import */}
      <div className="bw-glass-card rounded-[24px] p-6 lg:col-span-2">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-base font-bold text-slate-800">
              Workspace JSON Backup &amp; Safe Restore
            </h2>
            <p className="mt-0.5 text-xs font-medium text-slate-500">
              Export all five modules to a portable JSON snapshot, or upload a validated backup with
              preview, schema check, confirmation, and automatic pre-restore recovery rollback.
            </p>
          </div>
          <button
            type="button"
            onClick={exportWorkspaceBackup}
            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-700 px-4 py-2 text-xs font-bold text-white shadow-xs hover:bg-emerald-800"
          >
            <Download className="h-4 w-4" />
            Export JSON Backup
          </button>
        </div>

        <div className="mt-4 rounded-2xl border border-dashed border-slate-200 bg-slate-50/70 p-4">
          <label
            htmlFor="bw-backup-upload"
            className="block text-xs font-bold text-slate-700"
          >
            Restore Workspace from JSON Backup
          </label>
          <div className="mt-2 flex flex-wrap items-center gap-3">
            <input
              id="bw-backup-upload"
              ref={fileInputRef}
              type="file"
              accept=".json,application/json"
              onChange={handleSelectBackupFile}
              className="text-xs font-medium text-slate-600 file:mr-3 file:rounded-xl file:border file:border-slate-200 file:bg-white file:px-3 file:py-1.5 file:text-xs file:font-bold file:text-[#1b3b6f] hover:file:bg-blue-50"
            />
          </div>

          {backupError && (
            <div
              role="alert"
              className="mt-3 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-bold text-rose-700"
            >
              {backupError}
            </div>
          )}

          {backupPreview && (
            <div className="mt-3 rounded-2xl border border-emerald-200 bg-white p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs font-extrabold text-emerald-900">
                  <FileJson className="h-4 w-4 text-emerald-700" />
                  Validated Backup Preview: {pendingBackupName}
                </div>
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-[10.5px] font-bold text-emerald-800">
                  <CheckCircle2 className="h-3 w-3" />
                  Schema v{backupPreview.schemaVersion} Valid
                </span>
              </div>

              <div className="mt-2 grid grid-cols-2 gap-2 text-xs sm:grid-cols-6">
                <div className="rounded-lg bg-slate-50 p-2">
                  <div className="text-[10px] text-slate-500">Projects</div>
                  <strong>{backupPreview.projectsCount}</strong>
                </div>
                <div className="rounded-lg bg-slate-50 p-2">
                  <div className="text-[10px] text-slate-500">Surveys</div>
                  <strong>{backupPreview.surveysCount}</strong>
                </div>
                <div className="rounded-lg bg-slate-50 p-2">
                  <div className="text-[10px] text-slate-500">Materials</div>
                  <strong>{backupPreview.materialsCount}</strong>
                </div>
                <div className="rounded-lg bg-slate-50 p-2">
                  <div className="text-[10px] text-slate-500">Workers</div>
                  <strong>{backupPreview.workersCount}</strong>
                </div>
                <div className="rounded-lg bg-slate-50 p-2">
                  <div className="text-[10px] text-slate-500">Curing Pours</div>
                  <strong>{backupPreview.curingPoursCount}</strong>
                </div>
                <div className="rounded-lg bg-slate-50 p-2">
                  <div className="text-[10px] text-slate-500">Activities</div>
                  <strong>{backupPreview.progressActivitiesCount}</strong>
                </div>
              </div>

              <p className="mt-2 text-[11px] font-medium text-slate-500">
                {backupPreview.exportedAt
                  ? `Exported at: ${new Date(backupPreview.exportedAt).toLocaleString()}. `
                  : ""}
                A pre-restore snapshot of your current workspace will be preserved automatically before
                applying this backup.
              </p>

              <div className="mt-3 flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleConfirmRestore}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#1b3b6f] px-4 py-2 text-xs font-bold text-white hover:bg-[#234b8e]"
                >
                  <Upload className="h-3.5 w-3.5" />
                  Confirm &amp; Restore Workspace
                </button>
                <button
                  type="button"
                  onClick={handleCancelRestore}
                  className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* 4. Reset Demo Data */}
      <div className="bw-glass-card flex flex-wrap items-center justify-between gap-4 rounded-[24px] p-6 lg:col-span-2">
        <div>
          <h2 className="font-display text-base font-bold text-slate-800">
            Reset Workspace to Demo Seed Dataset
          </h2>
          <p className="mt-0.5 text-xs font-medium text-slate-500">
            Clears browser localStorage and restores default sample data across all five modules.
          </p>
        </div>

        {confirmReset ? (
          <div className="flex flex-wrap items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2">
            <span className="text-xs font-bold text-rose-800">
              Confirm resetting all workspace records?
            </span>
            <button
              type="button"
              onClick={() => {
                resetDemoData();
                setConfirmReset(false);
              }}
              className="rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-rose-700"
            >
              Confirm Reset
            </button>
            <button
              type="button"
              onClick={() => setConfirmReset(false)}
              className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-600 hover:bg-slate-50"
            >
              Cancel
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setConfirmReset(true)}
            className="inline-flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2 text-xs font-bold text-rose-700 hover:bg-rose-100"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset Demo Data
          </button>
        )}
      </div>
    </div>
  );
}
