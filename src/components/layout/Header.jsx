import React, { useEffect, useMemo, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import {
  AlertTriangle,
  Bell,
  CalendarDays,
  CheckCircle2,
  ChevronDown,
  LogOut,
  Menu,
  Search,
  Settings,
  Sun,
  X,
} from "lucide-react";
import { SIDEBAR_NAV_ITEMS } from "../../constants/navigation";
import { useBuildWise } from "../../context/BuildWiseContext";

export default function Header({ onOpenMobile, onSelectProjectModal }) {
  const {
    user,
    projects,
    materials,
    suppliers,
    purchaseOrders,
    materialPlans,
    surveyRecords,
    benchmarks,
    workers,
    machinery,
    workAllocations,
    curingPours,
    progressActivities,
    recentActivities,
    weather,
    unresolvedAlerts,
    resolveAlert,
    setSelectedProjectId,
    logout,
    showToast,
  } = useBuildWise();

  const navigate = useNavigate();
  const location = useLocation();
  const isDashboardPage = location.pathname === "/";
  const isSurveyPage = location.pathname.startsWith("/survey");
  const isMaterialsPage = location.pathname.startsWith("/materials");
  const isWorkersPage = location.pathname.startsWith("/workers");
  const isCuringPage = location.pathname.startsWith("/curing");
  const isProgressPage = location.pathname.startsWith("/progress");
  const searchInputRef = useRef(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchFocused, setSearchFocused] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [avatarMenuOpen, setAvatarMenuOpen] = useState(false);

  // Ctrl + K global keyboard shortcut
  useEffect(() => {
    const onKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        searchInputRef.current?.focus();
        setSearchFocused(true);
      } else if (e.key === "Escape") {
        setSearchFocused(false);
        setNotifOpen(false);
        setAvatarMenuOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const formattedDate = useMemo(() => {
    return new Date().toLocaleDateString("en-GB", {
      weekday: "short",
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  }, []);

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    const results = [];

    projects.forEach((p) => {
      if (p.name.toLowerCase().includes(q) || p.location.toLowerCase().includes(q)) {
        results.push({
          id: p.id,
          category: "Project",
          title: p.name,
          subtitle: `${p.location} • ${p.progress}% (${p.status})`,
          action: () => {
            setSelectedProjectId(p.id);
            onSelectProjectModal?.(p);
          },
        });
      }
    });

    materials.forEach((m) => {
      if (
        m.name.toLowerCase().includes(q) ||
        (m.category || "").toLowerCase().includes(q) ||
        (m.id || "").toLowerCase().includes(q) ||
        (m.supplier || "").toLowerCase().includes(q)
      ) {
        results.push({
          id: m.id,
          category: "Material",
          title: m.name,
          subtitle: `${m.stock} ${m.unit} available • ${m.category || "Material"}`,
          action: () => navigate("/materials?tab=inventory"),
        });
      }
    });

    (suppliers || []).forEach((sup) => {
      if (
        sup.name.toLowerCase().includes(q) ||
        sup.companyName.toLowerCase().includes(q) ||
        (sup.categories || []).some((c) => c.toLowerCase().includes(q))
      ) {
        results.push({
          id: sup.id,
          category: "Supplier",
          title: sup.companyName,
          subtitle: `${sup.name} • ${(sup.categories || []).join(", ")}`,
          action: () => navigate("/materials?tab=procurement"),
        });
      }
    });

    (purchaseOrders || []).forEach((po) => {
      if (
        po.id.toLowerCase().includes(q) ||
        po.materialName.toLowerCase().includes(q) ||
        po.supplier.toLowerCase().includes(q)
      ) {
        results.push({
          id: po.id,
          category: "Purchase Order",
          title: `${po.id} · ${po.materialName}`,
          subtitle: `${po.orderedQty} ${po.unit} • ${po.status}`,
          action: () => navigate("/materials?tab=procurement"),
        });
      }
    });

    (materialPlans || []).forEach((pl) => {
      if (
        pl.activityName.toLowerCase().includes(q) ||
        pl.materialName.toLowerCase().includes(q)
      ) {
        results.push({
          id: pl.id,
          category: "Material Plan",
          title: `${pl.activityName} · ${pl.materialName}`,
          subtitle: `${pl.requiredQty} ${pl.unit} • Planned ${pl.plannedDate}`,
          action: () => navigate("/materials?tab=planner"),
        });
      }
    });

    SIDEBAR_NAV_ITEMS.forEach((nav) => {
      if (nav.label.toLowerCase().includes(q) || nav.tagline.toLowerCase().includes(q)) {
        results.push({
          id: nav.id,
          category: "Module",
          title: nav.label,
          subtitle: nav.tagline,
          action: () => navigate(nav.path),
        });
      }
    });

    recentActivities.forEach((act) => {
      if (act.title.toLowerCase().includes(q) || act.detail.toLowerCase().includes(q)) {
        results.push({
          id: act.id,
          category: "Activity",
          title: act.title,
          subtitle: act.detail,
          action: () => navigate("/"),
        });
      }
    });

    surveyRecords.forEach((srv) => {
      if (
        srv.id.toLowerCase().includes(q) ||
        srv.location.toLowerCase().includes(q) ||
        srv.surveyType.toLowerCase().includes(q)
      ) {
        results.push({
          id: srv.id,
          category: "Survey",
          title: `${srv.id} · ${srv.location}`,
          subtitle: `${srv.projectName} • ${srv.area} ${srv.unit === "ft" ? "sq.ft" : "m²"}`,
          action: () => navigate("/survey"),
        });
      }
    });

    benchmarks.forEach((bm) => {
      if (bm.id.toLowerCase().includes(q) || bm.location.toLowerCase().includes(q)) {
        results.push({
          id: bm.id,
          category: "Benchmark",
          title: `${bm.id} · RL ${bm.rl.toFixed(2)} m`,
          subtitle: bm.location,
          action: () => navigate("/survey"),
        });
      }
    });

    (workers || []).forEach((w) => {
      if (
        w.fullName.toLowerCase().includes(q) ||
        w.id.toLowerCase().includes(q) ||
        w.role.toLowerCase().includes(q) ||
        (w.mobile || "").toLowerCase().includes(q)
      ) {
        results.push({
          id: w.id,
          category: "Worker",
          title: `${w.id} · ${w.fullName}`,
          subtitle: `${w.role} • ${w.projectName} (${w.availabilityStatus})`,
          action: () => navigate(`/workers?tab=workers&q=${encodeURIComponent(w.id)}`),
        });
      }
    });

    (machinery || []).forEach((m) => {
      if (
        m.name.toLowerCase().includes(q) ||
        m.id.toLowerCase().includes(q) ||
        m.category.toLowerCase().includes(q) ||
        (m.registrationNumber || "").toLowerCase().includes(q)
      ) {
        results.push({
          id: m.id,
          category: "Machinery",
          title: `${m.id} · ${m.name}`,
          subtitle: `${m.category} • ${m.status} • ${m.projectName}`,
          action: () => navigate(`/workers?tab=machinery&q=${encodeURIComponent(m.id)}`),
        });
      }
    });

    (workAllocations || []).forEach((t) => {
      if (
        t.taskName.toLowerCase().includes(q) ||
        t.id.toLowerCase().includes(q) ||
        t.location.toLowerCase().includes(q) ||
        (t.assignedWorkerNames || []).some((n) => n.toLowerCase().includes(q))
      ) {
        results.push({
          id: t.id,
          category: "Work Task",
          title: `${t.id} · ${t.taskName}`,
          subtitle: `${t.location} • ${(t.assignedWorkerNames || []).join(", ")} (${t.status})`,
          action: () => navigate(`/workers?tab=allocation&q=${encodeURIComponent(t.id)}`),
        });
      }
    });

    (curingPours || []).forEach((cp) => {
      if (
        cp.elementName.toLowerCase().includes(q) ||
        cp.id.toLowerCase().includes(q) ||
        cp.location.toLowerCase().includes(q) ||
        cp.concreteGrade.toLowerCase().includes(q) ||
        cp.curingMethod.toLowerCase().includes(q)
      ) {
        results.push({
          id: cp.id,
          category: "Curing Pour",
          title: `${cp.id} · ${cp.elementName} (${cp.concreteGrade})`,
          subtitle: `${cp.projectName} • ${cp.curingMethod} (${cp.status})`,
          action: () => navigate("/curing"),
        });
      }
    });

    (progressActivities || []).forEach((act) => {
      if (
        act.name.toLowerCase().includes(q) ||
        act.id.toLowerCase().includes(q) ||
        (act.category || "").toLowerCase().includes(q) ||
        (act.responsibleEngineer || "").toLowerCase().includes(q)
      ) {
        const proj = projects.find((p) => p.id === act.projectId);
        results.push({
          id: act.id,
          category: "Progress Activity",
          title: `${act.name} (${act.completion}%)`,
          subtitle: `${proj?.name || act.projectId} • ${act.status} • Due ${act.deadline}`,
          action: () => {
            setSelectedProjectId(act.projectId);
            navigate("/progress");
          },
        });
      }
    });

    return results.slice(0, 9);
  }, [
    searchQuery,
    projects,
    materials,
    suppliers,
    purchaseOrders,
    materialPlans,
    surveyRecords,
    benchmarks,
    workers,
    machinery,
    workAllocations,
    curingPours,
    progressActivities,
    recentActivities,
    navigate,
    setSelectedProjectId,
    onSelectProjectModal,
  ]);

  return (
    <header
      className={`relative ${
        isDashboardPage ? "z-[100]" : "z-30"
      } flex flex-wrap items-center justify-between gap-3`}
    >
      {/* Left: Mobile Menu + Global Search */}
      <div className="flex min-w-0 flex-1 items-center gap-2.5">
        <button
          type="button"
          onClick={onOpenMobile}
          className="bw-glass-pill flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl text-slate-700 hover:text-[#1b3b6f] lg:hidden"
          aria-label="Open navigation menu"
        >
          <Menu className="h-5 w-5" />
        </button>

        <div className="relative w-full max-w-[540px]">
          <div className="bw-glass-pill flex h-11 items-center gap-2.5 rounded-[16px] px-4 transition focus-within:ring-2 focus-within:ring-blue-400/50">
            <Search className="h-4 w-4 shrink-0 text-slate-500" />
            <input
              ref={searchInputRef}
              type="text"
              value={searchQuery}
              onFocus={() => setSearchFocused(true)}
              onBlur={() => setTimeout(() => setSearchFocused(false), 180)}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={
                isSurveyPage
                  ? "Search survey tools, site, or project..."
                  : isMaterialsPage
                  ? "Search materials, supplier, or activity..."
                  : isWorkersPage
                  ? "Search workers, machines, tasks..."
                  : isCuringPage
                  ? "Search pours, elements, curing logs..."
                  : isProgressPage
                  ? "Search project, activity, or report..."
                  : "Search anything... (e.g. cement, worker, curing)"
              }
              className="w-full bg-transparent text-[13px] font-medium text-slate-800 placeholder-slate-400 outline-none"
              aria-label="Global search"
            />
            {searchQuery ? (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                className="rounded-md p-0.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
                aria-label="Clear search"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            ) : (
              <kbd className="hidden shrink-0 rounded-lg border border-slate-200/90 bg-slate-50/90 px-2 py-0.5 text-[11px] font-semibold text-slate-500 sm:inline-block">
                Ctrl + K
              </kbd>
            )}
          </div>

          {/* Search Results Dropdown */}
          {searchFocused && searchQuery.trim() && (
            <div className="bw-glass-card absolute top-13 right-0 left-0 z-50 overflow-hidden rounded-2xl p-2 shadow-2xl">
              {searchResults.length > 0 ? (
                <div className="flex flex-col gap-1">
                  {searchResults.map((item) => (
                    <button
                      key={`${item.category}-${item.id}`}
                      type="button"
                      onMouseDown={() => {
                        item.action();
                        setSearchQuery("");
                        setSearchFocused(false);
                      }}
                      className="flex items-center justify-between rounded-xl px-3 py-2 text-left transition hover:bg-blue-50/90"
                    >
                      <div className="min-w-0 pr-3">
                        <div className="truncate text-[13px] font-semibold text-slate-800">
                          {item.title}
                        </div>
                        <div className="truncate text-[11.5px] text-slate-500">{item.subtitle}</div>
                      </div>
                      <span className="shrink-0 rounded-full bg-blue-100/80 px-2.5 py-0.5 text-[10.5px] font-bold text-[#1b3b6f]">
                        {item.category}
                      </span>
                    </button>
                  ))}
                </div>
              ) : (
                <div className="px-3 py-4 text-center text-xs font-medium text-slate-500">
                  No matches found for &ldquo;{searchQuery}&rdquo;. Try &ldquo;cement&rdquo;, &ldquo;ABC&rdquo;, or &ldquo;curing&rdquo;.
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Right: Weather Pill + Date Pill + Notification Bell + Profile Avatar */}
      <div className="flex items-center gap-2.5">
        {/* Weather Summary Pill */}
        <div
          title={
            weather.isStale
              ? `Stale cached weather for ${weather.city}`
              : weather.isDemo
              ? "Sample/fallback weather data (not live API telemetry)"
              : `Live Open-Meteo weather for ${weather.place || weather.city}`
          }
          className="bw-glass-pill hidden h-11 items-center gap-2.5 rounded-[16px] px-3.5 sm:flex"
        >
          <Sun className="h-5 w-5 text-amber-400 drop-shadow-xs" fill="#fbbf24" />
          <div className="leading-tight">
            <div className="flex items-center gap-1.5">
              <span className="font-display text-[13.5px] font-bold text-slate-800">
                {weather.temperature}°C
              </span>
              <span
                className={`rounded px-1 py-0.2 text-[9px] font-bold ${
                  weather.isStale
                    ? "bg-orange-100 text-orange-800"
                    : weather.isDemo
                    ? "bg-amber-100 text-amber-700"
                    : "bg-emerald-100 text-emerald-700"
                }`}
              >
                {weather.isStale ? "STALE" : weather.isDemo ? "SAMPLE" : "LIVE"}
              </span>
            </div>
            <div className="text-[10.5px] font-medium text-slate-500">
              {weather.condition} &bull; {weather.city}
            </div>
          </div>
        </div>

        {/* Current Date Pill */}
        <div className="bw-glass-pill hidden h-11 items-center gap-2 rounded-[16px] px-3.5 md:flex">
          <CalendarDays className="h-4 w-4 text-slate-600" />
          <span className="text-[12.5px] font-semibold text-slate-700">{formattedDate}</span>
        </div>

        {/* Notification Bell + Count */}
        <div className="relative">
          <button
            type="button"
            onClick={() => {
              setNotifOpen((v) => !v);
              setAvatarMenuOpen(false);
            }}
            className="bw-glass-pill relative flex h-11 w-11 items-center justify-center rounded-[16px] text-slate-700 transition hover:bg-white hover:text-[#1b3b6f]"
            aria-label="Notifications"
          >
            <Bell className="h-[19px] w-[19px]" />
            {unresolvedAlerts.length > 0 && (
              <span className="absolute -top-1 -right-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-rose-500 px-1 text-[10.5px] font-bold text-white shadow-sm ring-2 ring-white">
                {unresolvedAlerts.length}
              </span>
            )}
          </button>

          {notifOpen && (
            <div className="bw-glass-card absolute top-13 right-0 z-50 w-80 rounded-2xl p-3 shadow-2xl sm:w-96">
              <div className="mb-2 flex items-center justify-between border-b border-slate-100 pb-2">
                <div>
                  <h4 className="font-display text-sm font-bold text-slate-800">
                    Site Notifications
                  </h4>
                  <p className="text-[11px] text-slate-500">
                    {unresolvedAlerts.length} active alert{unresolvedAlerts.length === 1 ? "" : "s"} requiring review
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setNotifOpen(false)}
                  className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <div className="flex max-h-72 flex-col gap-2 overflow-y-auto">
                {unresolvedAlerts.length === 0 ? (
                  <div className="flex flex-col items-center py-6 text-center text-slate-500">
                    <CheckCircle2 className="mb-1.5 h-6 w-6 text-emerald-500" />
                    <span className="text-xs font-semibold">All alerts cleared!</span>
                  </div>
                ) : (
                  unresolvedAlerts.map((alert) => (
                    <div
                      key={alert.id}
                      className="flex items-start justify-between gap-2 rounded-xl border border-rose-100 bg-rose-50/60 p-2.5"
                    >
                      <div className="flex items-start gap-2">
                        <AlertTriangle
                          className={`mt-0.5 h-4 w-4 shrink-0 ${
                            alert.severity === "critical" ? "text-rose-500" : "text-amber-500"
                          }`}
                        />
                        <div>
                          <div className="text-xs font-bold text-slate-800">{alert.title}</div>
                          <div className="text-[11px] text-slate-500">{alert.description}</div>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => resolveAlert(alert.id)}
                        className="shrink-0 rounded-lg border border-slate-200 bg-white px-2 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-50"
                      >
                        Resolve
                      </button>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>

        {/* User Avatar & Profile Menu */}
        <div className="relative">
          <button
            type="button"
            onClick={() => {
              setAvatarMenuOpen((v) => !v);
              setNotifOpen(false);
            }}
            className="bw-glass-pill flex h-11 items-center gap-2 rounded-[16px] pr-2.5 pl-1.5 transition hover:bg-white"
            aria-label="User profile menu"
          >
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-[#1b3b6f] to-sky-500 text-xs font-bold text-white shadow-xs">
              {user.avatarInitials}
            </div>
            <ChevronDown className="h-3.5 w-3.5 text-slate-500" />
          </button>

          {avatarMenuOpen && (
            <div className="bw-glass-card absolute top-13 right-0 z-50 w-56 rounded-2xl p-2 shadow-2xl">
              <div className="border-b border-slate-100 px-3 py-2">
                <div className="text-xs font-bold text-slate-800">{user.name}</div>
                <div className="text-[11px] text-slate-500">{user.designation}</div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setAvatarMenuOpen(false);
                  navigate("/settings");
                }}
                className="mt-1 flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-xs font-semibold text-slate-700 hover:bg-blue-50 hover:text-[#1b3b6f]"
              >
                <Settings className="h-3.5 w-3.5" />
                Profile &amp; Settings
              </button>
              <button
                type="button"
                onClick={() => {
                  setAvatarMenuOpen(false);
                  logout();
                }}
                className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-xs font-semibold text-rose-600 hover:bg-rose-50"
              >
                <LogOut className="h-3.5 w-3.5" />
                Logout
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
