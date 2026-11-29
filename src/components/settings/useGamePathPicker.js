import { useState } from "react";
import { invoke } from "@tauri-apps/api/core";
import { open as openDialog } from "@tauri-apps/plugin-dialog";
import logToBackend, { LOG_LEVEL } from "../../lib/backendLog";
import useFlash from "./useFlash";

const LOG_CATEGORY = "system";

function logDetection(found) {
  const list = found.length > 0 ? ` : ${found.join(" | ")}` : "";
  const level = found.length > 0 ? LOG_LEVEL.INFO : LOG_LEVEL.WARNING;
  return logToBackend(`Auto-detect: found ${found.length} installation(s)${list}`, level, LOG_CATEGORY);
}

// Browsing for the game folder, or finding it in the CrossOver bottles
export default function useGamePathPicker(setPath) {
  const [isDetecting, setIsDetecting] = useState(false);
  const [result, flash] = useFlash();
  const [candidates, setCandidates] = useState(null);

  const browse = async () => {
    try {
      const bottles = await invoke("get_crossover_bottles_path");
      const selected = await openDialog({
        directory: true,
        multiple: false,
        title: "Select Game Installation Directory",
        defaultPath: bottles || undefined,
      });
      if (selected) setPath(selected);
    } catch (error) {
      console.error("Failed to select directory:", error);
    }
  };

  const detect = async () => {
    setIsDetecting(true);
    try {
      const found = (await invoke("auto_detect_game_path")) ?? [];
      logDetection(found);
      if (found.length === 0) flash("Could not detect game installation");
      else if (found.length === 1) {
        setPath(found[0]);
        flash("Game installation detected");
      } else setCandidates(found);
    } catch (error) {
      console.error("Failed to auto-detect game path:", error);
      flash("Auto-detection failed");
    } finally {
      setIsDetecting(false);
    }
  };

  const choose = (path) => {
    setPath(path);
    setCandidates(null);
    flash("Game installation selected");
  };

  return { browse, detect, choose, dismiss: () => setCandidates(null), isDetecting, result, candidates };
}
