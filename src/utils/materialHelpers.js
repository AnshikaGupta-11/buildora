export function getMaterialStockStatus(mat) {
  const stock = Number(mat?.stock ?? 0);
  const min = Number(mat?.minThreshold ?? 0);

  if (stock <= 0) {
    return { label: "Out of Stock", shortLabel: "Out", tone: "rose", level: 3 };
  }
  if (min > 0 && stock <= min * 0.5) {
    return { label: "Critical Stock", shortLabel: "Critical", tone: "rose", level: 2 };
  }
  if (stock < min) {
    return { label: "Low Stock", shortLabel: "Low", tone: "amber", level: 1 };
  }
  return { label: "In Stock", shortLabel: "Good", tone: "emerald", level: 0 };
}

export function getMaterialTotalValue(mat) {
  const stock = Number(mat?.stock ?? 0);
  const price = Number(mat?.unitPrice ?? 0);
  return Number((Math.max(0, stock) * Math.max(0, price)).toFixed(2));
}

export function getRecommendedReorderQty(mat) {
  const stock = Number(mat?.stock ?? 0);
  const min = Number(mat?.minThreshold ?? 0);
  const max = Number(mat?.maxCapacity ?? min * 2);
  const target = max > min ? max : min * 2;
  return Math.max(0, Number((target - stock).toFixed(2)));
}

export function getPlanAvailability(plan, availableQty) {
  const required = Math.max(0, Number(plan?.requiredQty ?? 0));
  const available = Math.max(0, Number(availableQty ?? 0));
  const shortageQty = Math.max(0, Number((required - available).toFixed(2)));

  if (shortageQty === 0) {
    return {
      status: "Sufficient",
      shortLabel: "Enough",
      tone: "emerald",
      shortageQty: 0,
    };
  }
  if (available <= 0 || available < required * 0.5) {
    return {
      status: "Critical",
      shortLabel: "Critical",
      tone: "rose",
      shortageQty,
    };
  }
  return {
    status: "Shortage",
    shortLabel: "Shortage",
    tone: "amber",
    shortageQty,
  };
}

export function formatINR(value) {
  const num = Number(value || 0);
  return `₹${num.toLocaleString("en-IN", { maximumFractionDigits: 0 })}`;
}

export function formatCompactINR(value) {
  const num = Number(value || 0);
  if (num >= 10000000) return `₹${(num / 10000000).toFixed(2)} Cr`;
  if (num >= 100000) return `₹${(num / 100000).toFixed(2)} L`;
  return formatINR(num);
}

export function formatRelativeTime(isoOrDate) {
  if (!isoOrDate) return "Recently";
  const d = new Date(isoOrDate);
  if (Number.isNaN(d.getTime())) return String(isoOrDate);
  const diffMs = Date.now() - d.getTime();
  if (diffMs < 0) return d.toLocaleDateString("en-GB", { day: "2-digit", month: "short" });
  const mins = Math.floor(diffMs / 60000);
  if (mins < 2) return "Just now";
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days < 7) return `${days}d ago`;
  return d.toLocaleDateString("en-GB", { day: "2-digit", month: "short" });
}

export function normalizeMaterialRecord(mat, projects = []) {
  const defaultProj = projects[0] || {
    id: "proj-abc-res",
    name: "ABC Residential Building",
  };
  const proj = projects.find((p) => p.id === mat.projectId) || defaultProj;
  return {
    id: mat.id || `MAT-${Date.now()}`,
    name: mat.name || "Construction Material",
    category: mat.category || "Other Construction Materials",
    description: mat.description || "",
    unit: mat.unit || "Nos",
    stock: Number(mat.stock ?? 0),
    minThreshold: Number(mat.minThreshold ?? 10),
    maxCapacity: Number(mat.maxCapacity ?? 100),
    unitPrice: Number(mat.unitPrice ?? 0),
    supplierId: mat.supplierId || "",
    supplier: mat.supplier || "Unassigned Supplier",
    storageLocation: mat.storageLocation || "Main Site Yard",
    projectId: mat.projectId || proj.id,
    projectName: mat.projectName || proj.name,
    lastUpdated:
      mat.lastUpdated ||
      (() => {
        const d = new Date();
        return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(
          d.getDate()
        ).padStart(2, "0")}`;
      })(),
  };
}
