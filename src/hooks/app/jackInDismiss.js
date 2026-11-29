import { invoke } from "@tauri-apps/api/core";
import logToBackend, { LOG_LEVEL } from "../../lib/backendLog";
import { DISMISS_REASON, describeDismissal } from "../../lib/installNotices";
import { FILTER } from "../../lib/modView";
import { STAGE } from "../../lib/stages";

// The installed mod must not hide behind the Flatlined filter, and is selected when nothing was
function showInstalled(modList, { modName, hasSelection, library, setFilter }) {
  setFilter((current) => (current === FILTER.REMOVED ? FILTER.ALL : current));
  // `loadMods` refreshes an existing selection by id
  if (hasSelection || !modName) return;
  const installed = modList?.find((mod) => mod.name === modName && !mod.removed);
  if (installed) library.set.selectedMod(installed);
}

// A flatlined mod that got reinstalled leaves the selection
const dropStaleSelection = (library) => library.set.selectedMod(
  (current) => (current?.removed || current?.reinstall_status ? null : current),
);

function announce({ reason, wasSuccess, modName }, { setStatusMsg, library }) {
  const message = describeDismissal(reason, wasSuccess, modName);
  if (message) setStatusMsg(message);
  else library.refreshStatus();
  if (reason === DISMISS_REASON.REQUIREMENTS_CANCEL) {
    logToBackend("✗ Install cancelled: requirements not loaded", LOG_LEVEL.INFO, "installation");
  }
}

// What closing the Jack In screen does: clear the flow, say how it ended, reload the list
export function createJackInDismiss(context) {
  const { state, set, library } = context;
  return (reason) => {
    const { installProgress } = state;
    const outcome = { reason, wasSuccess: installProgress?.stage === STAGE.DONE, modName: installProgress?.mod_name };
    // The overlay showed the requirements already: no dialog after it closes
    set.installReqs(null);
    set.requirementsAccepted(false);
    set.nxmInput(false);
    set.installProgress(null);
    // The backend forgets a paused question and a Reinstall's force flag, however it was left
    invoke("abort_reinstall").catch((error) => console.error("abort_reinstall failed:", error));
    announce(outcome, context);
    const hasSelection = Boolean(library.selectedMod?.id);
    library.loadMods().then((modList) => {
      if (outcome.wasSuccess) showInstalled(modList, { ...context, modName: outcome.modName, hasSelection });
      else dropStaleSelection(library);
    });
  };
}
