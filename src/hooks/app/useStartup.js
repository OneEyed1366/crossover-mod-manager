import { useEffect } from "react";
import { invoke } from "@tauri-apps/api/core";

const FOCUS_DEBOUNCE_MS = 500;
const STARTUP_LINK_DELAY_MS = 300;

// Reloads the mods and re-runs the self-check on window focus, so fixing Config needs no restart
function useFocusRefresh(loadMods, recheckHealth) {
  useEffect(() => {
    let timer = null;
    let isBusy = false;
    const onFocus = () => {
      if (isBusy) return;
      clearTimeout(timer);
      timer = setTimeout(() => {
        isBusy = true;
        loadMods().finally(() => { isBusy = false; });
        recheckHealth();
      }, FOCUS_DEBOUNCE_MS);
    };
    const controller = new AbortController();
    window.addEventListener("focus", onFocus, { signal: controller.signal });
    return () => {
      controller.abort();
      clearTimeout(timer);
    };
  }, []);
}

// A link the app was started with skips the splash: a dev instance takes it, or it installs here
async function openStartupLink({ installUrl, setBooting, setStatusMsg }) {
  const url = await invoke("get_startup_nxm_url");
  if (!url) return;
  setBooting(false);
  const relayed = await invoke("try_relay", { nxmUrl: url }).catch(() => false);
  if (relayed) {
    setStatusMsg("relayed to dev instance");
    return;
  }
  setTimeout(() => installUrl(url), STARTUP_LINK_DELAY_MS);
}

// What runs once when the app opens
export default function useStartup(deps) {
  const { loadMods, recheckHealth, setBooting } = deps;

  useEffect(() => {
    loadMods();
    openStartupLink(deps).catch((error) => console.error("startup link failed:", error));
    invoke("get_settings")
      .then((settings) => { if (settings.show_splash === false) setBooting(false); })
      .catch((error) => console.error("get_settings failed:", error));
    invoke("check_and_run_first_setup").catch((error) => console.error("Failed to run first setup:", error));
    recheckHealth();
  }, []);

  useFocusRefresh(loadMods, recheckHealth);
}
