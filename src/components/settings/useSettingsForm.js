import { useEffect, useState } from "react";
import { invoke } from "@tauri-apps/api/core";

const EMPTY_FORM = { game_path: "", mod_storage_path: "", nexusmods_api_key: "", show_splash: true };

// Only the fields the Config form owns: the backend keeps the rest across a save
function formFrom(settings) {
  return {
    game_path: settings.game_path || "",
    mod_storage_path: settings.mod_storage_path || "",
    nexusmods_api_key: settings.nexusmods_api_key || "",
    show_splash: settings.show_splash !== false,
  };
}

// The form as last loaded or saved, and the game path it was loaded with
export default function useSettingsForm() {
  const [form, setForm] = useState(EMPTY_FORM);
  const [savedPath, setSavedPath] = useState("");

  useEffect(() => {
    invoke("get_settings")
      .then((settings) => {
        setForm(formFrom(settings));
        setSavedPath(settings.game_path || "");
      })
      .catch((error) => console.error("Failed to load settings:", error));
  }, []);

  const setField = (name, value) => setForm((current) => ({ ...current, [name]: value }));

  return { form, setField, savedPath, setSavedPath };
}
