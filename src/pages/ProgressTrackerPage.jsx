import React, { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  Building2,
  Calendar,
  ChevronRight,
  ClipboardPlus,
  Clock,
  Download,
  FileSpreadsheet,
  Home,
  IndianRupee,
  TrendingDown,
  TrendingUp,
} from "lucide-react";
import { useBuildWise } from "../context/BuildWiseContext";
import {
  buildPlannedVsActualSeries,
  calculateWeightedProgress,
  computeBudgetVsWork,
  computeDelayMetrics,
  computeEstimatedCompletion,
  computeProductivityMetrics,
  computeProjectDurationMetrics,
  formatDisplayDate,
  generateProjectProgressAlerts,
  TIME_RANGES,
} from "../utils/progressHelpers";
import { getLocalDateStr } from "../utils/workerHelpers";
import {
  BudgetVsWorkCard,
  PlannedVsActualCard,
  ProductivityAnalysisCard,
} from "../components/progress/ProgressCharts";
import {
  ActivitiesProgressPanel,
  AlertsNotificationsPanel,
  CrossModuleContextStrip,
  DelayDetectionCard,
  MilestonesPanel,
  ProjectProgressTimelineCard,
  SiteProgressPhotosPanel,
} from "../components/progress/ProgressPanels";
import {
  ActivityDetailModal,
  ActivityFormModal,
  AllMilestonesModal,
  ConfirmDeleteModal,
  DailyProgressEntryModal,
  DelayDetailsModal,
  MilestoneFormModal,
  PhotoGalleryCompareModal,
  PhotoUploadModal,
  ProgressReportModal,
} from "../components/progress/ProgressModals";

export default function ProgressTrackerPage() {
  const {
    projects,
    selectedProject,
    selectedProjectId,
    setSelectedProjectId,
    progressActivities,
    dailyProgressEntries,
    progressPhotos,
    progressSnapshots,
    materials,
    materialPlans,
    surveyRecords,
    surveyAnomalies,
    workers,
    attendanceRecords,
    workAllocations,
    curingPours,
    curingTasks,
    curingAlerts,
    updateProgressActivity,
    deleteProgressActivity,
    deleteProjectMilestone,
    deleteProgressPhoto,
    showToast,
  } = useBuildWise();

  const [timeRange, setTimeRange] = useState("3M");
  const todayStr = getLocalDateStr();

  // Modal states
  const [activityForm, setActivityForm] = useState({ open: false, editing: null });
  const [viewingActivity, setViewingActivity] = useState(null);
  const [milestoneForm, setMilestoneForm] = useState({ open: false, editing: null });
  const [allMilestonesOpen, setAllMilestonesOpen] = useState(false);
  const [dailyEntryModal, setDailyEntryModal] = useState({ open: false, activity: null });
  const [photoUploadOpen, setPhotoUploadOpen] = useState(false);
  const [photoGalleryModal, setPhotoGalleryModal] = useState({ open: false, mode: "gallery" });
  const [delayModalOpen, setDelayModalOpen] = useState(false);
  const [reportModalOpen, setReportModalOpen] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(null);

  const projectId = selectedProject?.id || selectedProjectId;

  const projectActivities = useMemo(
    () => progressActivities.filter((a) => a.projectId === projectId),
    [progressActivities, projectId]
  );

  const projectPhotos = useMemo(
    () =>
      progressPhotos
        .filter((p) => p.projectId === projectId)
        .sort((a, b) => (b.uploadDate || "").localeCompare(a.uploadDate || "")),
    [progressPhotos, projectId]
  );

  const projectMilestones = useMemo(
    () => selectedProject?.milestones || [],
    [selectedProject]
  );

  const weighted = useMemo(
    () => calculateWeightedProgress(projectActivities, selectedProject?.progress ?? 0),
    [projectActivities, selectedProject?.progress]
  );

  const duration = useMemo(
    () => computeProjectDurationMetrics(selectedProject, todayStr),
    [selectedProject, todayStr]
  );

  const estimate = useMemo(
    () => computeEstimatedCompletion(selectedProject, weighted.progress, progressSnapshots, todayStr),
    [selectedProject, weighted.progress, progressSnapshots, todayStr]
  );

  const budgetVsWork = useMemo(
    () => computeBudgetVsWork(selectedProject, weighted.progress),
    [selectedProject, weighted.progress]
  );

  const chartData = useMemo(
    () =>
      buildPlannedVsActualSeries(
        selectedProject,
        progressSnapshots,
        timeRange,
        weighted.progress,
        todayStr
      ),
    [selectedProject, progressSnapshots, timeRange, weighted.progress, todayStr]
  );

  const delays = useMemo(() => {
    const projWorkTasks = workAllocations.filter((w) => w.projectId === projectId);
    return computeDelayMetrics(projectActivities, projectMilestones, projWorkTasks, todayStr);
  }, [projectActivities, projectMilestones, workAllocations, projectId, todayStr]);

  const productivity = useMemo(
    () =>
      computeProductivityMetrics({
        dailyEntries: dailyProgressEntries,
        workAllocations,
        attendanceRecords,
        projectId,
        timeRange,
        todayStr,
      }),
    [dailyProgressEntries, workAllocations, attendanceRecords, projectId, timeRange, todayStr]
  );

  const projectAlerts = useMemo(
    () =>
      generateProjectProgressAlerts({
        project: selectedProject,
        activities: projectActivities,
        milestones: projectMilestones,
        materials,
        materialPlans,
        curingPours,
        curingAlerts,
        workAllocations: workAllocations.filter((w) => w.projectId === projectId),
        todayStr,
      }),
    [
      selectedProject,
      projectActivities,
      projectMilestones,
      materials,
      materialPlans,
      curingPours,
      curingAlerts,
      workAllocations,
      projectId,
      todayStr,
    ]
  );

  // SVG Ring for Overall Progress KPI
  const kpiRadius = 30;
  const kpiCirc = 2 * Math.PI * kpiRadius;
  const kpiOffset = kpiCirc - (weighted.progress / 100) * kpiCirc;

  const handleQuickCompletion = (act, nextPct) => {
    const res = updateProgressActivity(act.id, { completion: nextPct });
    if (!res.ok) {
      showToast(res.error, "error");
    }
  };

  const handleViewAlert = (alert) => {
    if (alert.actionType === "activity") {
      const act = projectActivities.find((a) => a.id === alert.targetId);
      if (act) setViewingActivity(act);
    } else if (alert.actionType === "milestone") {
      const ms = projectMilestones.find((m) => m.id === alert.targetId);
      if (ms) setMilestoneForm({ open: true, editing: ms });
    }
  };

  return (
    <div className="mt-4 flex flex-col gap-4 pb-8">
      {/* Page Header & Controls */}
      <section className="flex flex-col gap-3">
        <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs font-semibold text-slate-500">
          <Link to="/" className="inline-flex items-center gap-1 hover:text-emerald-800">
            <Home className="h-3.5 w-3.5" />
            Dashboard
          </Link>
          <ChevronRight className="h-3.5 w-3.5 text-slate-400" />
          <span className="font-bold text-slate-800">Progress Tracker</span>
        </nav>

        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-700 to-emerald-500 text-white shadow-md">
              <TrendingUp className="h-6 w-6" />
            </span>
            <div>
              <h1 className="font-display text-2xl leading-tight font-extrabold text-slate-900 sm:text-[26px]">
                Progress Tracker
              </h1>
              <p className="text-xs font-medium text-slate-500 sm:text-[13px]">
                Track your construction progress in real time
              </p>
            </div>
          </div>

          <div className="no-print flex flex-wrap items-center gap-2.5">
            {/* Project Selector */}
            <div className="bw-glass-pill flex items-center gap-2 rounded-xl px-3 py-1.5">
              <Building2 className="h-4 w-4 text-emerald-700" />
              <select
                value={projectId}
                onChange={(e) => setSelectedProjectId(e.target.value)}
                aria-label="Select active project"
                className="bg-transparent text-xs font-bold text-slate-800 outline-none"
              >
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} ({p.progress}%)
                  </option>
                ))}
              </select>
            </div>

            {/* Time Range Selector: 1M, 3M, 6M, 1Y */}
            <div
              role="group"
              aria-label="Time range filter"
              className="bw-glass-pill flex items-center rounded-xl p-1"
            >
              {TIME_RANGES.map((tr) => (
                <button
                  key={tr.id}
                  type="button"
                  onClick={() => setTimeRange(tr.id)}
                  className={`rounded-lg px-3 py-1 text-xs font-bold transition ${
                    timeRange === tr.id
                      ? "bg-[#0f5132] text-white shadow-xs"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  {tr.label}
                </button>
              ))}
            </div>

            {/* Export Report */}
            <button
              type="button"
              onClick={() => setReportModalOpen(true)}
              className="bw-glass-pill inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold text-slate-800 transition hover:bg-white hover:text-emerald-800"
            >
              <Download className="h-3.5 w-3.5" />
              Export Report
            </button>
          </div>
        </div>
      </section>

      {/* Four KPI Cards */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {/* KPI 1: Overall Progress */}
        <div className="rounded-[22px] border border-emerald-100/90 bg-gradient-to-br from-emerald-50/90 via-white to-white p-4 shadow-sm">
          <div className="flex items-center gap-3.5">
            <div className="relative flex h-[74px] w-[74px] shrink-0 items-center justify-center">
              <svg className="h-full w-full -rotate-90" viewBox="0 0 74 74">
                <circle cx="37" cy="37" r={kpiRadius} fill="none" stroke="#d1fae5" strokeWidth="7" />
                <circle
                  cx="37"
                  cy="37"
                  r={kpiRadius}
                  fill="none"
                  stroke="#15803d"
                  strokeWidth="7"
                  strokeLinecap="round"
                  strokeDasharray={kpiCirc}
                  strokeDashoffset={kpiOffset}
                  className="transition-all duration-500"
                />
              </svg>
              <span className="font-display absolute text-lg font-extrabold text-slate-900">
                {weighted.progress}%
              </span>
            </div>
            <div className="min-w-0 flex-1">
              <div className="font-display text-sm font-bold text-slate-900">Overall Progress</div>
              {chartData.periodDelta !== null ? (
                <div
                  className={`mt-0.5 inline-flex items-center gap-1 text-xs font-bold ${
                    chartData.periodDelta >= 0 ? "text-emerald-700" : "text-rose-600"
                  }`}
                >
                  {chartData.periodDelta >= 0 ? (
                    <TrendingUp className="h-3.5 w-3.5" />
                  ) : (
                    <TrendingDown className="h-3.5 w-3.5" />
                  )}
                  {chartData.periodDelta >= 0 ? "+" : ""}
                  {chartData.periodDelta}% vs previous point
                </div>
              ) : (
                <div className="mt-0.5 text-[11px] font-semibold text-slate-500">
                  Single point in window
                </div>
              )}
              <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-emerald-100">
                <div
                  className="h-full rounded-full bg-emerald-600 transition-all duration-500"
                  style={{ width: `${weighted.progress}%` }}
                />
              </div>
              <div className="mt-1 truncate text-[10.5px] font-semibold text-slate-500">
                Basis: {weighted.method}
              </div>
            </div>
          </div>
        </div>

        {/* KPI 2: Estimated Completion */}
        <div className="rounded-[22px] border border-sky-100/90 bg-gradient-to-br from-sky-50/90 via-white to-white p-4 shadow-sm">
          <div className="flex items-start gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-sky-100 text-sky-700">
              <Calendar className="h-5 w-5" />
            </span>
            <div className="min-w-0">
              <div className="font-display text-sm font-bold text-slate-900">
                Estimated Completion
              </div>
              <div className="font-display mt-0.5 text-xl font-extrabold text-slate-900">
                {estimate.remainingLabel}
              </div>
              <div className="text-xs font-bold text-sky-800">
                Est. {formatDisplayDate(estimate.estimatedDate)}
              </div>
              <div className="mt-1 text-[10.5px] leading-snug font-medium text-slate-500">
                {estimate.basis}
              </div>
            </div>
          </div>
        </div>

        {/* KPI 3: Project Duration */}
        <div className="rounded-[22px] border border-violet-100/90 bg-gradient-to-br from-violet-50/90 via-white to-white p-4 shadow-sm">
          <div className="flex items-start gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-violet-100 text-violet-700">
              <Clock className="h-5 w-5" />
            </span>
            <div className="min-w-0">
              <div className="font-display text-sm font-bold text-slate-900">Project Duration</div>
              <div className="font-display mt-0.5 text-xl font-extrabold text-slate-900">
                {duration.plannedWeeks} Weeks
              </div>
              <div className="text-xs font-semibold text-slate-600">
                Started: {formatDisplayDate(duration.startDate)}
              </div>
              <div className="mt-1 text-[10.5px] font-medium text-slate-500">
                Elapsed: <strong>{duration.elapsedWeeks} Weeks</strong> ({duration.elapsedDays} days)
              </div>
            </div>
          </div>
        </div>

        {/* KPI 4: Budget Utilization */}
        <div className="rounded-[22px] border border-amber-100/90 bg-gradient-to-br from-amber-50/90 via-white to-white p-4 shadow-sm">
          <div className="flex items-start gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-amber-100 text-amber-700">
              <IndianRupee className="h-5 w-5" />
            </span>
            <div className="min-w-0">
              <div className="font-display text-sm font-bold text-slate-900">
                Budget Utilization
              </div>
              <div className="font-display mt-0.5 text-xl font-extrabold text-slate-900">
                {budgetVsWork.budgetUtilizationPct}%
              </div>
              <div className="text-xs font-semibold text-slate-600">
                ₹{budgetVsWork.utilizedCr} Cr / ₹{budgetVsWork.allocatedCr} Cr
              </div>
              <div className="mt-1 text-[10.5px] font-medium text-slate-500">
                Financial spend vs {budgetVsWork.workCompletedPct}% work completed
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Row 2: Planned vs Actual Chart | Milestones | Alerts & Notifications */}
      <section className="grid grid-cols-1 gap-4 xl:grid-cols-12">
        <PlannedVsActualCard
          chartData={chartData}
          timeRange={timeRange}
          projectName={selectedProject?.name || ""}
        />

        <MilestonesPanel
          milestones={projectMilestones}
          onAdd={() => setMilestoneForm({ open: true, editing: null })}
          onEdit={(ms) => setMilestoneForm({ open: true, editing: ms })}
          onViewAll={() => setAllMilestonesOpen(true)}
        />

        <AlertsNotificationsPanel
          alerts={projectAlerts}
          scheduleVariance={chartData.variance}
          onViewAlert={handleViewAlert}
        />
      </section>

      {/* Row 3: Activities Progress | Site Progress Photos + Productivity + Budget vs Work */}
      <section className="grid grid-cols-1 gap-4 xl:grid-cols-12">
        <ActivitiesProgressPanel
          activities={projectActivities}
          weighted={weighted}
          onAdd={() => setActivityForm({ open: true, editing: null })}
          onEdit={(act) => setActivityForm({ open: true, editing: act })}
          onView={(act) => setViewingActivity(act)}
          onQuickCompletion={handleQuickCompletion}
          onDelete={(act) =>
            setConfirmDelete({
              title: `Delete Activity "${act.name}"?`,
              description: `Removing "${act.name}" (${act.weightage}% weightage) will recalculate weighted progress for ${selectedProject?.name}.`,
              onConfirm: () => deleteProgressActivity(act.id),
            })
          }
        />

        <div className="flex flex-col gap-4 xl:col-span-5">
          <SiteProgressPhotosPanel
            photos={projectPhotos}
            onOpenUpload={() => setPhotoUploadOpen(true)}
            onOpenGallery={() => setPhotoGalleryModal({ open: true, mode: "gallery" })}
            onOpenCompare={() => setPhotoGalleryModal({ open: true, mode: "compare" })}
            onDeletePhoto={(ph) =>
              setConfirmDelete({
                title: "Delete Progress Photo?",
                description: `Remove photo "${ph.caption || ph.fileName}" uploaded on ${formatDisplayDate(
                  ph.uploadDate
                )}?`,
                onConfirm: () => deleteProgressPhoto(ph.id),
              })
            }
          />

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-1 2xl:grid-cols-2">
            <ProductivityAnalysisCard
              productivity={productivity}
              timeRange={timeRange}
              onOpenDailyEntry={() => setDailyEntryModal({ open: true, activity: null })}
            />
            <BudgetVsWorkCard budgetVsWork={budgetVsWork} />
          </div>
        </div>
      </section>

      {/* Row 4: Delay Detection | Project Progress Timeline | Bottom Two Actions */}
      <section className="grid grid-cols-1 items-stretch gap-4 xl:grid-cols-12">
        <DelayDetectionCard
          delays={delays}
          onViewDetails={() => setDelayModalOpen(true)}
        />

        <ProjectProgressTimelineCard
          milestones={projectMilestones}
          expectedCompletion={selectedProject?.expectedCompletion}
        />

        <div className="no-print flex flex-col justify-center gap-3 xl:col-span-3">
          <button
            type="button"
            onClick={() => setReportModalOpen(true)}
            className="flex flex-1 items-center justify-center gap-2.5 rounded-[18px] bg-gradient-to-r from-[#0f5132] to-[#15803d] px-4 py-3.5 text-center text-xs font-extrabold text-white shadow-md transition hover:brightness-110"
          >
            <FileSpreadsheet className="h-5 w-5 shrink-0" />
            <span>
              Generate Progress Report
              <span className="block text-[10.5px] font-medium text-emerald-100">
                (PDF / Excel)
              </span>
            </span>
          </button>

          <button
            type="button"
            onClick={() => setDailyEntryModal({ open: true, activity: null })}
            className="bw-glass-card flex flex-1 items-center justify-center gap-2.5 rounded-[18px] border border-emerald-200 bg-white px-4 py-3.5 text-center text-xs font-extrabold text-emerald-950 shadow-sm transition hover:border-emerald-400 hover:bg-emerald-50/60"
          >
            <ClipboardPlus className="h-5 w-5 shrink-0 text-emerald-700" />
            <span>
              Update Progress
              <span className="block text-[10.5px] font-medium text-slate-500">
                (Daily Entry)
              </span>
            </span>
          </button>
        </div>
      </section>

      {/* Row 5: Cross-Module Supporting Context */}
      <CrossModuleContextStrip
        projectId={projectId}
        surveyRecords={surveyRecords}
        surveyAnomalies={surveyAnomalies}
        materials={materials}
        materialPlans={materialPlans}
        workers={workers}
        workAllocations={workAllocations}
        curingPours={curingPours}
        curingTasks={curingTasks}
      />

      {/* Modals */}
      <ActivityFormModal
        open={activityForm.open}
        editing={activityForm.editing}
        projectId={projectId}
        onClose={() => setActivityForm({ open: false, editing: null })}
      />

      <ActivityDetailModal
        activity={viewingActivity}
        entries={dailyProgressEntries}
        onEdit={(act) => setActivityForm({ open: true, editing: act })}
        onLogDaily={(act) => setDailyEntryModal({ open: true, activity: act })}
        onClose={() => setViewingActivity(null)}
      />

      <MilestoneFormModal
        open={milestoneForm.open}
        editing={milestoneForm.editing}
        projectId={projectId}
        onClose={() => setMilestoneForm({ open: false, editing: null })}
      />

      <AllMilestonesModal
        open={allMilestonesOpen}
        project={selectedProject}
        milestones={projectMilestones}
        onAdd={() => setMilestoneForm({ open: true, editing: null })}
        onEdit={(ms) => setMilestoneForm({ open: true, editing: ms })}
        onDelete={(ms) =>
          setConfirmDelete({
            title: `Delete Milestone "${ms.name}"?`,
            description: `Remove milestone "${ms.name}" from ${selectedProject?.name}?`,
            onConfirm: () => deleteProjectMilestone(projectId, ms.id),
          })
        }
        onClose={() => setAllMilestonesOpen(false)}
      />

      <DailyProgressEntryModal
        open={dailyEntryModal.open}
        initialActivity={dailyEntryModal.activity}
        projectId={projectId}
        onClose={() => setDailyEntryModal({ open: false, activity: null })}
      />

      <PhotoUploadModal
        open={photoUploadOpen}
        projectId={projectId}
        activities={projectActivities}
        onClose={() => setPhotoUploadOpen(false)}
      />

      <PhotoGalleryCompareModal
        open={photoGalleryModal.open}
        initialMode={photoGalleryModal.mode}
        photos={projectPhotos}
        onOpenUpload={() => setPhotoUploadOpen(true)}
        onDeletePhoto={(ph) =>
          setConfirmDelete({
            title: "Delete Progress Photo?",
            description: `Remove photo "${ph.caption || ph.fileName}"?`,
            onConfirm: () => deleteProgressPhoto(ph.id),
          })
        }
        onClose={() => setPhotoGalleryModal({ open: false, mode: "gallery" })}
      />

      <DelayDetailsModal
        open={delayModalOpen}
        delays={delays}
        onEditActivity={(actId) => {
          const act = projectActivities.find((a) => a.id === actId);
          if (act) setActivityForm({ open: true, editing: act });
        }}
        onClose={() => setDelayModalOpen(false)}
      />

      <ProgressReportModal
        open={reportModalOpen}
        project={selectedProject}
        weighted={weighted}
        duration={duration}
        estimate={estimate}
        budgetVsWork={budgetVsWork}
        delays={delays}
        activities={projectActivities}
        milestones={projectMilestones}
        onExportSuccess={(msg) => showToast(msg)}
        onClose={() => setReportModalOpen(false)}
      />

      <ConfirmDeleteModal
        open={Boolean(confirmDelete)}
        title={confirmDelete?.title}
        description={confirmDelete?.description}
        onConfirm={() => confirmDelete?.onConfirm?.()}
        onClose={() => setConfirmDelete(null)}
      />
    </div>
  );
}
