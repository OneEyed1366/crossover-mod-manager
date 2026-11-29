import { isJackInShown } from "../lib/installNotices";
import DevRelayOverlay from "./DevRelayOverlay";
import JackInOverlay from "./JackInOverlay";
import SideloadOverlay from "./SideloadOverlay";
import SyncOverlay from "./SyncOverlay";

function SyncScreen({ sync, mods }) {
  return (
    <SyncOverlay
      open={sync.isOpen}
      syncProgress={sync.progress}
      mods={mods}
      onStart={sync.start}
      onCancel={sync.cancel}
      onClose={sync.close}
      syncSummary={sync.summary}
    />
  );
}

function JackInScreen({ install }) {
  const { state, set, url, sideload } = install;
  return (
    <JackInOverlay
      open={isJackInShown(state)}
      progress={state.installProgress}
      requirements={state.installReqs}
      busy={install.isRunning}
      notice={state.busyNotice}
      onSubmit={url.installUrl}
      onSideload={sideload.pick}
      onRetry={() => set.installProgress(null)}
      onReinstall={url.reinstall}
      onAcceptRequirements={url.acceptRequirements}
      onCancel={() => set.nxmInput(false)}
      onDismiss={install.dismiss}
    />
  );
}

function RelayScreen({ relayStatus, onDismiss }) {
  if (!relayStatus) return null;
  return (
    <DevRelayOverlay
      stage={relayStatus.stage}
      message={relayStatus.message}
      nxmUrl={relayStatus.nxm_url ?? null}
      coldStart={relayStatus.cold_start ?? false}
      onDismiss={onDismiss}
    />
  );
}

// Everything that covers the app: the busy veil and the Jack In, sideload, sync and relay screens
export default function AppOverlays({ app }) {
  const { library, sync, install } = app;
  const { state, set, sideload } = install;
  return (
    <>
      {library.loading && (
        <div className="loading-overlay">
          <div className="spinner" />
          <p>Processing...</p>
        </div>
      )}
      <SyncScreen sync={sync} mods={library.mods} />
      <JackInScreen install={install} />
      <SideloadOverlay
        open={!!state.sideloadPath && !state.installProgress}
        archivePath={state.sideloadPath}
        onSubmit={sideload.install}
        onCancel={() => set.sideloadPath(null)}
      />
      <RelayScreen relayStatus={state.relayStatus} onDismiss={() => set.relayStatus(null)} />
    </>
  );
}
