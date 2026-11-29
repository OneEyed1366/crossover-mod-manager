import { useState } from "react";
import { invoke } from "@tauri-apps/api/core";
import { FILTER } from "../../lib/modView";

// Parts of one mod share its name: the file name tells them apart
function displayName(mod, mods) {
  const hasSiblings = mod?.mod_id && mods.some((other) => other.id !== mod.id && other.mod_id === mod.mod_id && !other.removed);
  const file = hasSiblings && mod.file_name ? ` · ${mod.file_name}` : "";
  return `${mod?.name ?? "this mod"}${file}`;
}

// Flatline: deletes a mod's game files, with a dialog first and a report after
export default function useRemoveMod({ library, setStatusMsg, setFilter }) {
  const [confirm, setConfirm] = useState(null);
  const [result, setResult] = useState(null);

  const request = async (modId) => {
    const mod = library.mods.find((entry) => entry.id === modId);
    // Files other live mods hold stay on disk: the dialog says which
    const shared = await invoke("get_shared_files", { modId }).catch((error) => {
      console.error("get_shared_files:", error);
      return [];
    });
    setConfirm({ modId, modName: displayName(mod, library.mods), total: mod?.files?.length ?? 0, shared });
  };

  const remove = async () => {
    if (!confirm) return;
    const { modId, modName } = confirm;
    setConfirm(null);
    library.set.loading(true);
    try {
      const report = await invoke("remove_mod", { modId });
      const modList = (await library.loadMods()) ?? library.modsRef.current;
      const target = modList.find((entry) => entry.id === modId) ?? null;
      library.set.selectedMod(target);
      // Files can survive a removal (locked, no permission): then the record stays live
      if (target && !target.removed) {
        setStatusMsg(report.message);
      } else {
        setFilter(FILTER.REMOVED);
        setStatusMsg(`flatlined: ${modName}`);
      }
      // The list alone does not say what happened on disk
      setResult({ ...report, modName });
    } catch (error) {
      console.error("Failed to remove mod:", error);
      alert("Failed to remove mod: " + error);
    } finally {
      library.set.loading(false);
    }
  };

  return { confirm, result, request, remove, cancel: () => setConfirm(null), dismissResult: () => setResult(null) };
}
