import React from "react";
import {
  BrickWall,
  ClipboardCheck,
  Hammer,
  HardHat,
  PackageOpen,
  Paintbrush,
  Truck,
  Wrench,
  Zap,
} from "lucide-react";
import { getAvatarPalette, getInitials } from "../../utils/workerHelpers";

export function WorkerHeroIcon() {
  return (
    <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-[#4c1d95] via-[#6d28d9] to-[#7c3aed] text-white shadow-md ring-4 ring-violet-100/80">
      <svg width="34" height="34" viewBox="0 0 36 36" fill="none" aria-hidden="true">
        {/* Back worker silhouettes */}
        <circle cx="10.5" cy="12.5" r="3.2" fill="#ddd6fe" />
        <path d="M5.5 23.5C5.5 20.5 7.7 18.5 10.5 18.5C13.3 18.5 15.5 20.5 15.5 23.5" fill="#ddd6fe" opacity="0.85" />
        <circle cx="25.5" cy="12.5" r="3.2" fill="#ddd6fe" />
        <path d="M20.5 23.5C20.5 20.5 22.7 18.5 25.5 18.5C28.3 18.5 30.5 20.5 30.5 23.5" fill="#ddd6fe" opacity="0.85" />
        {/* Front supervisor with safety helmet */}
        <path d="M12.5 13C12.5 9.8 14.9 7.5 18 7.5C21.1 7.5 23.5 9.8 23.5 13H12.5Z" fill="#fbbf24" />
        <rect x="11.5" y="12.5" width="13" height="2" rx="1" fill="#f59e0b" />
        <circle cx="18" cy="17.2" r="3.5" fill="#ffffff" />
        <path d="M11 27.5C11 23.6 14.1 21 18 21C21.9 21 25 23.6 25 27.5" fill="#ffffff" />
      </svg>
    </div>
  );
}

export function WorkerAvatar({ name, photoUrl, id, size = "md" }) {
  const sizeClasses =
    size === "lg"
      ? "h-14 w-14 text-base rounded-2xl"
      : size === "sm"
      ? "h-8 w-8 text-[11px] rounded-full"
      : "h-9 w-9 text-xs rounded-full";

  if (photoUrl) {
    return (
      <img
        src={photoUrl}
        alt={name}
        className={`${sizeClasses} shrink-0 object-cover ring-2 ring-white shadow-xs`}
      />
    );
  }

  const palette = getAvatarPalette(id || name);
  return (
    <div
      className={`${sizeClasses} flex shrink-0 items-center justify-center bg-gradient-to-br ${palette} font-bold text-white ring-2 ring-white shadow-xs`}
    >
      {getInitials(name)}
    </div>
  );
}

export function MachineryIllustration({ category, className = "h-12 w-16" }) {
  switch (category) {
    case "Crane":
      return (
        <svg viewBox="0 0 80 60" fill="none" className={className} aria-hidden="true">
          <rect x="16" y="48" width="48" height="5" rx="2" fill="#334155" />
          <rect x="26" y="14" width="6" height="34" fill="#f59e0b" />
          <path d="M26 18L32 24M32 18L26 24M26 28L32 34M32 28L26 34" stroke="#b45309" strokeWidth="1.4" />
          <polygon points="10,14 68,14 64,19 10,19" fill="#fbbf24" />
          <polygon points="29,7 60,14 29,14" stroke="#d97706" strokeWidth="1.6" fill="none" />
          <rect x="12" y="13" width="10" height="7" rx="1.5" fill="#475569" />
          <line x1="56" y1="19" x2="56" y2="34" stroke="#475569" strokeWidth="1.8" />
          <path d="M54 34H58L56 39Z" fill="#0f172a" />
        </svg>
      );
    case "JCB / Excavator":
      return (
        <svg viewBox="0 0 80 60" fill="none" className={className} aria-hidden="true">
          <rect x="14" y="42" width="34" height="9" rx="4.5" fill="#1e293b" />
          <circle cx="20" cy="46.5" r="2.5" fill="#94a3b8" />
          <circle cx="31" cy="46.5" r="2.5" fill="#94a3b8" />
          <circle cx="42" cy="46.5" r="2.5" fill="#94a3b8" />
          <rect x="17" y="29" width="24" height="13" rx="3" fill="#f59e0b" />
          <rect x="22" y="21" width="15" height="10" rx="2" fill="#38bdf8" stroke="#1e293b" strokeWidth="1.6" />
          <path d="M41 33L55 20L66 32" stroke="#d97706" strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M62 32L70 35L65 42L59 38Z" fill="#334155" />
        </svg>
      );
    case "Bulldozer":
      return (
        <svg viewBox="0 0 80 60" fill="none" className={className} aria-hidden="true">
          <rect x="14" y="42" width="38" height="9" rx="4.5" fill="#1e293b" />
          <rect x="18" y="30" width="28" height="12" rx="3" fill="#eab308" />
          <rect x="21" y="20" width="15" height="11" rx="2" fill="#0f172a" opacity="0.85" />
          <rect x="23" y="22" width="11" height="7" rx="1" fill="#bae6fd" />
          <path d="M46 37H56" stroke="#475569" strokeWidth="3.5" strokeLinecap="round" />
          <path d="M56 26C60 28 62 38 58 49H53V26H56Z" fill="#ca8a04" />
        </svg>
      );
    case "Tractor":
      return (
        <svg viewBox="0 0 80 60" fill="none" className={className} aria-hidden="true">
          <rect x="28" y="28" width="28" height="12" rx="3" fill="#dc2626" />
          <rect x="20" y="19" width="15" height="14" rx="2" fill="#ef4444" />
          <rect x="22" y="21" width="11" height="8" rx="1" fill="#e0f2fe" />
          <rect x="48" y="20" width="3" height="9" rx="1" fill="#334155" />
          <circle cx="26" cy="43" r="10" fill="#1e293b" />
          <circle cx="26" cy="43" r="4.5" fill="#fbbf24" />
          <circle cx="53" cy="46" r="6.5" fill="#1e293b" />
          <circle cx="53" cy="46" r="3" fill="#cbd5e1" />
        </svg>
      );
    case "Concrete Mixer":
      return (
        <svg viewBox="0 0 80 60" fill="none" className={className} aria-hidden="true">
          <rect x="14" y="38" width="50" height="7" rx="2" fill="#334155" />
          <path d="M50 26H61L65 34V38H50V26Z" fill="#2563eb" />
          <rect x="53" y="28" width="7" height="5" rx="1" fill="#dbeafe" />
          <ellipse cx="32" cy="27" rx="15" ry="10" transform="rotate(-14 32 27)" fill="#f8fafc" stroke="#1d4ed8" strokeWidth="2.5" />
          <path d="M24 23L38 30" stroke="#3b82f6" strokeWidth="2.5" strokeLinecap="round" />
          <circle cx="24" cy="47" r="5.5" fill="#0f172a" />
          <circle cx="24" cy="47" r="2.2" fill="#cbd5e1" />
          <circle cx="56" cy="47" r="5.5" fill="#0f172a" />
          <circle cx="56" cy="47" r="2.2" fill="#cbd5e1" />
        </svg>
      );
    case "Concrete Pump":
      return (
        <svg viewBox="0 0 80 60" fill="none" className={className} aria-hidden="true">
          <rect x="14" y="39" width="52" height="6" rx="2" fill="#334155" />
          <rect x="50" y="27" width="14" height="12" rx="2" fill="#0284c7" />
          <rect x="18" y="30" width="26" height="9" rx="2" fill="#0ea5e9" />
          <path d="M28 30L42 15L58 22" stroke="#0369a1" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="23" cy="47" r="5" fill="#0f172a" />
          <circle cx="57" cy="47" r="5" fill="#0f172a" />
        </svg>
      );
    default:
      return (
        <svg viewBox="0 0 80 60" fill="none" className={className} aria-hidden="true">
          <rect x="16" y="32" width="44" height="13" rx="3" fill="#f59e0b" />
          <rect x="22" y="22" width="18" height="11" rx="2" fill="#475569" />
          <rect x="44" y="25" width="12" height="7" rx="1.5" fill="#334155" />
          <circle cx="26" cy="47" r="5.5" fill="#1e293b" />
          <circle cx="50" cy="47" r="5.5" fill="#1e293b" />
          <circle cx="26" cy="47" r="2.2" fill="#e2e8f0" />
          <circle cx="50" cy="47" r="2.2" fill="#e2e8f0" />
        </svg>
      );
  }
}

export function TaskBadgeIcon({ taskName = "" }) {
  const name = taskName.toLowerCase();
  if (name.includes("brick") || name.includes("masonry") || name.includes("wall")) {
    return (
      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-700">
        <BrickWall className="h-4 w-4" />
      </span>
    );
  }
  if (name.includes("shift") || name.includes("material") || name.includes("hoist")) {
    return (
      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700">
        <PackageOpen className="h-4 w-4" />
      </span>
    );
  }
  if (name.includes("formwork") || name.includes("shutter") || name.includes("carpenter")) {
    return (
      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-orange-100 text-orange-700">
        <Hammer className="h-4 w-4" />
      </span>
    );
  }
  if (name.includes("electr") || name.includes("wiring")) {
    return (
      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-yellow-100 text-yellow-700">
        <Zap className="h-4 w-4" />
      </span>
    );
  }
  if (name.includes("paint") || name.includes("primer")) {
    return (
      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-pink-100 text-pink-700">
        <Paintbrush className="h-4 w-4" />
      </span>
    );
  }
  if (name.includes("rebar") || name.includes("steel") || name.includes("plumb")) {
    return (
      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-violet-100 text-violet-700">
        <Wrench className="h-4 w-4" />
      </span>
    );
  }
  if (name.includes("concrete") || name.includes("batch")) {
    return (
      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-sky-100 text-sky-700">
        <Truck className="h-4 w-4" />
      </span>
    );
  }
  return (
    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-blue-100 text-blue-700">
      {name ? <ClipboardCheck className="h-4 w-4" /> : <HardHat className="h-4 w-4" />}
    </span>
  );
}
