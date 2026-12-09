import type { FreshnessStatus } from '../types/nexus';

export function formatInr(value: number | null | undefined, decimals = 2): string {
  if (value === null || value === undefined || !Number.isFinite(value)) return 'Unavailable';
  return `₹${value.toLocaleString('en-IN', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  })}`;
}

export function formatCr(value: number | null | undefined): string {
  if (value === null || value === undefined || !Number.isFinite(value)) return 'Unavailable';
  const cr = value / 1e7;
  if (Math.abs(cr) >= 1000) {
    return `₹${Math.round(cr).toLocaleString('en-IN')} Cr`;
  }
  return `₹${cr.toFixed(2)} Cr`;
}

export function formatPct(value: number | null | undefined, signed = true): string {
  if (value === null || value === undefined || !Number.isFinite(value)) return 'Unavailable';
  const prefix = signed && value > 0 ? '+' : '';
  return `${prefix}${value.toFixed(2)}%`;
}

export function formatRatioPct(decimalVal: number | null | undefined): string {
  if (decimalVal === null || decimalVal === undefined || !Number.isFinite(decimalVal)) {
    return 'Unavailable';
  }
  return `${(decimalVal * 100).toFixed(2)}%`;
}

export function formatNum(value: number | null | undefined, decimals = 2): string {
  if (value === null || value === undefined || !Number.isFinite(value)) return 'Unavailable';
  return value.toLocaleString('en-IN', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
}

export function formatIstTimestamp(iso: string | null | undefined): string {
  if (!iso) return 'Unavailable';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return 'Unavailable';
  return d.toLocaleString('en-IN', {
    timeZone: 'Asia/Kolkata',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }) + ' IST';
}

export function freshnessDisplay(status: FreshnessStatus): {
  label: string;
  textClass: string;
} {
  switch (status) {
    case 'LIVE':
      return { label: 'LIVE', textClass: 'text-emerald-400' };
    case 'DELAYED':
      return { label: 'DELAYED', textClass: 'text-amber-400' };
    case 'HISTORICAL':
      return { label: 'HISTORICAL', textClass: 'text-cyan-400' };
    case 'UNAVAILABLE':
    default:
      return { label: 'UNAVAILABLE', textClass: 'text-rose-400' };
  }
}

export function safeExternalHref(url: string | null | undefined): string | null {
  if (!url) return null;
  try {
    const parsed = new URL(url);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}
