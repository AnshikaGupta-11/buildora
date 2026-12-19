import React from "react";

export function MaterialBoxesHeroIcon() {
  return (
    <svg width="58" height="58" viewBox="0 0 68 68" fill="none" aria-hidden="true" className="shrink-0 drop-shadow-sm">
      {/* Bottom Left Box */}
      <rect x="6" y="34" width="26" height="24" rx="4" fill="#ea580c" />
      <rect x="6" y="34" width="26" height="19" rx="4" fill="#fb923c" />
      <path d="M16 34H22V42L19 40L16 42V34Z" fill="#fed7aa" />
      {/* Bottom Right Box */}
      <rect x="34" y="34" width="26" height="24" rx="4" fill="#c2410c" />
      <rect x="34" y="34" width="26" height="19" rx="4" fill="#f97316" />
      <path d="M44 34H50V42L47 40L44 42V34Z" fill="#fed7aa" />
      {/* Top Center Box */}
      <rect x="20" y="10" width="26" height="24" rx="4" fill="#ea580c" />
      <rect x="20" y="10" width="26" height="19" rx="4" fill="#fdba74" />
      <path d="M30 10H36V18L33 16L30 18V10Z" fill="#fff7ed" />
    </svg>
  );
}

export function InventoryFeatureIcon() {
  return (
    <svg width="64" height="54" viewBox="0 0 80 68" fill="none" aria-hidden="true" className="drop-shadow-xs">
      <rect x="10" y="42" width="60" height="18" rx="6" fill="#a88462" />
      <rect x="10" y="42" width="60" height="12.5" rx="5.5" fill="#d7b894" />
      <text x="40" y="51" textAnchor="middle" fill="#334155" fontSize="6.8" fontWeight="800" fontFamily="sans-serif">CEMENT</text>
      <rect x="14" y="25" width="52" height="17" rx="6" fill="#9a7654" />
      <rect x="14" y="25" width="52" height="12" rx="5.5" fill="#e1c5a3" />
      <text x="40" y="33.5" textAnchor="middle" fill="#1e293b" fontSize="6.8" fontWeight="800" fontFamily="sans-serif">CEMENT</text>
      <rect x="18" y="8" width="44" height="16.5" rx="6" fill="#8f6b49" />
      <rect x="18" y="8" width="44" height="11.5" rx="5.5" fill="#edd5b8" />
      <text x="40" y="16.5" textAnchor="middle" fill="#0f172a" fontSize="6.8" fontWeight="800" fontFamily="sans-serif">CEMENT</text>
    </svg>
  );
}

export function InwardOutwardFeatureIcon() {
  return (
    <svg width="64" height="54" viewBox="0 0 80 68" fill="none" aria-hidden="true" className="drop-shadow-xs">
      {/* Dolly Frame */}
      <path d="M16 10H24L32 52H62" stroke="#334155" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
      {/* Bottom Box */}
      <rect x="33" y="30" width="26" height="20" rx="3.5" fill="#d97706" />
      <rect x="33" y="30" width="26" height="15" rx="3.5" fill="#fbbf24" />
      <rect x="43" y="30" width="6" height="7" fill="#fef3c7" />
      {/* Top Box */}
      <rect x="35" y="13" width="22" height="17" rx="3.5" fill="#b45309" />
      <rect x="35" y="13" width="22" height="12.5" rx="3.5" fill="#f59e0b" />
      <rect x="43" y="13" width="5" height="6" fill="#fef3c7" />
      {/* Wheel */}
      <circle cx="31" cy="54" r="8" fill="#1e293b" />
      <circle cx="31" cy="54" r="3.5" fill="#94a3b8" />
    </svg>
  );
}

export function StockAlertsFeatureIcon() {
  return (
    <svg width="64" height="54" viewBox="0 0 80 68" fill="none" aria-hidden="true" className="drop-shadow-xs">
      {/* Clapper */}
      <circle cx="38" cy="54" r="6" fill="#d97706" />
      {/* Bell Dome */}
      <path d="M38 12C26 12 19 21 19 34V43L13 49H63L57 43V34C57 21 50 12 38 12Z" fill="url(#bellGold)" />
      <ellipse cx="30" cy="26" rx="4" ry="8" transform="rotate(-15 30 26)" fill="#ffffff" opacity="0.45" />
      {/* Top Loop */}
      <circle cx="38" cy="10" r="3.5" fill="#b45309" />
      {/* Red Exclamation Badge */}
      <circle cx="57" cy="20" r="11" fill="#ef4444" stroke="#ffffff" strokeWidth="2.5" />
      <rect x="55.5" y="14" width="3" height="7" rx="1.5" fill="#ffffff" />
      <circle cx="57" cy="24.5" r="1.7" fill="#ffffff" />
      <defs>
        <linearGradient id="bellGold" x1="20" y1="12" x2="56" y2="50" gradientUnits="userSpaceOnUse">
          <stop stopColor="#fde047" />
          <stop offset="1" stopColor="#f59e0b" />
        </linearGradient>
      </defs>
    </svg>
  );
}

export function PurchaseSupplierFeatureIcon() {
  return (
    <svg width="64" height="54" viewBox="0 0 80 68" fill="none" aria-hidden="true" className="drop-shadow-xs">
      {/* Clipboard */}
      <rect x="16" y="11" width="34" height="44" rx="5" fill="#93c5fd" />
      <rect x="20" y="16" width="26" height="35" rx="3" fill="#ffffff" />
      <rect x="27" y="7" width="12" height="7" rx="2.5" fill="#1d4ed8" />
      <rect x="24" y="23" width="14" height="3" rx="1.5" fill="#cbd5e1" />
      <rect x="24" y="30" width="18" height="3" rx="1.5" fill="#cbd5e1" />
      <rect x="24" y="37" width="12" height="3" rx="1.5" fill="#cbd5e1" />
      {/* Shopping Cart */}
      <path d="M36 28H42L47 46H64L68 33H44" stroke="#2563eb" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" fill="#dbeafe" />
      <circle cx="49" cy="53" r="4" fill="#1e3a8a" />
      <circle cx="62" cy="53" r="4" fill="#1e3a8a" />
    </svg>
  );
}

export function UsageWastageFeatureIcon() {
  return (
    <svg width="64" height="54" viewBox="0 0 80 68" fill="none" aria-hidden="true" className="drop-shadow-xs">
      {/* Stacked Red Bricks */}
      <rect x="10" y="38" width="28" height="12" rx="2.5" fill="#c2410c" />
      <rect x="10" y="38" width="28" height="8" rx="2" fill="#ea580c" />
      <rect x="22" y="26" width="28" height="12" rx="2.5" fill="#b91c1c" />
      <rect x="22" y="26" width="28" height="8" rx="2" fill="#ef4444" />
      <rect x="14" y="14" width="26" height="12" rx="2.5" fill="#c2410c" />
      <rect x="14" y="14" width="26" height="8" rx="2" fill="#f97316" />
      {/* Aggregate / Waste Mound */}
      <path d="M40 54C43 41 51 35 58 35C65 35 72 44 74 54H40Z" fill="#94a3b8" />
      <circle cx="52" cy="48" r="2.2" fill="#64748b" />
      <circle cx="61" cy="45" r="2.4" fill="#475569" />
      <circle cx="58" cy="51" r="1.8" fill="#cbd5e1" />
    </svg>
  );
}

export function MaterialPlannerFeatureIcon() {
  return (
    <svg width="64" height="54" viewBox="0 0 80 68" fill="none" aria-hidden="true" className="drop-shadow-xs">
      {/* Calendar */}
      <rect x="14" y="14" width="42" height="38" rx="6" fill="#ffffff" stroke="#cbd5e1" strokeWidth="2" />
      <path d="M14 20C14 16.7 16.7 14 20 14H50C53.3 14 56 16.7 56 20V25H14V20Z" fill="#60a5fa" />
      <rect x="22" y="9" width="4" height="9" rx="2" fill="#1e40af" />
      <rect x="44" y="9" width="4" height="9" rx="2" fill="#1e40af" />
      <rect x="21" y="31" width="6" height="5" rx="1" fill="#dbeafe" />
      <rect x="31" y="31" width="6" height="5" rx="1" fill="#dbeafe" />
      <rect x="41" y="31" width="6" height="5" rx="1" fill="#93c5fd" />
      <rect x="21" y="40" width="6" height="5" rx="1" fill="#dbeafe" />
      <rect x="31" y="40" width="6" height="5" rx="1" fill="#3b82f6" />
      {/* Hard Hat */}
      <path d="M36 52C36 41 43 35 52 35C61 35 68 41 68 52H36Z" fill="#facc15" />
      <rect x="49" y="33" width="6" height="16" rx="2.5" fill="#fde047" />
      <path d="M33 52C33 49.5 41 48 52 48C63 48 71 49.5 71 52C71 54.8 63 56.5 52 56.5C41 56.5 33 54.8 33 52Z" fill="#eab308" />
    </svg>
  );
}

export function MaterialCategoryThumbnail({ category }) {
  switch (category) {
    case "Cement":
      return (
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-amber-50 ring-1 ring-amber-200/60">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <rect x="4" y="5" width="16" height="14" rx="3" fill="#d6b48c" stroke="#9c734b" strokeWidth="1.5" />
            <line x1="7" y1="10" x2="17" y2="10" stroke="#475569" strokeWidth="1.5" />
            <line x1="8" y1="14" x2="16" y2="14" stroke="#64748b" strokeWidth="1.5" />
          </svg>
        </span>
      );
    case "Bricks":
      return (
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-orange-50 ring-1 ring-orange-200/60">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <rect x="3" y="13" width="10" height="6" rx="1.2" fill="#ea580c" />
            <rect x="11" y="13" width="10" height="6" rx="1.2" fill="#c2410c" />
            <rect x="7" y="6" width="10" height="6" rx="1.2" fill="#f97316" />
          </svg>
        </span>
      );
    case "Sand":
      return (
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-yellow-50 ring-1 ring-yellow-200/70">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path d="M3 18C6 10 9 7 12 7C15 7 18 10 21 18H3Z" fill="#eab308" />
            <path d="M6 18C8 12 10 10 12 10C14 10 16 12 18 18H6Z" fill="#facc15" />
          </svg>
        </span>
      );
    case "Steel":
      return (
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-slate-100 ring-1 ring-slate-200">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path d="M4 17L17 4" stroke="#475569" strokeWidth="2.4" strokeLinecap="round" />
            <path d="M7 20L20 7" stroke="#64748b" strokeWidth="2.4" strokeLinecap="round" />
            <path d="M5 12L12 5" stroke="#334155" strokeWidth="2.4" strokeLinecap="round" />
          </svg>
        </span>
      );
    case "Coarse Aggregate":
      return (
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-slate-100 ring-1 ring-slate-200">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path d="M3 18C5 11 9 8 12 8C15 8 19 11 21 18H3Z" fill="#94a3b8" />
            <circle cx="10" cy="14" r="1.4" fill="#475569" />
            <circle cx="14" cy="15" r="1.3" fill="#334155" />
          </svg>
        </span>
      );
    case "Concrete":
      return (
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-sky-50 ring-1 ring-sky-200/70">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <polygon points="12,4 20,8 12,12 4,8" fill="#cbd5e1" />
            <polygon points="4,8 12,12 12,20 4,16" fill="#94a3b8" />
            <polygon points="20,8 12,12 12,20 20,16" fill="#64748b" />
          </svg>
        </span>
      );
    case "Admixtures":
      return (
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-indigo-50 ring-1 ring-indigo-200/70">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <rect x="6" y="6" width="12" height="14" rx="2.5" fill="#4f46e5" />
            <rect x="9" y="3.5" width="6" height="3" rx="1" fill="#312e81" />
            <rect x="8" y="11" width="8" height="4" rx="1" fill="#c7d2fe" />
          </svg>
        </span>
      );
    case "Pipes":
      return (
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-cyan-50 ring-1 ring-cyan-200/70">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <rect x="4" y="8" width="16" height="4" rx="2" fill="#0891b2" />
            <rect x="4" y="14" width="16" height="4" rx="2" fill="#06b6d4" />
          </svg>
        </span>
      );
    case "Electrical Materials":
      return (
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-amber-50 ring-1 ring-amber-200/70">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path d="M13 3L6 13H12L11 21L18 11H12L13 3Z" fill="#f59e0b" />
          </svg>
        </span>
      );
    default:
      return (
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-blue-50 ring-1 ring-blue-200/70">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <rect x="4" y="7" width="16" height="12" rx="2.5" fill="#3b82f6" />
            <path d="M4 11H20" stroke="#bfdbfe" strokeWidth="1.5" />
          </svg>
        </span>
      );
  }
}
