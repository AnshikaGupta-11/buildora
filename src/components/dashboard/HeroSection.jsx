import React, { useState } from "react";
import { ArrowUpRight, Check, ChevronDown, MapPin, Plus } from "lucide-react";
import { Area, AreaChart, ResponsiveContainer, Tooltip } from "recharts";
import { useBuildWise } from "../../context/BuildWiseContext";

export default function HeroSection({ onOpenModal }) {
  const { user, projects, selectedProject, setSelectedProjectId } = useBuildWise();
  const [dropdownOpen, setDropdownOpen] = useState(false);

  const progress = selectedProject?.progress ?? 78;
  const radius = 34;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (progress / 100) * circumference;

  const statusColor =
    selectedProject?.status === "Delayed"
      ? "text-amber-600"
      : selectedProject?.status === "Completed"
      ? "text-blue-600"
      : "text-emerald-600";

  const statusHeadlineWord =
    selectedProject?.status === "Delayed" ? (
      <span className="font-bold text-amber-600">with minor delays</span>
    ) : (
      <span className="font-bold text-emerald-600">smoothly</span>
    );

  return (
    <section className="relative mt-2 grid grid-cols-1 items-center gap-4 lg:grid-cols-12">
      {/* Left: Greeting + Active Project Selector */}
      <div className="relative z-30 flex flex-col items-start lg:col-span-4">
        <h1 className="font-display text-[32px] leading-[1.12] font-semibold tracking-tight text-slate-800 sm:text-[38px]">
          Good Morning,
          <br />
          <span className="font-extrabold text-slate-950">
            {user.firstName}!{" "}
            <span className="inline-block origin-bottom-right" role="img" aria-label="wave">
              👋
            </span>
          </span>
        </h1>

        <p className="mt-2.5 text-[14.5px] font-medium text-slate-600 sm:text-[15.5px]">
          Your construction site is running {statusHeadlineWord}
        </p>

        {/* Active Project Selector Pill Card */}
        <div className="relative mt-5 w-full max-w-[330px]">
          <button
            type="button"
            onClick={() => setDropdownOpen((v) => !v)}
            className="bw-glass-card flex w-full items-center gap-3 rounded-[18px] p-2.5 pr-3.5 text-left transition hover:bg-white"
          >
            <img
              src={selectedProject?.thumbnail || "/assets/hero-site.jpg"}
              alt={selectedProject?.name}
              className="h-11 w-14 shrink-0 rounded-xl object-cover shadow-xs ring-1 ring-slate-200/70"
            />
            <div className="min-w-0 flex-1">
              <div className="truncate text-[13.5px] font-bold text-slate-800">
                {selectedProject?.name}
              </div>
              <div className="mt-0.5 flex items-center gap-1 truncate text-[11.5px] font-medium text-slate-500">
                <MapPin className="h-3 w-3 shrink-0 text-slate-400" />
                <span className="truncate">{selectedProject?.location}</span>
              </div>
            </div>
            <ChevronDown
              className={`h-4 w-4 shrink-0 text-slate-500 transition-transform ${
                dropdownOpen ? "rotate-180" : ""
              }`}
            />
          </button>

          {dropdownOpen && (
            <div className="bw-glass-card absolute top-[calc(100%+8px)] right-0 left-0 z-40 rounded-2xl p-1.5 shadow-2xl">
              <div className="px-2.5 py-1.5 text-[10.5px] font-bold tracking-wider text-slate-400 uppercase">
                Switch Active Project
              </div>
              <div className="flex max-h-56 flex-col gap-1 overflow-y-auto">
                {projects.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => {
                      setSelectedProjectId(p.id);
                      setDropdownOpen(false);
                    }}
                    className={`flex items-center justify-between rounded-xl px-2.5 py-2 text-left transition ${
                      p.id === selectedProject?.id
                        ? "bg-blue-50 text-[#1b3b6f]"
                        : "text-slate-700 hover:bg-slate-50"
                    }`}
                  >
                    <div className="min-w-0 pr-2">
                      <div className="truncate text-xs font-bold">{p.name}</div>
                      <div className="truncate text-[11px] text-slate-500">
                        {p.location} &bull; {p.progress}%
                      </div>
                    </div>
                    {p.id === selectedProject?.id && (
                      <Check className="h-4 w-4 shrink-0 text-[#1b3b6f]" />
                    )}
                  </button>
                ))}
              </div>
              <div className="mt-1 border-t border-slate-100 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    setDropdownOpen(false);
                    onOpenModal("addProject");
                  }}
                  className="flex w-full items-center gap-2 rounded-xl px-2.5 py-2 text-xs font-bold text-[#1b3b6f] hover:bg-blue-50"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Add New Project
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Center: 3D Isometric Construction Site Diorama */}
      <div className="relative flex items-center justify-center lg:col-span-5">
        {/* Soft Sky-Blue Dome Aura behind diorama */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute h-[260px] w-[260px] rounded-full bg-gradient-to-b from-sky-200/70 via-blue-100/45 to-transparent blur-md sm:h-[310px] sm:w-[310px]"
        />
        <div className="relative z-10 w-full max-w-[350px] sm:max-w-[375px]">
          <img
            src="/assets/hero-site.jpg"
            alt="BUILDORA 3D Construction Site Overview"
            className="bw-hero-diorama-mask mx-auto h-auto w-full object-contain select-none"
          />
        </div>
      </div>

      {/* Right: Floating Project Progress Card */}
      <div className="relative z-20 flex justify-center lg:col-span-3 lg:justify-end">
        <div className="bw-glass-card w-full max-w-[320px] rounded-[22px] p-4">
          <div className="flex items-center gap-3.5">
            {/* Animated SVG Progress Ring */}
            <div className="relative flex h-[84px] w-[84px] shrink-0 items-center justify-center">
              <svg className="h-full w-full -rotate-90" viewBox="0 0 84 84">
                <defs>
                  <linearGradient id="ringGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#10b981" />
                    <stop offset="100%" stopColor="#22c55e" />
                  </linearGradient>
                </defs>
                <circle
                  cx="42"
                  cy="42"
                  r={radius}
                  fill="none"
                  stroke="#e2e8f0"
                  strokeWidth="8"
                />
                <circle
                  cx="42"
                  cy="42"
                  r={radius}
                  fill="none"
                  stroke={selectedProject?.status === "Delayed" ? "#f59e0b" : "url(#ringGrad)"}
                  strokeWidth="8"
                  strokeLinecap="round"
                  strokeDasharray={circumference}
                  strokeDashoffset={strokeDashoffset}
                  className="transition-all duration-700 ease-out"
                />
              </svg>
              <span className="font-display absolute text-[20px] font-extrabold text-slate-900">
                {progress}%
              </span>
            </div>

            <div>
              <div className="font-display text-[14.5px] font-bold text-slate-800">
                Project Progress
              </div>
              <div className={`mt-1 flex items-center gap-1 text-[13px] font-bold ${statusColor}`}>
                <ArrowUpRight className="h-4 w-4 stroke-[2.6]" />
                <span>{selectedProject?.status || "On Track"}</span>
              </div>
              <div className="mt-0.5 text-[11px] font-medium text-slate-400">
                Planned: {selectedProject?.plannedProgress ?? 74}%
              </div>
            </div>
          </div>

          {/* Interactive Weekly Sparkline */}
          <div className="mt-3 h-[68px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart
                data={selectedProject?.weeklyTrend || []}
                margin={{ top: 6, right: 6, left: 6, bottom: 2 }}
              >
                <defs>
                  <linearGradient id="sparkFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#14b8a6" stopOpacity={0.28} />
                    <stop offset="100%" stopColor="#14b8a6" stopOpacity={0.0} />
                  </linearGradient>
                </defs>
                <Tooltip
                  contentStyle={{
                    borderRadius: "12px",
                    border: "1px solid rgba(255,255,255,0.9)",
                    background: "rgba(255,255,255,0.96)",
                    fontSize: "11px",
                    padding: "4px 8px",
                    boxShadow: "0 8px 20px rgba(15,23,42,0.12)",
                  }}
                  formatter={(value) => [`${value}%`, "Actual"]}
                  labelFormatter={(label) => `Week ${label}`}
                />
                <Area
                  type="monotone"
                  dataKey="actual"
                  stroke="#0d9488"
                  strokeWidth={2.3}
                  fill="url(#sparkFill)"
                  dot={{ r: 3, fill: "#ffffff", stroke: "#0d9488", strokeWidth: 2 }}
                  activeDot={{ r: 4.5, fill: "#0d9488", stroke: "#ffffff", strokeWidth: 2 }}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </section>
  );
}
