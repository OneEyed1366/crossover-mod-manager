import { useState } from "react";
import { invoke } from "@tauri-apps/api/core";

// Purge: deletes a mod's metadata record for good, after a dialog
export default function useForgetMod({ library, setStatusMsg }) {
  const [confirm, setConfirm] = useState(null);

  const request = (modId, modName) => {
    const name = modName ?? library.mods.find((mod) => mod.id === modId)?.name ?? "this mod";
    setConfirm({ modId, modName: name });
  };

  const forget = async () => {
    if (!confirm) return;
    const { modId, modName } = confirm;
    setConfirm(null);
    library.set.loading(true);
    try {
      await invoke("forget_mod", { modId });
      await library.loadMods();
      library.set.selectedMod(null);
      setStatusMsg(`record purged: ${modName}`);
    } catch (error) {
      console.error("Failed to forget mod:", error);
      alert("Failed to forget mod: " + error);
    } finally {
      library.set.loading(false);
    }
  };

  return { confirm, request, forget, cancel: () => setConfirm(null) };
}
