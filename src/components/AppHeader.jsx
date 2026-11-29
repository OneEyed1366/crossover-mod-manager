import { TAB } from "../lib/modView";

function TabButton({ tab, label, description, activeTab, onTab, hint }) {
  return (
    <button
      type="button"
      className={activeTab === tab ? "active" : ""}
      onClick={() => onTab(tab)}
      {...hint(description)}
    >
      {label}
    </button>
  );
}

// The title and the main navigation
export default function AppHeader({ activeTab, onTab, hint, isInstallBusy, isNetrunning, isLoading, onJackIn, onSync }) {
  const tabProps = { activeTab, onTab, hint };
  const jackInHint = isInstallBusy
    ? "an install is already running"
    : "install a mod — from an nxm:// link or an archive on disk";

  return (
    <header className="app-header">
      <div className="app-header-title">
        <h1 className="app-header-game">Cyberpunk 2077</h1>
        <p className="app-header-app">Crossover Mod Manager</p>
      </div>
      <nav className="nav">
        <TabButton tab={TAB.MODS} label="Chrome" description="browse and manage installed mods" {...tabProps} />
        <TabButton
          tab={TAB.COLLECTIONS}
          label="Collections"
          description="mods grouped by the collection they came from, switch a whole one off or delete it"
          {...tabProps}
        />
        <button type="button" onClick={onJackIn} disabled={isInstallBusy} {...hint(jackInHint)}>Jack In</button>
        <button
          type="button"
          onClick={onSync}
          disabled={isLoading || isNetrunning}
          {...hint("check for mod updates, fetch details and thumbnails from Nexus")}
        >
          {isNetrunning ? "Netrunning…" : "Netrun"}
        </button>
        <TabButton tab={TAB.SETTINGS} label="Config" description="game paths, API key, and app settings" {...tabProps} />
        <TabButton tab={TAB.MANIFEST} label="About" description="version info, credits, and links" {...tabProps} />
      </nav>
    </header>
  );
}
