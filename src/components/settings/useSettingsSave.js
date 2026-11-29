import { useState } from "react";
import { invoke } from "@tauri-apps/api/core";
import logToBackend, { LOG_LEVEL } from "../../lib/backendLog";
import { hasProblems } from "./relocation";
import useSettingsPersist from "./useSettingsPersist";

export const SAVE_DIALOG = { INVALID_PATH: "invalid_path", RELOCATE: "relocate", RELOCATED: "relocated" };

const LOG_CATEGORY = "system";

async function countRelocatable() {
  try {
    const mods = await invoke("get_installed_mods");
    return mods.filter((mod) => !mod.removed && mod.files && mod.files.length > 0).length;
  } catch {
    return 0; // an unreadable database only skips the offer to move files
  }
}

async function looksLikeGame(path) {
  try {
    return await invoke("validate_game_path", { path });
  } catch {
    return true; // a failed check must not block saving
  }
}

function logRelocation({ oldPath, newPath }, report) {
  const failed = report.failed?.length || 0;
  const facts = `moved ${report.moved}, not found ${report.not_found}, failed ${failed}, mods ${report.mods_affected}`;
  const level = failed > 0 ? LOG_LEVEL.WARNING : LOG_LEVEL.INFO;
  return logToBackend(`Relocate ${oldPath} to ${newPath}: ${facts}`, level, LOG_CATEGORY);
}

// What saving the form may ask first: is this the game, and should installed mods move with it
export default function useSettingsSave({ form, savedPath, setSavedPath, onSaved }) {
  const { persist, isSaving, notice } = useSettingsPersist({ form, setSavedPath, onSaved });
  const [dialog, setDialog] = useState(null);

  const proceed = async (newPath) => {
    const isPathChanged = savedPath && newPath !== savedPath;
    const count = isPathChanged ? await countRelocatable() : 0;
    if (count === 0) {
      await persist(newPath);
      return;
    }
    setDialog({ type: SAVE_DIALOG.RELOCATE, oldPath: savedPath, newPath, count });
  };

  const save = async () => {
    if (await looksLikeGame(form.game_path)) await proceed(form.game_path);
    else setDialog({ type: SAVE_DIALOG.INVALID_PATH });
  };

  const moveMods = async () => {
    const { oldPath, newPath } = dialog;
    setDialog(null);
    try {
      const report = await invoke("relocate_mods", { oldPath, newPath, deleteSource: true });
      logRelocation({ oldPath, newPath }, report);
      if (hasProblems(report)) setDialog({ type: SAVE_DIALOG.RELOCATED, report });
      await persist(newPath, `Moved ${report.moved} file(s)`);
    } catch (error) {
      logToBackend(`Relocate failed: ${error}`, LOG_LEVEL.ERROR, LOG_CATEGORY);
      setDialog({ type: SAVE_DIALOG.RELOCATED, report: { error: String(error) } });
      await persist(newPath);
    }
  };

  const keepModsInPlace = async () => {
    const { newPath } = dialog;
    setDialog(null);
    await persist(newPath);
  };

  const saveAnyway = () => {
    setDialog(null);
    return proceed(form.game_path);
  };

  return { save, isSaving, notice, dialog, closeDialog: () => setDialog(null), saveAnyway, moveMods, keepModsInPlace };
}
