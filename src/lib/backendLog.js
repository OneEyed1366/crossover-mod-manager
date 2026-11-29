import { invoke } from "@tauri-apps/api/core";

export const LOG_LEVEL = { INFO: "info", WARNING: "warning", ERROR: "error" };

// A line in the backend's log, the one the footer panel and bug reports read
export default function logToBackend(message, level, category) {
  return invoke("add_log_entry", { message, level, category })
    .catch((error) => console.error("Failed to log to backend:", error));
}
