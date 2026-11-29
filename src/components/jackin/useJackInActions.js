import { invoke } from "@tauri-apps/api/core";
import { DISMISS_REASON } from "../../lib/installNotices";
import { LINE_TYPE } from "./lineTypes";
import { trimLines } from "./transcript";
import { PHASE } from "./phases";

const ABORT_FALLBACK_MS = 3_000;
const ABORTED_LINE = { text: "[ABORTED] Installation cancelled by user", type: LINE_TYPE.ERROR };

const withAbortedLine = (lines) => {
  if (lines.some((line) => line.type === LINE_TYPE.ERROR)) return lines;
  return trimLines([...lines, ABORTED_LINE]);
};

async function abortInstall({ set, terminal }) {
  set.isCancelling(true);
  await invoke("cancel_install").catch((error) => console.error("cancel_install failed:", error));
  // The backend answers with an error event, and if it stays silent the screen shows the outcome
  setTimeout(() => {
    set.isCancelling(false);
    set.phase((current) => {
      if (current !== PHASE.WORKING) return current;
      terminal.update(withAbortedLine);
      return PHASE.ERROR;
    });
  }, ABORT_FALLBACK_MS);
}

// What the buttons do: each moves the run, then tells the app through `callbacks`
export default function useJackInActions(run, progress, busy, callbacks) {
  const { onSubmit, onRetry, onReinstall, onAcceptRequirements, onDismiss } = callbacks;
  const { phase, go } = run;
  const currentLink = () => run.lastNxmUrl || progress?.nxm_url;

  const close = () => {
    const wasAsking = phase === PHASE.REQUIREMENTS;
    go.backToInput();
    onDismiss(wasAsking ? DISMISS_REASON.REQUIREMENTS_CANCEL : undefined);
  };

  const submit = (link) => {
    go.begin(link);
    onSubmit(link);
  };

  const retry = () => {
    // Mid-run it would resubmit the previous link and wipe the running install's name and lines
    if (busy) return;
    const link = currentLink();
    if (!link) {
      console.warn("Retry: no URL available");
      return;
    }
    go.restart();
    onRetry?.();
    onSubmit(link);
  };

  const acceptRequirements = () => {
    const link = progress?.nxm_url || run.lastNxmUrl;
    if (!link || !onAcceptRequirements) return;
    go.resume();
    onAcceptRequirements(link);
  };

  const cancelConflict = () => {
    go.backToInput();
    onDismiss(DISMISS_REASON.CONFLICT_CANCEL);
  };

  const reinstall = () => {
    const link = currentLink();
    if (!link || !onReinstall) return;
    go.restart();
    onRetry?.();
    onReinstall(link);
  };

  const abort = () => abortInstall(run);

  return { close, submit, abort, retry, acceptRequirements, cancelConflict, reinstall };
}
