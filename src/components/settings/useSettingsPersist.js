import { useState } from "react";
import { invoke } from "@tauri-apps/api/core";

const NOTICE_MS = 5_000;

// Writing the form to disk, and the line next to Save saying how it went
export default function useSettingsPersist({ form, setSavedPath, onSaved }) {
  const [isSaving, setIsSaving] = useState(false);
  const [notice, setNotice] = useState(null);

  const flashNotice = (text, isError) => {
    setNotice({ text, isError });
    setTimeout(() => setNotice(null), NOTICE_MS);
  };

  const persist = async (gamePath, detail = "") => {
    setIsSaving(true);
    setNotice(null);
    try {
      await invoke("save_settings", { settings: { ...form, game_path: gamePath } });
      setSavedPath(gamePath);
      flashNotice(detail ? `Saved. ${detail}` : "Saved", false);
      onSaved?.();
    } catch (error) {
      flashNotice(`Not saved: ${error}`, true);
    } finally {
      setIsSaving(false);
    }
  };

  return { persist, isSaving, notice };
}
