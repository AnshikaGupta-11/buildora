import React from "react";
import {
  CalendarCheck2,
  Cloud,
  CloudDrizzle,
  CloudLightning,
  CloudRain,
  CloudSun,
  Droplets,
  ShieldCheck,
  Snowflake,
  Sun,
  Thermometer,
  Truck,
} from "lucide-react";

export function CuringHeroIcon() {
  return (
    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-emerald-200 bg-gradient-to-br from-emerald-500 to-teal-700 text-white shadow-md shadow-emerald-900/15">
      <Droplets className="h-6 w-6" />
    </div>
  );
}

export function KpiPourBadge() {
  return (
    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-sky-200/80 bg-gradient-to-br from-sky-50 to-blue-100 text-[#1b3b6f] shadow-xs">
      <Truck className="h-5 w-5" />
    </div>
  );
}

export function KpiComplianceBadge() {
  return (
    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-emerald-200/80 bg-gradient-to-br from-emerald-500 to-emerald-600 text-white shadow-xs">
      <ShieldCheck className="h-5 w-5" />
    </div>
  );
}

export function KpiTasksBadge() {
  return (
    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-amber-200/80 bg-gradient-to-br from-amber-400 to-orange-500 text-white shadow-xs">
      <CalendarCheck2 className="h-5 w-5" />
    </div>
  );
}

export function KpiThermometerBadge() {
  return (
    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-sky-200/80 bg-gradient-to-br from-sky-500 to-indigo-600 text-white shadow-xs">
      <Thermometer className="h-5 w-5" />
    </div>
  );
}

export function WeatherConditionIcon({ condition = "", className = "h-10 w-10" }) {
  const c = String(condition).toLowerCase();
  if (c.includes("thunder")) {
    return <CloudLightning className={`${className} text-indigo-600`} />;
  }
  if (c.includes("heavy rain") || c.includes("shower") || c === "rain") {
    return <CloudRain className={`${className} text-sky-600`} />;
  }
  if (c.includes("drizzle") || c.includes("light rain")) {
    return <CloudDrizzle className={`${className} text-sky-500`} />;
  }
  if (c.includes("snow")) {
    return <Snowflake className={`${className} text-cyan-500`} />;
  }
  if (c.includes("partly")) {
    return <CloudSun className={`${className} text-amber-500`} />;
  }
  if (c.includes("overcast") || c.includes("fog") || c.includes("cloud")) {
    return <Cloud className={`${className} text-slate-500`} />;
  }
  return <Sun className={`${className} text-amber-400`} />;
}
