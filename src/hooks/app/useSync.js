import { useState } from "react";
import { invoke } from "@tauri-apps/api/core";
import { listen } from "@tauri-apps/api/event";

// Between batches the backend reports a status instead of a mod
const toProgress = (payload) => ({
  current: payload.current,
  total: payload.total,
  modName: payload.mod_name || payload.status,
  error: payload.error || null,
  version: payload.version || null,
  updateAvailable: payload.update_available || false,
});

// NETRUN: fetches mod data, update checks and thumbnails from Nexus, with progress and a summary
export default function useSync({ library, setStatusMsg, recheckHealth }) {
  const [isOpen, setIsOpen] = useState(false);
  const [progress, setProgress] = useState(null);
  const [summary, setSummary] = useState(null);

  const start = async () => {
    // The same records the backend queues, so the counter is right before the first batch answers
    const queued = library.mods.filter((mod) => mod.mod_id).length;
    setProgress({ current: 0, total: queued, modName: "connecting to NexusMods…" });
    const stops = await Promise.all([
      listen("sync-progress", (event) => setProgress(toProgress(event.payload))),
      listen("sync-complete", (event) => setSummary(event.payload)),
    ]);

    setStatusMsg("netrunning · fetching mod data from nexus...");
    try {
      await invoke("sync_mod_data");
      await library.loadMods();
      // A full NETRUN settles the one-time same-file check: its banner goes
      recheckHealth();
    } catch (error) {
      console.error("Sync failed:", error);
      setStatusMsg(`✗ netrun failed: ${error}`);
      alert("Sync failed: " + error);
    } finally {
      stops.forEach((stop) => stop());
    }
  };

  const close = () => {
    setIsOpen(false);
    setProgress(null);
    setSummary(null);
  };

  const cancel = () => invoke("cancel_sync");

  return { isOpen, progress, summary, open: () => setIsOpen(true), start, close, cancel };
}
