import React, { useState } from "react";
import { NavLink, useLocation, useNavigate } from "react-router-dom";
import { ChevronDown, LogOut, Settings as SettingsIcon, UserCheck, X } from "lucide-react";
import { SIDEBAR_NAV_ITEMS } from "../../constants/navigation";
import { useBuildWise } from "../../context/BuildWiseContext";
import BuildoraLogo from "./BuildoraLogo";

export default function Sidebar({ mobileOpen, onCloseMobile }) {
  const { user, logout, showToast } = useBuildWise();
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();

  const coreItems = SIDEBAR_NAV_ITEMS.filter((item) => item.group === "core");
  const systemItems = SIDEBAR_NAV_ITEMS.filter((item) => item.group === "system");

  const handleLogout = () => {
    logout();
  };

  const renderNavItem = (item) => {
    const Icon = item.icon;
    return (
      <NavLink
        key={item.id}
        to={item.path}
        end={item.path === "/"}
        onClick={() => onCloseMobile?.()}
        className={({ isActive }) =>
          `group flex items-center gap-2.5 rounded-[12px] px-3 py-2.5 text-[13px] font-semibold transition-all duration-200 ${
            isActive
              ? "bw-nav-active text-[#FFFFFF]"
              : "text-[#102A50] hover:bg-white/45 hover:text-[#102A50]"
          }`
        }
      >
        {({ isActive }) => (
          <>
            <Icon
              className={`h-[17px] w-[17px] shrink-0 transition-transform duration-200 group-hover:scale-105 ${
                isActive
                  ? "text-[#FFFFFF]"
                  : "text-[#102A50] group-hover:text-[#102A50]"
              }`}
              strokeWidth={isActive ? 2.2 : 1.9}
            />
            <span className="leading-snug">{item.label}</span>
          </>
        )}
      </NavLink>
    );
  };

  return (
    <>
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-900/30 backdrop-blur-xs lg:hidden"
          onClick={onCloseMobile}
          aria-hidden="true"
        />
      )}

      <aside
        className={`bw-sidebar fixed top-3 bottom-3 left-3 z-50 flex w-[232px] flex-col justify-between rounded-[24px] px-3.5 py-4 transition-all duration-300 lg:sticky lg:top-3 lg:h-[calc(100vh-24px)] lg:translate-x-0 ${
          mobileOpen ? "translate-x-0" : "-translate-x-[270px]"
        }`}
        style={{
          backgroundColor: "#B9DCFF",
          backgroundImage: "none",
        }}
      >
        {/* Top Section: Brand + Navigation */}
        <div className="flex flex-col">
          <button
            type="button"
            onClick={onCloseMobile}
            className="absolute top-3.5 right-3.5 rounded-lg p-1 text-[#102A50] hover:bg-white/45 hover:text-[#102A50] lg:hidden"
            aria-label="Close navigation menu"
          >
            <X className="h-4 w-4" />
          </button>

          {/* BUILDORA Brand Lockup */}
          <button
            type="button"
            onClick={() => {
              navigate("/");
              onCloseMobile?.();
            }}
            aria-label="BUILDORA Home"
            className="mb-4 flex w-full cursor-pointer flex-col items-center rounded-2xl px-2 pt-0.5 pb-1 text-center select-none transition hover:bg-white/20 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#174A9C]"
          >
            <BuildoraLogo className="h-[54px] w-auto" />
            <div className="font-display mt-1.5 text-[22px] leading-tight font-extrabold tracking-tight text-[#102A50]">
              BUILD<span className="text-[#174A9C]">ORA</span>
            </div>
            <p className="mt-0.5 text-[10.5px] font-medium tracking-wide text-[#102A50]">
              {location.pathname.startsWith("/curing")
                ? "Monitor • Ensure • Strengthen"
                : location.pathname.startsWith("/progress")
                ? "Track • Analyze • Achieve"
                : location.pathname.startsWith("/survey")
                ? "Measure • Map • Build Better"
                : "Plan • Build • Grow"}
            </p>
          </button>

          <nav className="flex flex-col gap-1" aria-label="Primary Sidebar Navigation">
            {coreItems.map(renderNavItem)}

            <div className="my-2.5 border-t border-[#102A50]/15" />

            {systemItems.map(renderNavItem)}
          </nav>
        </div>

        {/* Bottom Section: User Profile Card + Logout */}
        <div className="relative mt-4 flex flex-col gap-2.5">
          {profileMenuOpen && (
            <div className="bw-glass-card absolute right-0 bottom-24 left-0 z-30 rounded-2xl bg-white p-2 shadow-xl">
              <button
                type="button"
                onClick={() => {
                  setProfileMenuOpen(false);
                  navigate("/settings");
                  onCloseMobile?.();
                }}
                className="flex w-full items-center gap-2 rounded-xl px-2.5 py-2 text-left text-xs font-semibold text-slate-700 hover:bg-blue-50 hover:text-[#1b3b6f]"
              >
                <SettingsIcon className="h-3.5 w-3.5" />
                Account Settings
              </button>
              <button
                type="button"
                onClick={() => {
                  setProfileMenuOpen(false);
                  showToast(`Signed in as ${user.name} (${user.designation})`);
                }}
                className="flex w-full items-center gap-2 rounded-xl px-2.5 py-2 text-left text-xs font-semibold text-slate-700 hover:bg-blue-50 hover:text-[#1b3b6f]"
              >
                <UserCheck className="h-3.5 w-3.5" />
                Active Role: {user.designation}
              </button>
            </div>
          )}

          <button
            type="button"
            onClick={() => setProfileMenuOpen((v) => !v)}
            className="bw-profile-card relative flex w-full items-center gap-2.5 overflow-hidden rounded-[16px] px-2.5 py-2.5 text-left transition hover:brightness-110"
          >
            <span className="absolute top-2 bottom-2 left-0 w-1 rounded-r-full bg-sky-400" />
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border-2 border-sky-300/70 bg-gradient-to-br from-sky-400 to-indigo-500 text-xs font-bold text-white shadow-inner">
              {user.avatarInitials}
            </div>
            <div className="min-w-0 flex-1">
              <div className="truncate text-[12.5px] font-bold text-white">{user.name}</div>
              <div className="truncate text-[10.5px] font-medium text-blue-200">
                {user.designation}
              </div>
            </div>
            <ChevronDown
              className={`h-3.5 w-3.5 shrink-0 text-blue-200 transition-transform ${
                profileMenuOpen ? "rotate-180" : ""
              }`}
            />
          </button>

          <button
            type="button"
            onClick={handleLogout}
            className="flex w-full items-center justify-center gap-2 rounded-[12px] border border-[#102A50]/15 bg-white px-3 py-2 text-[12.5px] font-semibold text-[#102A50] shadow-xs transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700"
          >
            <LogOut className="h-4 w-4" />
            <span>Logout</span>
          </button>
        </div>
      </aside>
    </>
  );
}
