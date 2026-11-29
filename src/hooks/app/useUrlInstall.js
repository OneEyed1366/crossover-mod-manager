import { invoke } from "@tauri-apps/api/core";
import logToBackend, { LOG_LEVEL } from "../../lib/backendLog";
import { STAGE } from "../../lib/stages";

// Must match `REQUIREMENTS_PAUSE` in main.rs: the install stopped to ask, it did not fail
const REQUIREMENTS_PAUSE = "Install paused: requirements not loaded";
const ALREADY_INSTALLED = "already installed";

// Installs from an NXM link. Every outcome comes from the backend, as a progress event or a
// rejected promise: nothing here watches for silence
export default function useUrlInstall({ state, set, setStatusMsg }) {
  const installUrl = async (url, skipRequirements = false) => {
    // A new attempt, not the continuation of one: it is asked again
    if (!skipRequirements) set.requirementsAccepted(false);
    setStatusMsg("jacking in · processing NXM URL...");
    try {
      await invoke("handle_nxm_url", { nxmUrl: url, skipRequirements });
    } catch (error) {
      const message = String(error);
      // The overlay already shows the question it stopped on
      if (message.includes(REQUIREMENTS_PAUSE)) return;
      console.error("Failed to process NXM URL:", error);
      // "Already installed" waits on Reinstall or Cancel, it did not fail
      const isQuestion = message.includes(ALREADY_INSTALLED);
      setStatusMsg(isQuestion ? "already jacked in · reinstall or cancel" : `✗ jack in failed: ${error}`);
      set.installProgress({ stage: STAGE.ERROR, message, nxm_url: url });
      await logToBackend(`Jack In failed: ${error}`, LOG_LEVEL.ERROR, "nxm_protocol");
    }
  };

  // The same link again, told not to ask a second time in this run
  const acceptRequirements = async (url) => {
    set.requirementsAccepted(true);
    await installUrl(url, true);
  };

  const reinstall = async (url) => {
    set.installProgress(null);
    setStatusMsg("reinstalling...");
    try {
      await invoke("set_force_reinstall");
      await invoke("handle_nxm_url", { nxmUrl: url, skipRequirements: state.requirementsAccepted });
    } catch (error) {
      if (String(error).includes(REQUIREMENTS_PAUSE)) return;
      console.error("Reinstall failed:", error);
      await invoke("abort_reinstall").catch((abortError) => console.error(abortError));
      set.installProgress({ stage: STAGE.ERROR, message: String(error), nxm_url: url });
    }
  };

  return { installUrl, acceptRequirements, reinstall };
}
