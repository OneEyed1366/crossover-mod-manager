import { PHASE } from "./phases";
import { CONFLICT_TYPE, STAGE } from "./messages";

const FULL = 100;

export const toPercent = (done, total) => (total > 0 ? Math.min(FULL, ((done || 0) / total) * FULL) : 0);

// How far the current step is, or null when it has no size to measure against
export function progressPercent(progress) {
  if (!progress) return null;
  const { stage, total_bytes, bytes_received, file_total, file_count } = progress;
  if (stage === STAGE.DOWNLOADING && total_bytes > 0) return toPercent(bytes_received, total_bytes);
  if (stage === STAGE.INSTALLING && file_total > 0) return toPercent(file_count, file_total);
  return null;
}

// Waiting on something with no known length: a bar that sweeps instead of filling
export function isIndeterminate(phase, percent, stage) {
  return phase === PHASE.WORKING && percent === null && stage !== STAGE.DONE && stage !== STAGE.ERROR;
}

const CHROME_STATUS = {
  [PHASE.INPUT]: "AWAITING INPUT",
  [PHASE.WORKING]: "TRANSFER IN PROGRESS",
  [PHASE.DONE]: "COMPLETE",
  [PHASE.REQUIREMENTS]: "AWAITING DECISION",
};

export function chromeStatus(phase, errorInfo) {
  if (errorInfo?.type === CONFLICT_TYPE) return "AWAITING DECISION";
  return CHROME_STATUS[phase] ?? "FAULT DETECTED";
}
