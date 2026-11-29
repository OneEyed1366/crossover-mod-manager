import { useRef, useState } from "react";
import { invoke } from "@tauri-apps/api/core";
import logToBackend, { LOG_LEVEL } from "../../lib/backendLog";
import libraryStatus from "../../lib/libraryStatus";
import plural from "../../lib/plural";

// The selected mod from a fresh list, keeping the sibling parts the details pane picked
const refreshSelected = (modList) => (current) => {
  if (!current) return null;
  const updated = modList.find((mod) => mod.id === current.id);
  return updated ? { ...updated, _siblings: current._siblings } : current;
};

// The mod library: the list, the selection and what is loading
export default function useModLibrary(setStatusMsg) {
  const [mods, setMods] = useState([]);
  // The backend's event listeners read the list through this
  const modsRef = useRef(mods);
  modsRef.current = mods;
  // Mods updated this session by record id: the version before and the install time they sorted by
  const [justUpdated, setJustUpdated] = useState({});
  const [selectedMod, setSelectedMod] = useState(null);
  const [loading, setLoading] = useState(false);
  const [reqProblems, setReqProblems] = useState({});

  const loadRequirementProblems = () => invoke("get_requirement_problems")
    .then(setReqProblems)
    .catch((error) => console.error("get_requirement_problems:", error));

  const loadMods = async () => {
    try {
      // Cleans up duplicates left by updates from before the fix
      await invoke("deduplicate_mods").catch((error) => console.error("deduplicate_mods:", error));
      const modList = await invoke("get_installed_mods");
      setMods(modList);
      loadRequirementProblems();
      setSelectedMod(refreshSelected(modList));
      setStatusMsg(libraryStatus(modList));
      return modList;
    } catch (error) {
      console.error("Failed to load mods:", error);
      await logToBackend(`❌ Frontend: Failed to load mods: ${error}`, LOG_LEVEL.ERROR, "system");
    }
  };

  const refreshStatus = () => setStatusMsg(libraryStatus(mods));

  // Ghosting a framework leaves the mods that need it unloaded
  const toggle = (modId, nowEnabled, kept = []) => {
    loadRequirementProblems();
    if (kept.length > 0) {
      const holders = [...new Set(kept.flatMap((entry) => entry.holders.map((holder) => holder.mod_name)))];
      setStatusMsg(`ghosted · ${plural(kept.length, "shared file")} left active for ${holders.join(", ")}`);
    }
    setMods((previous) => previous.map((mod) => (mod.id === modId ? { ...mod, enabled: nowEnabled } : mod)));
    setSelectedMod((previous) => (previous?.id === modId ? { ...previous, enabled: nowEnabled } : previous));
  };

  return {
    mods,
    modsRef,
    justUpdated,
    selectedMod,
    loading,
    reqProblems,
    set: { mods: setMods, justUpdated: setJustUpdated, selectedMod: setSelectedMod, loading: setLoading },
    loadMods,
    refreshStatus,
    toggle,
  };
}
