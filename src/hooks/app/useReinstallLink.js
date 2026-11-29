import { useState } from "react";
import { invoke } from "@tauri-apps/api/core";
import { open as openUrl } from "@tauri-apps/plugin-shell";

const POPUP_URL = "https://www.nexusmods.com/Core/Libs/Common/Widgets/ModRequirementsPopUp";
const NEXUS_GAME_ID = 3_333;

// The file NETRUN picked as the update, unless it is the installed one (that would just reinstall)
const updateTarget = (mod) => (
  mod.update_available && mod.latest_file_id && mod.latest_file_id !== mod.file_id ? mod.latest_file_id : null
);

// Sends the user to NexusMods to download a mod's file again, or its newer one
export default function useReinstallLink({ setStatusMsg }) {
  const [confirm, setConfirm] = useState(null);

  const request = (mod) => {
    if (mod.mod_id) setConfirm({ mod });
  };

  const open = async () => {
    if (!confirm) return;
    const { mod } = confirm;
    setConfirm(null);
    const targetFileId = updateTarget(mod);
    try {
      if (targetFileId) {
        // Which record this file updates: it may carry a new name, and would become a new part
        await invoke("expect_update", { recordId: mod.id, modId: mod.mod_id, fileId: targetFileId })
          .catch((error) => console.error("expect_update:", error));
        await openUrl(`${POPUP_URL}?id=${targetFileId}&game_id=${NEXUS_GAME_ID}&nmm=1`);
        setStatusMsg("waiting for NXM link · download popup opened on nexusmods.com");
      } else {
        await openUrl(`https://www.nexusmods.com/cyberpunk2077/mods/${mod.mod_id}?tab=files`);
        setStatusMsg("waiting for NXM link · click \"Download with Mod Manager\" on nexusmods.com");
      }
    } catch (error) {
      console.error("Failed to open NexusMods:", error);
    }
  };

  return { confirm, request, open, cancel: () => setConfirm(null) };
}
