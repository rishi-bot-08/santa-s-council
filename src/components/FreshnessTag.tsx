import type { FreshnessStatus } from '../types/nexus';
import { freshnessDisplay } from '../utils/formatters';

interface FreshnessTagProps {
  status: FreshnessStatus;
  delayNote?: string;
}

export function FreshnessTag({ status, delayNote }: FreshnessTagProps) {
  const { label, textClass } = freshnessDisplay(status);
  return (
    <span
      title={delayNote}
      className={`font-mono-tabular text-[11px] font-semibold tracking-wide ${textClass}`}
    >
      {label}
    </span>
  );
}
