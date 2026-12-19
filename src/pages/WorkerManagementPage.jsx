import React, { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import {
  BarChart3,
  CalendarCheck,
  ClipboardCheck,
  Truck,
  Users,
} from "lucide-react";
import { useBuildWise } from "../context/BuildWiseContext";
import { WorkerHeroIcon } from "../components/workers/WorkerArtwork";
import WorkerDashboard from "../components/workers/WorkerDashboard";
import {
  AttendanceSection,
  MachinerySection,
  PerformanceSection,
  WorkAllocationSection,
} from "../components/workers/WorkerSubModules";
import {
  ConfirmDeleteWorkerEntityModal,
  MachineryDetailModal,
  MachineryFormModal,
  MarkAttendanceModal,
  WorkAllocationModal,
  WorkerFormModal,
  WorkerProfileModal,
} from "../components/workers/WorkerModals";

const WORKER_TABS = [
  { id: "workers", label: "Workers", icon: Users },
  { id: "machinery", label: "Machinery", icon: Truck },
  { id: "attendance", label: "Attendance", icon: CalendarCheck },
  { id: "allocation", label: "Work Allocation", icon: ClipboardCheck },
  { id: "performance", label: "Performance", icon: BarChart3 },
];

export default function WorkerManagementPage() {
  const {
    projects,
    selectedProjectId,
    setSelectedProjectId,
    workers,
    machinery,
    attendanceRecords,
    workAllocations,
    deleteWorker,
    deleteMachinery,
    upsertDailyWorkerAttendance,
    updateWorkAllocation,
    deleteWorkAllocation,
    showToast,
  } = useBuildWise();

  const [searchParams, setSearchParams] = useSearchParams();
  const paramTab = searchParams.get("tab") || "workers";
  const paramQuery = searchParams.get("q") || "";

  const [activeTab, setActiveTab] = useState(
    WORKER_TABS.some((t) => t.id === paramTab) ? paramTab : "workers"
  );
  const [projectScope, setProjectScope] = useState(selectedProjectId || "ALL");
  const [machineryCategoryPreselect, setMachineryCategoryPreselect] = useState("All");

  // Sync projectScope when global selectedProjectId changes
  useEffect(() => {
    if (selectedProjectId) {
      setProjectScope(selectedProjectId);
    }
  }, [selectedProjectId]);

  // Sync URL ?tab= when navigating via Header search, Sidebar, or Browser Back/Forward
  useEffect(() => {
    const t = searchParams.get("tab");
    const nextTab = t && WORKER_TABS.some((item) => item.id === t) ? t : "workers";
    setActiveTab(nextTab);
  }, [searchParams]);

  const switchTab = (tabId) => {
    setActiveTab(tabId);
    if (tabId === "workers") setSearchParams({});
    else setSearchParams({ tab: tabId });
  };

  // Modals State
  const [workerForm, setWorkerForm] = useState({ open: false, editing: null });
  const [viewingWorker, setViewingWorker] = useState(null);
  const [machineryForm, setMachineryForm] = useState({ open: false, editing: null });
  const [viewingMachine, setViewingMachine] = useState(null);
  const [attendanceModal, setAttendanceModal] = useState({
    open: false,
    editingRecord: null,
    defaultDate: null,
  });
  const [allocationModal, setAllocationModal] = useState({ open: false, editing: null });
  const [deleteTarget, setDeleteTarget] = useState(null);

  // Project-scoped datasets
  const scopedWorkers = useMemo(
    () =>
      projectScope === "ALL"
        ? workers
        : workers.filter((w) => w.projectId === projectScope),
    [workers, projectScope]
  );

  const scopedMachinery = useMemo(
    () =>
      projectScope === "ALL"
        ? machinery
        : machinery.filter((m) => m.projectId === projectScope),
    [machinery, projectScope]
  );

  const scopedAllocations = useMemo(
    () =>
      projectScope === "ALL"
        ? workAllocations
        : workAllocations.filter((t) => t.projectId === projectScope),
    [workAllocations, projectScope]
  );

  const handleProjectScopeChange = (val) => {
    setProjectScope(val);
    if (val !== "ALL") {
      setSelectedProjectId(val);
    }
  };

  const handleConfirmDelete = () => {
    if (!deleteTarget) return;
    if (deleteTarget.kind === "Worker") {
      deleteWorker(deleteTarget.id);
    } else if (deleteTarget.kind === "Machinery") {
      deleteMachinery(deleteTarget.id);
    } else if (deleteTarget.kind === "Work Allocation") {
      deleteWorkAllocation(deleteTarget.id);
    }
    setDeleteTarget(null);
  };

  return (
    <div className="mt-3 flex flex-col gap-4 pb-8">
      {/* =====================================================================
          HERO BANNER WITH 5 MODULE NAVIGATION TABS & PROJECT SELECTOR
          ===================================================================== */}
      <section className="bw-glass-card relative overflow-hidden rounded-[26px] px-5 py-5 sm:px-6 sm:py-5">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 right-0 hidden w-[52%] overflow-hidden md:block"
        >
          <img
            src="/assets/survey-banner.jpg"
            alt=""
            className="h-full w-full object-cover object-right opacity-55"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#f3f5ff] via-[#f3f5ff]/85 to-[#f3f5ff]/45" />
        </div>

        <div className="relative z-10 flex flex-col justify-between gap-4 xl:flex-row xl:items-center">
          <div className="flex items-start gap-4 sm:items-center">
            <WorkerHeroIcon />
            <div>
              <div className="flex flex-wrap items-center gap-2.5">
                <h1 className="font-display text-2xl font-extrabold tracking-tight text-slate-900 sm:text-[28px]">
                  Worker Management
                </h1>
                <select
                  value={projectScope}
                  onChange={(e) => handleProjectScopeChange(e.target.value)}
                  aria-label="Filter Worker Management by Project"
                  className="rounded-xl border border-violet-200/90 bg-white/95 px-3 py-1 text-xs font-bold text-[#1b3b6f] shadow-2xs outline-none focus:border-violet-400"
                >
                  <option value="ALL">All Projects ({projects.length} Sites)</option>
                  {projects.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
              </div>
              <p className="mt-0.5 text-xs font-medium text-slate-600 sm:text-[13.5px]">
                Manage your workforce, machinery, attendance, and assign tasks efficiently.
              </p>
            </div>
          </div>

          {/* 5 Module Tabs (Workers, Machinery, Attendance, Work Allocation, Performance) */}
          <nav
            aria-label="Worker Management Sections"
            className="no-print flex flex-wrap items-center gap-1.5 rounded-2xl border border-white/90 bg-white/85 p-1.5 shadow-sm backdrop-blur-md"
          >
            {WORKER_TABS.map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    if (tab.id === "machinery") setMachineryCategoryPreselect("All");
                    switchTab(tab.id);
                  }}
                  className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition ${
                    isActive
                      ? "bg-gradient-to-r from-[#4c1d95] to-[#6d28d9] text-white shadow-sm"
                      : "text-slate-600 hover:bg-violet-50 hover:text-violet-800"
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </nav>
        </div>
      </section>

      {/* =====================================================================
          ACTIVE TAB CONTENT
          ===================================================================== */}
      {activeTab === "workers" && (
        <WorkerDashboard
          scopedWorkers={scopedWorkers}
          scopedMachinery={scopedMachinery}
          scopedAllocations={scopedAllocations}
          attendanceRecords={attendanceRecords}
          initialSearch={paramQuery}
          onSwitchTab={switchTab}
          onOpenAddWorker={() => setWorkerForm({ open: true, editing: null })}
          onViewWorker={(w) => setViewingWorker(w)}
          onEditWorker={(w) => setWorkerForm({ open: true, editing: w })}
          onDeleteWorker={(w) =>
            setDeleteTarget({
              kind: "Worker",
              id: w.id,
              label: `${w.fullName} (${w.id})`,
            })
          }
          onOpenAddMachine={() => setMachineryForm({ open: true, editing: null })}
          onOpenMarkAttendance={() =>
            setAttendanceModal({ open: true, editingRecord: null, defaultDate: null })
          }
          onOpenAssignWork={() => setAllocationModal({ open: true, editing: null })}
          onSelectMachineryCategory={(cat) => setMachineryCategoryPreselect(cat)}
          onShowToast={showToast}
        />
      )}

      {activeTab === "machinery" && (
        <MachinerySection
          scopedMachinery={scopedMachinery}
          initialCategory={machineryCategoryPreselect}
          initialSearch={paramQuery}
          onOpenAddMachine={() => setMachineryForm({ open: true, editing: null })}
          onViewMachine={(m) => setViewingMachine(m)}
          onEditMachine={(m) => setMachineryForm({ open: true, editing: m })}
          onDeleteMachine={(m) =>
            setDeleteTarget({
              kind: "Machinery",
              id: m.id,
              label: `${m.name} (${m.id})`,
            })
          }
          onShowToast={showToast}
        />
      )}

      {activeTab === "attendance" && (
        <AttendanceSection
          scopedWorkers={scopedWorkers}
          attendanceRecords={attendanceRecords}
          onMarkAttendanceModal={(dateStr) =>
            setAttendanceModal({
              open: true,
              editingRecord: null,
              defaultDate: dateStr,
            })
          }
          onEditAttendanceModal={(rec) =>
            setAttendanceModal({
              open: true,
              editingRecord: rec,
              defaultDate: rec.date,
            })
          }
          onUpsertAttendance={(workerId, dateStr, status) =>
            upsertDailyWorkerAttendance(workerId, dateStr, status)
          }
          onShowToast={showToast}
        />
      )}

      {activeTab === "allocation" && (
        <WorkAllocationSection
          scopedAllocations={scopedAllocations}
          initialSearch={paramQuery}
          onOpenAssignWork={() => setAllocationModal({ open: true, editing: null })}
          onEditAllocation={(task) => setAllocationModal({ open: true, editing: task })}
          onDeleteAllocation={(task) =>
            setDeleteTarget({
              kind: "Work Allocation",
              id: task.id,
              label: `${task.taskName} (${task.id})`,
            })
          }
          onUpdateAllocationStatus={(taskId, status) =>
            updateWorkAllocation(taskId, { status })
          }
          onShowToast={showToast}
        />
      )}

      {activeTab === "performance" && (
        <PerformanceSection
          scopedWorkers={scopedWorkers}
          attendanceRecords={attendanceRecords}
          scopedAllocations={scopedAllocations}
          onViewWorker={(w) => setViewingWorker(w)}
          onShowToast={showToast}
        />
      )}

      {/* =====================================================================
          MODALS
          ===================================================================== */}
      <WorkerFormModal
        open={workerForm.open}
        editing={workerForm.editing}
        defaultProjectId={projectScope}
        onClose={() => setWorkerForm({ open: false, editing: null })}
      />

      <WorkerProfileModal
        worker={viewingWorker}
        onClose={() => setViewingWorker(null)}
        onEdit={(w) => setWorkerForm({ open: true, editing: w })}
      />

      <MachineryFormModal
        open={machineryForm.open}
        editing={machineryForm.editing}
        defaultProjectId={projectScope}
        onClose={() => setMachineryForm({ open: false, editing: null })}
      />

      <MachineryDetailModal
        machine={viewingMachine}
        onClose={() => setViewingMachine(null)}
        onEdit={(m) => setMachineryForm({ open: true, editing: m })}
      />

      <MarkAttendanceModal
        open={attendanceModal.open}
        editingRecord={attendanceModal.editingRecord}
        defaultDate={attendanceModal.defaultDate}
        defaultProjectId={projectScope}
        onClose={() =>
          setAttendanceModal({ open: false, editingRecord: null, defaultDate: null })
        }
      />

      <WorkAllocationModal
        open={allocationModal.open}
        editing={allocationModal.editing}
        defaultProjectId={projectScope}
        onClose={() => setAllocationModal({ open: false, editing: null })}
      />

      <ConfirmDeleteWorkerEntityModal
        target={deleteTarget}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
}
