import { LINE_TYPE } from "./lineTypes";
import { CONFLICT_TYPE, STAGE, STAGE_LABELS, friendlyError } from "./messages";

const MAX_LINES = 35;

// A very long log still cannot grow without bound
export const trimLines = (lines) => lines.slice(-MAX_LINES);

const STAGE_LINE_TYPE = { [STAGE.ERROR]: LINE_TYPE.ERROR, [STAGE.DONE]: LINE_TYPE.DONE };

// A line for one progress event. "Already installed" arrives as an error stage but asks a question
export function progressLine({ stage, message }) {
  const asksQuestion = stage === STAGE.ERROR && friendlyError(message)?.type === CONFLICT_TYPE;
  const label = asksQuestion ? "WARNING" : STAGE_LABELS[stage] || stage;
  const type = asksQuestion ? LINE_TYPE.WARNING : STAGE_LINE_TYPE[stage] ?? LINE_TYPE.STAGE;
  return { text: `[${label}] ${message}`, type };
}

const REPLACED_STAGES = [STAGE.DOWNLOADING, STAGE.INSTALLING];

// Download and install updates replace their last line instead of piling up
export function addProgressLine(lines, stage, line) {
  if (REPLACED_STAGES.includes(stage)) {
    const prefix = `[${STAGE_LABELS[stage]}`;
    const lastIndex = lines.findLastIndex((entry) => entry.type === LINE_TYPE.STAGE && entry.text.startsWith(prefix));
    if (lastIndex >= 0) {
      const updated = [...lines];
      updated[lastIndex] = line;
      return trimLines(updated);
    }
  }
  return trimLines([...lines, line]);
}

const FETCH_PREFIX = "Fetching mod #";

// Which mod and which of its files the screen names. Parts of one mod share its name
export function nextLabels(progress, current) {
  const { stage, message } = progress;
  let { modLabel, fileLabel } = current;
  // The first step of every attempt forgets the last one's file
  if (stage === STAGE.FETCHING && message?.startsWith(FETCH_PREFIX)) fileLabel = null;
  if (progress.mod_name) modLabel = progress.mod_name;
  if (progress.file_name) fileLabel = progress.file_name;
  if (!modLabel && message) {
    // The name from "Downloading file: X.zip" or "Installing X", when the backend sent none
    const named = message.match(/^Downloading file:\s*(.+)/i) ?? message.match(/^Installing (.+?)(?:\s*$)/);
    modLabel = named?.[1] ?? modLabel;
  }
  return { modLabel, fileLabel };
}
