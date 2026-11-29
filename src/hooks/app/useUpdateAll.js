import { invoke } from "@tauri-apps/api/core";
import { isUpdatable, updatableMods } from "../../lib/updateBatch";

// Updates mods through the Nexus API, without a trip to the browser
export default function useUpdateAll({ library, setStatusMsg }) {
  const recordIds = updatableMods(library.mods).map((mod) => mod.id);

  const run = async (ids) => {
    try {
      await invoke("update_mods", { recordIds: ids });
    } catch (error) {
      console.error("Failed to update mods:", error);
      setStatusMsg(`✗ update failed: ${error}`);
    }
  };

  // Premium accounts fetch the new file at once; any other case goes to the browser as before
  const updateOne = async (mod, openInBrowser) => {
    const canFetch = isUpdatable(mod) && await invoke("has_premium").catch(() => false);
    if (canFetch) run([mod.id]);
    else openInBrowser(mod);
  };

  return { count: recordIds.length, start: () => run(recordIds), updateOne };
}
