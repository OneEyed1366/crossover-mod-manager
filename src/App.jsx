import ActionBar from "./components/ActionBar";
import AppDialogs from "./components/AppDialogs";
import AppFooter from "./components/AppFooter";
import AppHeader from "./components/AppHeader";
import AppOverlays from "./components/AppOverlays";
import HealthBanner from "./components/HealthBanner";
import MainPane from "./components/MainPane";
import SplashScreen from "./components/SplashScreen";
import useAppState from "./hooks/app/useAppState";
import { TAB } from "./lib/modView";
import "./App.css";

export default function App() {
  const app = useAppState();
  const { shell, chrome, view, library, health, sync, install } = app;
  const openConfig = () => shell.setActiveTab(TAB.SETTINGS);
  const repair = (scan) => {
    chrome.setPendingScan(scan);
    openConfig();
  };

  return (
    <div className="app">
      {shell.isBooting && <SplashScreen onDone={() => shell.setIsBooting(false)} />}
      <AppHeader
        activeTab={shell.activeTab}
        onTab={shell.setActiveTab}
        hint={chrome.hint}
        isInstallBusy={install.isBusy}
        isNetrunning={!!sync.progress}
        isLoading={library.loading}
        onJackIn={() => install.set.nxmInput(true)}
        onSync={sync.open}
      />
      <HealthBanner health={health} onSync={sync.open} onRepair={repair} onConfig={openConfig} />
      {shell.activeTab === TAB.MODS && (
        <ActionBar
          view={view}
          hint={chrome.hint}
          updates={{ ...app.modActions.updateAll, isDisabled: install.isBusy }}
        />
      )}
      <MainPane app={app} />
      <AppOverlays app={app} />
      <AppDialogs app={app} />
      <AppFooter
        version={__APP_VERSION__}
        build={__BUILD_ID__}
        commit={__GIT_COMMIT__}
        status={shell.statusMsg}
        hoverHint={chrome.hoverHint}
        openLogs={chrome.openLogs}
      />
    </div>
  );
}
