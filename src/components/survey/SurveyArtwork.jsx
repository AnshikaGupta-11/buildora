import React from "react";

export function TotalStationHeroIcon() {
  return (
    <svg width="56" height="58" viewBox="0 0 64 66" fill="none" aria-hidden="true" className="drop-shadow-sm">
      <path d="M32 34L17 61" stroke="#15803d" strokeWidth="3.8" strokeLinecap="round" />
      <path d="M32 34L47 61" stroke="#16a34a" strokeWidth="3.8" strokeLinecap="round" />
      <path d="M32 34V62" stroke="#166534" strokeWidth="3.2" strokeLinecap="round" />
      <rect x="23" y="30" width="18" height="5" rx="2" fill="#1e293b" />
      <rect x="21" y="10" width="22" height="20" rx="5" fill="#22c55e" />
      <rect x="18" y="14" width="4.5" height="12" rx="2" fill="#158034" />
      <rect x="41.5" y="14" width="4.5" height="12" rx="2" fill="#158034" />
      <path d="M25 10V7C25 5.9 25.9 5 27 5H37C38.1 5 39 5.9 39 7V10" stroke="#158034" strokeWidth="3.2" />
      <circle cx="32" cy="19.5" r="6" fill="#0f172a" stroke="#dcfce7" strokeWidth="2" />
      <circle cx="32" cy="19.5" r="3" fill="#38bdf8" />
    </svg>
  );
}

export function ElevationTerrainIllustration({ rlA, rlB }) {
  const aText = `${Number.isFinite(Number(rlA)) ? Number(rlA).toFixed(2) : "0.00"} m`;
  const bText = `${Number.isFinite(Number(rlB)) ? Number(rlB).toFixed(2) : "0.00"} m`;
  const isRise = Number(rlB) >= Number(rlA);

  return (
    <div className="relative h-28 w-full overflow-hidden rounded-2xl bg-gradient-to-b from-sky-200 via-emerald-100 to-emerald-700 shadow-inner">
      <svg viewBox="0 0 320 112" className="h-full w-full" preserveAspectRatio="none" aria-hidden="true">
        {/* Distant hills */}
        <path d="M0 78 Q70 48 150 64 T320 42 L320 112 L0 112 Z" fill="#6ee7b7" opacity="0.55" />
        {/* Mid terraced mountain */}
        <path d="M0 92 Q90 62 185 52 T320 26 L320 112 L0 112 Z" fill="#10b981" opacity="0.85" />
        {/* Foreground contour ridge */}
        <path d="M0 100 Q105 78 215 62 T320 45 L320 112 L0 112 Z" fill="#047857" />
        {/* Dashed grade sightline */}
        <line
          x1="56"
          y1={isRise ? "72" : "46"}
          x2="256"
          y2={isRise ? "42" : "74"}
          stroke="#ffffff"
          strokeWidth="2.2"
          strokeDasharray="5 4"
        />
        {/* Point A Pin */}
        <circle cx="56" cy={isRise ? "72" : "46"} r="5" fill="#ef4444" stroke="#ffffff" strokeWidth="2" />
        {/* Point B Pin */}
        <circle cx="256" cy={isRise ? "42" : "74"} r="5" fill="#ef4444" stroke="#ffffff" strokeWidth="2" />
      </svg>

      {/* RL Badges */}
      <span className="absolute top-6 left-3 rounded-lg bg-white/95 px-2 py-0.5 text-[11px] font-extrabold text-slate-800 shadow-xs">
        {aText}
      </span>
      <span className="absolute top-2.5 right-3 rounded-lg bg-white/95 px-2 py-0.5 text-[11px] font-extrabold text-slate-800 shadow-xs">
        {bText}
      </span>
    </div>
  );
}

export function BenchmarkPillarIllustration({ bmId = "BM-001", verified = true }) {
  return (
    <div className="relative flex h-28 w-full items-center justify-center overflow-hidden rounded-2xl bg-gradient-to-b from-sky-100 via-emerald-50 to-amber-100/70 shadow-inner">
      <svg viewBox="0 0 280 110" className="h-full w-full" aria-hidden="true">
        {/* Soft horizon */}
        <path d="M0 78 Q140 68 280 78 L280 110 L0 110 Z" fill="#a3a380" opacity="0.45" />
        <path d="M0 84 Q140 76 280 86 L280 110 L0 110 Z" fill="#d6c7a9" />
        {/* Pillar shadow */}
        <ellipse cx="144" cy="94" rx="44" ry="8" fill="#78716c" opacity="0.35" />
        {/* Concrete Pillar Body */}
        <polygon points="108,34 156,34 162,92 104,92" fill="#cbd5e1" />
        <polygon points="156,34 172,28 176,84 162,92" fill="#94a3b8" />
        {/* Red Survey Cap */}
        <polygon points="107,23 157,23 156,35 108,35" fill="#dc2626" />
        <polygon points="157,23 173,18 172,29 156,35" fill="#991b1b" />
        <polygon points="107,23 124,18 173,18 157,23" fill="#ef4444" />
        {/* Stenciled BM Label */}
        <text
          x="132"
          y="58"
          textAnchor="middle"
          fill="#334155"
          fontSize="11"
          fontWeight="800"
          fontFamily="sans-serif"
        >
          {bmId.slice(0, 6)}
        </text>
      </svg>

      {/* Verified shield badge */}
      <span
        className={`absolute right-3 bottom-2.5 flex h-7 w-7 items-center justify-center rounded-full shadow-md ring-2 ring-white ${
          verified ? "bg-emerald-500 text-white" : "bg-amber-500 text-white"
        }`}
        title={verified ? "Verified Benchmark" : "Pending Verification"}
      >
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3">
          <polyline points="20 6 9 17 4 12" />
        </svg>
      </span>
    </div>
  );
}

export function ContourAnomalyBackdrop({ hasAnomaly }) {
  return (
    <div className="relative flex h-20 w-full items-center justify-center overflow-hidden rounded-xl bg-gradient-to-b from-slate-50 to-emerald-50/60">
      <svg viewBox="0 0 260 80" className="h-full w-full opacity-65" aria-hidden="true">
        <ellipse cx="130" cy="44" rx="95" ry="30" fill="none" stroke="#cbd5e1" strokeWidth="1" />
        <ellipse cx="130" cy="44" rx="68" ry="22" fill="none" stroke="#94a3b8" strokeWidth="1" />
        <ellipse
          cx="130"
          cy="44"
          rx="40"
          ry="13"
          fill={hasAnomaly ? "rgba(239,68,68,0.12)" : "rgba(16,185,129,0.14)"}
          stroke={hasAnomaly ? "#ef4444" : "#10b981"}
          strokeDasharray="3 3"
          strokeWidth="1.2"
        />
      </svg>
      <span
        className={`absolute flex h-7 w-7 items-center justify-center rounded-full text-white shadow-md ${
          hasAnomaly ? "bg-rose-500" : "bg-emerald-500"
        }`}
      >
        <span className="h-2.5 w-2.5 rounded-full bg-white" />
      </span>
    </div>
  );
}

export function SurveySitePlotThumbnail({ variant = "previous", label }) {
  const stroke = variant === "latest" ? "#eab308" : "#ffffff";
  const bg =
    variant === "latest"
      ? "from-stone-600 via-amber-800/70 to-emerald-900/70"
      : "from-slate-600 via-stone-700 to-emerald-950/70";

  return (
    <div className={`relative h-20 w-full overflow-hidden rounded-xl bg-gradient-to-br ${bg} shadow-inner`}>
      <svg viewBox="0 0 120 80" className="h-full w-full" aria-hidden="true">
        <rect x="8" y="10" width="104" height="60" fill="rgba(255,255,255,0.06)" />
        <line x1="0" y1="36" x2="120" y2="44" stroke="rgba(255,255,255,0.15)" strokeWidth="2" />
        <line x1="48" y1="0" x2="62" y2="80" stroke="rgba(255,255,255,0.15)" strokeWidth="2" />
        <polygon
          points={variant === "latest" ? "26,22 92,16 98,58 24,62" : "30,24 88,20 92,58 28,60"}
          fill={variant === "latest" ? "rgba(234,179,8,0.18)" : "rgba(255,255,255,0.12)"}
          stroke={stroke}
          strokeWidth="2.2"
          strokeDasharray={variant === "previous" ? "4 3" : undefined}
        />
      </svg>
      {label && (
        <span className="absolute right-1.5 bottom-1 rounded bg-black/55 px-1.5 py-0.5 text-[9.5px] font-bold text-white">
          {label}
        </span>
      )}
    </div>
  );
}

export function KpiSiteMapGraphic() {
  return (
    <svg width="68" height="48" viewBox="0 0 68 48" fill="none" aria-hidden="true" className="pointer-events-none opacity-45">
      <polygon points="34,6 62,18 34,30 6,18" fill="#6ee7b7" />
      <polygon points="6,18 34,30 34,36 6,24" fill="#34d399" />
      <polygon points="62,18 34,30 34,36 62,24" fill="#10b981" />
      <line x1="20" y1="12" x2="48" y2="24" stroke="#ffffff" strokeWidth="1.4" />
      <line x1="48" y1="12" x2="20" y2="24" stroke="#ffffff" strokeWidth="1.4" />
    </svg>
  );
}

export function KpiTrendSparkGraphic() {
  return (
    <svg width="72" height="44" viewBox="0 0 72 44" fill="none" aria-hidden="true" className="pointer-events-none opacity-65">
      <path d="M4 36 L20 26 L34 30 L50 15 L66 8" stroke="#3b82f6" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M58 8 H66 V16" stroke="#3b82f6" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="20" cy="26" r="2.5" fill="#93c5fd" />
      <circle cx="34" cy="30" r="2.5" fill="#93c5fd" />
      <circle cx="50" cy="15" r="2.5" fill="#60a5fa" />
    </svg>
  );
}

export function KpiLayersGraphic() {
  return (
    <svg width="64" height="48" viewBox="0 0 64 48" fill="none" aria-hidden="true" className="pointer-events-none opacity-55">
      <polygon points="32,26 56,34 32,42 8,34" fill="#fcd34d" />
      <polygon points="32,18 56,26 32,34 8,26" fill="#fde68a" />
      <polygon points="32,10 56,18 32,26 8,18" fill="#fef3c7" stroke="#f59e0b" strokeWidth="1.2" />
    </svg>
  );
}

export function KpiAccuracyGaugeGraphic() {
  return (
    <svg width="54" height="54" viewBox="0 0 54 54" fill="none" aria-hidden="true" className="pointer-events-none opacity-50">
      <circle cx="27" cy="27" r="21" stroke="#c4b5fd" strokeWidth="2.5" />
      <circle cx="27" cy="27" r="13" stroke="#a78bfa" strokeWidth="2" />
      <line x1="27" y1="27" x2="40" y2="14" stroke="#7c3aed" strokeWidth="2.5" strokeLinecap="round" />
      <circle cx="27" cy="27" r="3" fill="#7c3aed" />
    </svg>
  );
}

export function SurveySmartSkylineGraphic() {
  return (
    <svg viewBox="0 0 280 54" className="h-12 w-full opacity-55" fill="none" aria-hidden="true">
      <rect x="14" y="28" width="16" height="26" rx="1" fill="#94a3b8" opacity="0.45" />
      <rect x="34" y="20" width="20" height="34" rx="1" fill="#64748b" opacity="0.4" />
      <rect x="58" y="32" width="14" height="22" rx="1" fill="#94a3b8" opacity="0.45" />
      <rect x="78" y="24" width="22" height="30" rx="1" fill="#64748b" opacity="0.35" />
      {/* Tower Crane */}
      <line x1="226" y1="6" x2="226" y2="54" stroke="#475569" strokeWidth="3" />
      <line x1="186" y1="11" x2="262" y2="11" stroke="#475569" strokeWidth="2.5" />
      <line x1="226" y1="6" x2="196" y2="11" stroke="#64748b" strokeWidth="1.4" />
      <line x1="226" y1="6" x2="256" y2="11" stroke="#64748b" strokeWidth="1.4" />
      <line x1="202" y1="11" x2="202" y2="27" stroke="#475569" strokeWidth="1.4" />
      <rect x="198" y="27" width="8" height="5" rx="1" fill="#0f766e" opacity="0.7" />
      <rect x="248" y="11" width="9" height="6" rx="1" fill="#334155" opacity="0.75" />
    </svg>
  );
}
