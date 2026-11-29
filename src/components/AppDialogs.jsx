import { invoke } from "@tauri-apps/api/core";
import { removeConfirmItems, removeResultItems, requirementItem } from "../lib/dialogRows";
import { isJackInShown } from "../lib/installNotices";
import CollectionAttachDialog from "./CollectionAttachDialog";
import ConfirmDialog from "./ConfirmDialog";

const RECORD_STAYS = "The record stays in your library under Flatlined.";

function RemoveConfirmDialog({ remove }) {
  const { confirm } = remove;
  const files = confirm?.shared?.length
    ? `The game files of "${confirm.modName}" will be deleted from disk, except those another mod also uses.`
    : `All game files for "${confirm?.modName}" will be deleted from disk.`;
  return (
    <ConfirmDialog
      open={!!confirm}
      title="Flatline Mod"
      message={`${files} ${RECORD_STAYS}`}
      items={removeConfirmItems(confirm)}
      confirmText="Flatline"
      cancelText="Cancel"
      danger
      onConfirm={remove.remove}
      onCancel={remove.cancel}
    />
  );
}

function RemoveResultDialog({ remove, onShowLog }) {
  const { result } = remove;
  const hasFailed = result?.failed?.length > 0;
  const message = hasFailed
    ? `Some files of "${result.modName}" could not be deleted; the mod stays slotted so you can retry.`
    : `"${result?.modName}" is flatlined.`;
  return (
    <ConfirmDialog
      open={!!result}
      title={hasFailed ? "Partially Flatlined" : "Flatlined"}
      message={message}
      items={removeResultItems(result)}
      confirmText="OK"
      cancelText=""
      auxText="Show log"
      onAux={() => { remove.dismissResult(); onShowLog(); }}
      onConfirm={remove.dismissResult}
      onCancel={remove.dismissResult}
    >
      {result?.kept?.length > 0 && (
        <ul className="cdlg-files">
          {result.kept.map((entry) => (
            <li key={entry.path} title={entry.path}>{entry.path.replace(/^.*?Cyberpunk 2077\//, "")}</li>
          ))}
        </ul>
      )}
    </ConfirmDialog>
  );
}

function OptionalItems({ optional }) {
  return (
    <ul className="cdlg-items cdlg-items-optional">
      {optional.map((requirement, i) => {
        const item = requirementItem(requirement);
        return (
          <li key={i} className="cdlg-item">
            <span className="cdlg-item-icon">{item.icon}</span>
            <span className="cdlg-item-label">{item.label}</span>
            {item.value != null && <span className="cdlg-item-value">{item.value}</span>}
          </li>
        );
      })}
    </ul>
  );
}

// What an installed mod needs that the game won't load, after the Jack In screen closed
function RequirementsDialog({ install, onShowLog }) {
  const { installReqs } = install.state;
  const hasMissing = installReqs?.missing?.length > 0;
  const hasOptional = installReqs?.optional?.length > 0;
  const close = () => install.set.installReqs(null);
  const message = hasMissing
    ? `"${installReqs?.name}" is installed. Its NexusMods page lists requirements the game won't load:`
    : `"${installReqs?.name}" is installed. Its NexusMods page also lists optional items you don't have:`;
  return (
    <ConfirmDialog
      open={!!installReqs && !isJackInShown(install.state)}
      title={hasMissing ? "Missing requirements" : "Optional requirements"}
      message={message}
      items={(installReqs?.missing ?? []).map(requirementItem)}
      confirmText="OK"
      cancelText=""
      auxText="Show log"
      onAux={() => { close(); onShowLog(); }}
      onConfirm={close}
      onCancel={close}
    >
      {hasMissing && hasOptional && <p className="cdlg-subhead">Optional, not installed</p>}
      {hasOptional && <OptionalItems optional={installReqs.optional} />}
    </ConfirmDialog>
  );
}

function ForgetDialog({ forget }) {
  return (
    <ConfirmDialog
      open={!!forget.confirm}
      title="Purge Record"
      message={`Permanently delete all metadata for "${forget.confirm?.modName}" from your library. This cannot be undone.`}
      items={[{ icon: "✗", label: "Deletes record permanently" }]}
      confirmText="Forget"
      cancelText="Cancel"
      danger
      onConfirm={forget.forget}
      onCancel={forget.cancel}
    />
  );
}

// Closing the window mid-install aborts it, so it asks first
function CloseDialog({ shell }) {
  const close = async () => {
    shell.setCloseConfirm(false);
    await invoke("cancel_install").catch((error) => console.error("cancel_install failed:", error));
    const { getCurrentWindow } = await import("@tauri-apps/api/window");
    getCurrentWindow().destroy();
  };
  return (
    <ConfirmDialog
      open={shell.closeConfirm}
      title="Installation in Progress"
      message="A mod is currently being installed. Closing now will abort the installation. Are you sure?"
      items={[
        { icon: "⚠", label: "Download/installation will be interrupted" },
        { icon: "✗", label: "Partially copied files may remain" },
      ]}
      confirmText="Close Anyway"
      cancelText="Keep Installing"
      danger
      onConfirm={close}
      onCancel={() => shell.setCloseConfirm(false)}
    />
  );
}

function ReinstallLinkDialog({ reinstall }) {
  return (
    <ConfirmDialog
      open={!!reinstall.confirm}
      title="Reinstall Mod"
      message={`Open NexusMods page for "${reinstall.confirm?.mod?.name}" to download and reinstall.`}
      items={[
        { icon: "↗", label: "NexusMods will open in your browser" },
        { icon: "↓", label: "Click \"Download with Mod Manager\" on the Files tab" },
        { icon: "◈", label: "If already installed, you'll be offered to reinstall" },
      ]}
      confirmText="Open Nexus"
      cancelText="Cancel"
      onConfirm={reinstall.open}
      onCancel={reinstall.cancel}
    />
  );
}

// Every confirmation the app asks for
export default function AppDialogs({ app }) {
  const { shell, chrome, install, modActions } = app;
  return (
    <>
      <RemoveConfirmDialog remove={modActions.remove} />
      <RemoveResultDialog remove={modActions.remove} onShowLog={chrome.showLog} />
      <RequirementsDialog install={install} onShowLog={chrome.showLog} />
      <ForgetDialog forget={modActions.forget} />
      <CloseDialog shell={shell} />
      <ReinstallLinkDialog reinstall={modActions.reinstall} />
      <CollectionAttachDialog />
    </>
  );
}
