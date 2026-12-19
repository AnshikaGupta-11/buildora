import React, { useState } from "react";
import { useLocation } from "react-router-dom";
import { AlertTriangle, CheckCircle2, Download, Info, Trash2, X } from "lucide-react";
import Sidebar from "./Sidebar";
import Header from "./Header";
import { useBuildWise } from "../../context/BuildWiseContext";
import { ProjectDetailsModal, QuickActionModal } from "../modals/QuickActionModals";

export default function AppLayout({ children }) {
  const {
    toast,
    setToast,
    projects,
    storageError,
    dismissStorageError,
    exportWorkspaceBackup,
    clearCuringPhotos,
    clearProgressPhotos,
  } = useBuildWise();
  const location = useLocation();
  const isDashboardPage = location.pathname === "/";
  const [mobileOpen, setMobileOpen] = useState(false);
  const [activeModal, setActiveModal] = useState(null);
  const [selectedDetailsProject, setSelectedDetailsProject] = useState(null);

  const liveDetailsProject = selectedDetailsProject
    ? projects.find((p) => p.id === selectedDetailsProject.id) || selectedDetailsProject
    : null;

  const toastTone = toast?.tone || "success";
  const toastBorder =
    toastTone === "warning"
      ? "border-amber-200"
      : toastTone === "error"
      ? "border-rose-200"
      : toastTone === "info"
      ? "border-sky-200"
      : "border-emerald-200";
  const ToastIcon =
    toastTone === "warning" || toastTone === "error"
      ? AlertTriangle
      : toastTone === "info"
      ? Info
      : CheckCircle2;
  const toastIconColor =
    toastTone === "warning"
      ? "text-amber-600"
      : toastTone === "error"
      ? "text-rose-600"
      : toastTone === "info"
      ? "text-sky-600"
      : "text-emerald-600";

  return (
    <div className="relative min-h-screen w-full px-2.5 py-3 sm:px-4 lg:px-5">
      <div className="mx-auto flex max-w-[1520px] items-start gap-5">
        <Sidebar mobileOpen={mobileOpen} onCloseMobile={() => setMobileOpen(false)} />

        <div className={isDashboardPage ? "relative z-10 min-w-0 flex-1" : "min-w-0 flex-1"}>
          {storageError && (
            <div
              role="alert"
              className="mb-3 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-rose-300 bg-rose-50 px-4 py-2.5 text-xs font-semibold text-rose-900 shadow-sm"
            >
              <div className="flex min-w-0 items-center gap-2">
                <AlertTriangle className="h-4 w-4 shrink-0 text-rose-600" />
                <span>{storageError}</span>
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={exportWorkspaceBackup}
                  className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-white px-2.5 py-1 text-[11px] font-bold text-rose-800 hover:bg-rose-100"
                >
                  <Download className="h-3 w-3" />
                  Export Backup
                </button>
                <button
                  type="button"
                  onClick={() => {
                    clearCuringPhotos();
                    clearProgressPhotos();
                  }}
                  className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-white px-2.5 py-1 text-[11px] font-bold text-rose-800 hover:bg-rose-100"
                >
                  <Trash2 className="h-3 w-3" />
                  Clear Photos
                </button>
                <button
                  type="button"
                  onClick={dismissStorageError}
                  className="rounded-lg p-1 text-rose-600 hover:bg-rose-100"
                  aria-label="Dismiss storage warning"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          )}

          <Header
            onOpenMobile={() => setMobileOpen(true)}
            onSelectProjectModal={(proj) => setSelectedDetailsProject(proj)}
          />

          <main className="min-w-0">
            {typeof children === "function"
              ? children({
                  onOpenModal: (modalKey) => setActiveModal(modalKey),
                  onViewProject: (proj) => setSelectedDetailsProject(proj),
                })
              : children}
          </main>
        </div>
      </div>

      {/* Interactive Modals */}
      <QuickActionModal activeModal={activeModal} onClose={() => setActiveModal(null)} />
      <ProjectDetailsModal
        project={liveDetailsProject}
        onClose={() => setSelectedDetailsProject(null)}
      />

      {/* Toast Notification */}
      {toast && (
        <div
          className={`bw-glass-card fixed right-5 bottom-5 z-50 flex items-center gap-2.5 rounded-2xl border bg-white/95 px-4 py-3 shadow-xl ${toastBorder}`}
        >
          <ToastIcon className={`h-4 w-4 shrink-0 ${toastIconColor}`} />
          <span className="text-xs font-bold text-slate-800">{toast.message}</span>
          <button
            type="button"
            onClick={() => setToast(null)}
            className="ml-1 rounded-lg p-0.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
            aria-label="Dismiss notification"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}
    </div>
  );
}
