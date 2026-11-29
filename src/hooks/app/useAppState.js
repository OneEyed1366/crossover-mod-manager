import { useState } from "react";
import { TAB } from "../../lib/modView";
import useForgetMod from "./useForgetMod";
import useHealth from "./useHealth";
import useHoverHint from "./useHoverHint";
import useInstall from "./useInstall";
import useInstallEvents from "./useInstallEvents";
import useLibraryEvents from "./useLibraryEvents";
import useModLibrary from "./useModLibrary";
import useModView from "./useModView";
import useReinstallLink from "./useReinstallLink";
import useRemoveMod from "./useRemoveMod";
import useStartup from "./useStartup";
import useSync from "./useSync";
import useUpdateAll from "./useUpdateAll";

// The app's state and everything that changes it, wired together
export default function useAppState() {
  const [statusMsg, setStatusMsg] = useState(null);
  const [activeTab, setActiveTab] = useState(TAB.MODS);
  const [isBooting, setIsBooting] = useState(true);
  const [closeConfirm, setCloseConfirm] = useState(false);
  const [openLogs, setOpenLogs] = useState(0);
  // A Config scan the health banner's Repair button asked for
  const [pendingScan, setPendingScan] = useState(null);

  const hover = useHoverHint();
  const view = useModView();
  const library = useModLibrary(setStatusMsg);
  const health = useHealth();
  const sync = useSync({ library, setStatusMsg, recheckHealth: health.recheck });
  const install = useInstall({ library, setStatusMsg, syncProgress: sync.progress, setFilter: view.set.filter });
  const forModActions = { library, setStatusMsg, setFilter: view.set.filter };
  const modActions = {
    remove: useRemoveMod(forModActions),
    forget: useForgetMod(forModActions),
    reinstall: useReinstallLink(forModActions),
    updateAll: useUpdateAll(forModActions),
  };

  useStartup({
    loadMods: library.loadMods,
    recheckHealth: health.recheck,
    installUrl: install.url.installUrl,
    setBooting: setIsBooting,
    setStatusMsg,
  });
  useLibraryEvents({ library, install, setActiveTab });
  useInstallEvents({ install, setCloseConfirm });

  return {
    shell: { statusMsg, setStatusMsg, activeTab, setActiveTab, isBooting, setIsBooting, closeConfirm, setCloseConfirm },
    chrome: { ...hover, openLogs, showLog: () => setOpenLogs((count) => count + 1), pendingScan, setPendingScan },
    view,
    library,
    health,
    sync,
    install,
    modActions,
  };
}
