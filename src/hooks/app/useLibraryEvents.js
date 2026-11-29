import { useRef } from "react";
import { invoke } from "@tauri-apps/api/core";
import logToBackend, { LOG_LEVEL } from "../../lib/backendLog";
import { TAB } from "../../lib/modView";
import useTauriEvent from "./useTauriEvent";

const INSTALLED_DEBOUNCE_MS = 300;

// A link from the system's nxm:// handler
async function onNxmUrl(event) {
  await logToBackend("🔵 Frontend: Received NXM URL event, about to call handle_nxm_url", LOG_LEVEL.INFO, "nxm_protocol");
  try {
    await invoke("handle_nxm_url", { nxmUrl: event.payload });
  } catch (error) {
    console.error("Failed to process NXM URL from system:", error);
    alert("Failed to process NXM URL: " + error);
    await logToBackend(`🔴 Frontend error: ${error}`, LOG_LEVEL.ERROR, "nxm_protocol");
  }
}

// What the LATEST mark was decided on, for bug reports
function logInstallDecision(payload, before) {
  const record = before ? `v${before.version} update_available=${!!before.update_available}` : "not found";
  const facts = `id=${payload?.id} reinstall=${!!payload?.reinstall} same_file=${!!payload?.same_file}`;
  return logToBackend(`Frontend: mod-installed ${facts} · record before: ${record}`, LOG_LEVEL.INFO, "installation");
}

// Marks the mod LATEST and keeps it where it was in the Updates list
const markUpdated = (before, library) => library.set.justUpdated((current) => ({
  ...current,
  [before.id]: { from: before.version, sortAt: current[before.id]?.sortAt ?? before.installed_at },
}));

function askAboutRequirements(payload, install) {
  const notLoaded = payload?.missing_requirements ?? [];
  if (notLoaded.length === 0 || install.acceptedRef.current) return;
  install.set.installReqs({
    name: payload?.name,
    missing: notLoaded.filter((requirement) => !requirement.optional),
    optional: notLoaded.filter((requirement) => requirement.optional),
  });
}

async function refreshAfterInstall(payload, { library, install }) {
  // An update keeps the record's id: note what it was before reloading
  const before = payload?.reinstall ? library.modsRef.current.find((mod) => mod.id === payload?.id) : null;
  logInstallDecision(payload, before);
  if (before?.update_available && !payload?.same_file) markUpdated(before, library);
  askAboutRequirements(payload, install);
  const modList = await library.loadMods();
  const installed = modList?.find((mod) => mod.id === payload?.id);
  if (installed) library.set.selectedMod(installed);
}

function useModInstalledEvent(context) {
  const timerRef = useRef(null);
  useTauriEvent("mod-installed", (event) => {
    // The backend may emit it twice
    clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => refreshAfterInstall(event.payload, context), INSTALLED_DEBOUNCE_MS);
  });
}

// The backend events that change the mod list
export default function useLibraryEvents(context) {
  const { library, setActiveTab } = context;
  useTauriEvent("nxm-url-received", onNxmUrl);
  useTauriEvent("mod-toggled", () => library.loadMods());
  useModInstalledEvent(context);
  useTauriEvent("collection-complete", async () => {
    await logToBackend("🎉 Frontend: Collection installation complete, refreshing mod list", LOG_LEVEL.INFO, "installation");
    await library.loadMods();
    // Show everything the collection installed
    setActiveTab(TAB.MODS);
  });
}
