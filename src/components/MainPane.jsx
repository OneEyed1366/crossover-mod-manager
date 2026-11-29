import { TAB } from "../lib/modView";
import CollectionsView from "./CollectionsView";
import Manifest from "./Manifest";
import ModDetails from "./ModDetails";
import ModList, { filterMods, isShown } from "./ModList";
import Settings from "./Settings";

// The list and the details of the selected mod
function ModsView({ app }) {
  const { library, view, install, modActions, chrome } = app;
  const { mods, justUpdated, selectedMod, loading } = library;
  // A selection the search or filter hides leaves the pane empty, and comes back with the list
  const shown = filterMods(mods, { filter: view.filter, searchQuery: view.searchQuery, justUpdated });

  return (
    <div className="mod-manager">
      <div className="mod-list-pane">
        <ModList
          mods={mods}
          justUpdated={justUpdated}
          selectedMod={selectedMod}
          reqProblems={library.reqProblems}
          onSelectMod={library.set.selectedMod}
          searchQuery={view.searchQuery}
          filter={view.filter}
          sort={view.sort}
          loading={loading}
          dragActive={install.isDragActive}
        />
      </div>
      <div className="mod-details-pane">
        <ModDetails
          mod={isShown(selectedMod, shown) ? selectedMod : null}
          justUpdated={justUpdated}
          allMods={mods}
          siblings={selectedMod?._siblings || (selectedMod?.mod_id ? mods.filter((mod) => mod.mod_id === selectedMod.mod_id && !mod.removed) : [])}
          onSelectMod={library.set.selectedMod}
          onRemove={modActions.remove.request}
          onForget={modActions.forget.request}
          onToggle={library.toggle}
          onJackIn={(mod) => modActions.updateAll.updateOne(mod, modActions.reinstall.request)}
          onModsChanged={library.loadMods}
          loading={loading}
          hint={chrome.hint}
        />
      </div>
    </div>
  );
}

function SettingsView({ app }) {
  const { shell, chrome, library, health } = app;
  const openMod = (modId) => {
    const mod = library.mods.find((entry) => entry.id === modId);
    if (!mod) return;
    library.set.selectedMod(mod);
    shell.setActiveTab(TAB.MODS);
  };
  // A save, a repair or a restore can change files, so the list reloads with the self-check
  const onChanged = () => {
    health.recheck();
    library.loadMods();
  };
  return (
    <Settings
      hint={chrome.hint}
      onSaved={onChanged}
      autoScan={chrome.pendingScan}
      onAutoScanDone={() => chrome.setPendingScan(null)}
      onNavigateToMod={openMod}
    />
  );
}

// The current tab: the mods, the Config page or About
export default function MainPane({ app }) {
  const { activeTab } = app.shell;
  return (
    <main className="app-content">
      {activeTab === TAB.MODS && <ModsView app={app} />}
      {activeTab === TAB.COLLECTIONS && <CollectionsView hint={app.chrome.hint} />}
      {activeTab === TAB.MANIFEST && <Manifest version={__APP_VERSION__} />}
      {activeTab === TAB.SETTINGS && <SettingsView app={app} />}
    </main>
  );
}
