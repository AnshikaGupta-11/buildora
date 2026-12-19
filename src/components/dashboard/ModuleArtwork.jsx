import React from "react";

export function Survey3DIcon() {
  return (
    <svg width="78" height="72" viewBox="0 0 88 80" fill="none" aria-hidden="true" className="drop-shadow-md">
      {/* Tripod legs */}
      <path d="M44 43L24 75" stroke="#c2410c" strokeWidth="4.5" strokeLinecap="round" />
      <path d="M44 43L64 75" stroke="#ea580c" strokeWidth="4.5" strokeLinecap="round" />
      <path d="M44 43V76" stroke="#9a3412" strokeWidth="4" strokeLinecap="round" />
      <rect x="33" y="39" width="22" height="6" rx="2" fill="#334155" />
      {/* Yellow Total Station body */}
      <rect x="30" y="13" width="28" height="27" rx="6" fill="url(#surveyGrad)" />
      <rect x="26" y="18" width="6" height="16" rx="2.5" fill="#f59e0b" />
      <rect x="56" y="18" width="6" height="16" rx="2.5" fill="#d97706" />
      {/* Handle */}
      <path d="M35 13V9C35 7.3 36.3 6 38 6H50C51.7 6 53 7.3 53 9V13" stroke="#d97706" strokeWidth="4" />
      {/* Lens */}
      <circle cx="44" cy="25" r="7.5" fill="#1e293b" stroke="#cbd5e1" strokeWidth="2" />
      <circle cx="44" cy="25" r="4" fill="#38bdf8" />
      <circle cx="42.5" cy="23.5" r="1.4" fill="#ffffff" />
      <defs>
        <linearGradient id="surveyGrad" x1="30" y1="13" x2="58" y2="40" gradientUnits="userSpaceOnUse">
          <stop stopColor="#fde047" />
          <stop offset="1" stopColor="#f59e0b" />
        </linearGradient>
      </defs>
    </svg>
  );
}

export function CementBags3DIcon() {
  return (
    <svg width="84" height="72" viewBox="0 0 92 78" fill="none" aria-hidden="true" className="drop-shadow-md">
      {/* Bottom bag */}
      <rect x="14" y="45" width="64" height="21" rx="7" fill="#b48a60" />
      <rect x="14" y="45" width="64" height="15" rx="6" fill="#d6b48c" />
      <text x="46" y="56" textAnchor="middle" fill="#475569" fontSize="7.5" fontWeight="800" fontFamily="sans-serif">
        CEMENT
      </text>
      {/* Middle bag */}
      <rect x="17" y="28" width="58" height="20" rx="7" fill="#a67c52" />
      <rect x="17" y="28" width="58" height="14" rx="6" fill="#dfbf98" />
      <text x="46" y="38.5" textAnchor="middle" fill="#334155" fontSize="7.5" fontWeight="800" fontFamily="sans-serif">
        CEMENT
      </text>
      {/* Top bag */}
      <rect x="20" y="11" width="52" height="19" rx="7" fill="#9c734b" />
      <rect x="20" y="11" width="52" height="13.5" rx="6" fill="#ead0b0" />
      <text x="46" y="21" textAnchor="middle" fill="#1e293b" fontSize="7.5" fontWeight="800" fontFamily="sans-serif">
        CEMENT
      </text>
    </svg>
  );
}

export function HardHat3DIcon() {
  return (
    <svg width="80" height="70" viewBox="0 0 88 74" fill="none" aria-hidden="true" className="drop-shadow-md">
      {/* Hat Shadow */}
      <ellipse cx="44" cy="60" rx="31" ry="6" fill="#c4b5fd" opacity="0.45" />
      {/* Helmet Dome */}
      <path d="M18 47C18 27 30 16 44 16C58 16 70 27 70 47H18Z" fill="url(#hatDome)" />
      {/* Center Ridge */}
      <path d="M39 16.5C39 14 41.2 12 44 12C46.8 12 49 14 49 16.5V44H39V16.5Z" fill="#fde047" />
      {/* Front Visor Brim */}
      <path d="M12 48C12 44.5 26 42 44 42C62 42 76 44.5 76 48C76 52.5 62 56 44 56C26 56 12 52.5 12 48Z" fill="url(#hatBrim)" />
      {/* Specular highlight */}
      <ellipse cx="32" cy="29" rx="6" ry="3" transform="rotate(-24 32 29)" fill="#ffffff" opacity="0.55" />
      <defs>
        <linearGradient id="hatDome" x1="20" y1="16" x2="66" y2="48" gradientUnits="userSpaceOnUse">
          <stop stopColor="#fde047" />
          <stop offset="0.6" stopColor="#facc15" />
          <stop offset="1" stopColor="#eab308" />
        </linearGradient>
        <linearGradient id="hatBrim" x1="12" y1="44" x2="76" y2="54" gradientUnits="userSpaceOnUse">
          <stop stopColor="#facc15" />
          <stop offset="1" stopColor="#ca8a04" />
        </linearGradient>
      </defs>
    </svg>
  );
}

export function CuringSlab3DIcon() {
  return (
    <svg width="84" height="72" viewBox="0 0 92 76" fill="none" aria-hidden="true" className="drop-shadow-md">
      {/* Concrete Isometric Slab */}
      <polygon points="46,31 80,45 46,59 12,45" fill="#cbd5e1" />
      <polygon points="12,45 46,59 46,68 12,54" fill="#94a3b8" />
      <polygon points="80,45 46,59 46,68 80,54" fill="#64748b" />
      {/* Surface moisture sheen */}
      <ellipse cx="46" cy="45" rx="18" ry="6" fill="#bae6fd" opacity="0.65" />
      {/* Center Water Droplet */}
      <path d="M46 10C46 10 55 21.5 55 27.5C55 32.5 51 36.5 46 36.5C41 36.5 37 32.5 37 27.5C37 21.5 46 10 46 10Z" fill="url(#dropGrad)" />
      <circle cx="43.5" cy="26" r="2" fill="#ffffff" opacity="0.7" />
      {/* Left Water Droplet */}
      <path d="M29 22C29 22 34.5 29 34.5 33C34.5 36 32 38.5 29 38.5C26 38.5 23.5 36 23.5 33C23.5 29 29 22 29 22Z" fill="url(#dropGrad)" />
      {/* Right Water Droplet */}
      <path d="M63 22C63 22 68.5 29 68.5 33C68.5 36 66 38.5 63 38.5C60 38.5 57.5 36 57.5 33C57.5 29 63 22 63 22Z" fill="url(#dropGrad)" />
      <defs>
        <linearGradient id="dropGrad" x1="40" y1="12" x2="54" y2="36" gradientUnits="userSpaceOnUse">
          <stop stopColor="#7dd3fc" />
          <stop offset="1" stopColor="#0284c7" />
        </linearGradient>
      </defs>
    </svg>
  );
}

export function ProgressChart3DIcon() {
  return (
    <svg width="80" height="72" viewBox="0 0 88 76" fill="none" aria-hidden="true" className="drop-shadow-md">
      {/* Bars */}
      <rect x="18" y="45" width="11" height="20" rx="3" fill="#0ea5e9" />
      <rect x="33" y="36" width="11" height="29" rx="3" fill="#2563eb" />
      <rect x="48" y="26" width="11" height="39" rx="3" fill="#1d4ed8" />
      <rect x="63" y="16" width="11" height="49" rx="3" fill="#1e40af" />
      {/* Ascending Arrow */}
      <path
        d="M14 43L36 27L47 32L70 11"
        stroke="#0284c7"
        strokeWidth="4.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M60 11H71V22"
        stroke="#0284c7"
        strokeWidth="4.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
