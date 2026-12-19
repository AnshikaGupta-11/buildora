import React from "react";
import { useNavigate } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import {
  CementBags3DIcon,
  CuringSlab3DIcon,
  HardHat3DIcon,
  ProgressChart3DIcon,
  Survey3DIcon,
} from "./ModuleArtwork";

const MODULE_CARDS = [
  {
    num: "01",
    title: "Survey & Measurements",
    tagline: "Measure. Plan. Build.",
    path: "/survey",
    cardClass: "bw-card-orange",
    badgeClass: "bg-amber-500",
    btnClass: "bg-orange-500 hover:bg-orange-600",
    Artwork: Survey3DIcon,
  },
  {
    num: "02",
    title: "Material Management",
    tagline: "Track. Manage. Optimize.",
    path: "/materials",
    cardClass: "bw-card-blue",
    badgeClass: "bg-sky-500",
    btnClass: "bg-blue-600 hover:bg-blue-700",
    Artwork: CementBags3DIcon,
  },
  {
    num: "03",
    title: "Worker Management",
    tagline: "Assign. Track. Manage.",
    path: "/workers",
    cardClass: "bw-card-purple",
    badgeClass: "bg-violet-500",
    btnClass: "bg-violet-600 hover:bg-violet-700",
    Artwork: HardHat3DIcon,
  },
  {
    num: "04",
    title: "Curing Assistant",
    tagline: "Monitor. Ensure. Strengthen.",
    path: "/curing",
    cardClass: "bw-card-green",
    badgeClass: "bg-emerald-500",
    btnClass: "bg-emerald-600 hover:bg-emerald-700",
    Artwork: CuringSlab3DIcon,
  },
  {
    num: "05",
    title: "Progress Tracker",
    tagline: "Track. Analyze. Achieve.",
    path: "/progress",
    cardClass: "bw-card-cyan",
    badgeClass: "bg-cyan-500",
    btnClass: "bg-sky-600 hover:bg-sky-700",
    Artwork: ProgressChart3DIcon,
  },
];

export default function ModuleDock() {
  const navigate = useNavigate();

  return (
    <section className="relative z-20 mt-3 sm:mt-4">
      <div className="bw-module-tray rounded-[28px] px-3.5 pt-3.5 pb-4 sm:px-5 sm:pb-4">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-5">
          {MODULE_CARDS.map((mod) => {
            const Artwork = mod.Artwork;
            return (
              <button
                key={mod.num}
                type="button"
                onClick={() => navigate(mod.path)}
                className={`${mod.cardClass} group relative flex flex-col items-center rounded-[22px] px-3.5 pt-11 pb-4 text-center transition-all duration-200 hover:-translate-y-1.5 hover:shadow-xl`}
              >
                {/* Top-Left Number Badge */}
                <span
                  className={`${mod.badgeClass} absolute top-3 left-3 flex h-7 w-7 items-center justify-center rounded-full text-[11px] font-bold text-white shadow-sm`}
                >
                  {mod.num}
                </span>

                {/* Overlapping 3D Artwork */}
                <div className="pointer-events-none -mt-14 mb-1 transition-transform duration-200 group-hover:scale-105">
                  <Artwork />
                </div>

                <h2 className="font-display text-[15px] leading-snug font-bold text-slate-900">
                  {mod.title}
                </h2>
                <p className="mt-1 text-[11px] font-medium text-slate-600">{mod.tagline}</p>

                <span
                  className={`${mod.btnClass} mt-3 flex h-7 w-7 items-center justify-center rounded-full text-white shadow-sm transition-transform duration-200 group-hover:translate-x-0.5`}
                >
                  <ArrowRight className="h-3.5 w-3.5 stroke-[2.5]" />
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}
