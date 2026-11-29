import { invoke } from "@tauri-apps/api/core";
import { open as openDialog } from "@tauri-apps/plugin-dialog";
import logToBackend, { LOG_LEVEL } from "../../lib/backendLog";
import { SIDELOAD_EXTENSIONS } from "../../lib/installNotices";
import { STAGE } from "../../lib/stages";

// Installs a mod from an archive on disk, picked in a dialog or dropped on the window
export default function useSideload({ isAccepting, set, setStatusMsg, turnAway }) {
  // The archive takes over the screen, and supersedes whatever Jack In still shows
  const openForm = (path) => {
    set.installProgress(null);
    set.nxmInput(false);
    set.sideloadPath(path);
  };

  const pick = async () => {
    if (!isAccepting) {
      turnAway("already jacking in · finish or cancel the current install first");
      return;
    }
    try {
      const selected = await openDialog({
        multiple: false,
        title: "Select a mod archive",
        filters: [{ name: "Mod archives", extensions: SIDELOAD_EXTENSIONS }],
      });
      if (selected) openForm(selected);
    } catch (error) {
      console.error("Failed to open file picker:", error);
      setStatusMsg(`✗ could not open file picker: ${error}`);
    }
  };

  const install = async (params) => {
    set.sideloadPath(null);
    setStatusMsg(`sideloading · ${params.mod_name}...`);
    try {
      await invoke("install_mod_from_local", { params });
    } catch (error) {
      console.error("Sideload failed:", error);
      setStatusMsg(`✗ sideload failed: ${error}`);
      set.installProgress({ stage: STAGE.ERROR, message: String(error) });
      await logToBackend(`Sideload failed: ${error}`, LOG_LEVEL.ERROR, "installation");
    }
  };

  return { openForm, pick, install };
}
