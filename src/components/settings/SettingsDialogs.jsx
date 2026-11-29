import ConfirmDialog from "../ConfirmDialog";
import ReportModal from "./ReportModal";
import plural from "../../lib/plural";
import { relocationLines } from "./relocation";
import { SAVE_DIALOG } from "./useSettingsSave";

function InvalidPathDialog({ save }) {
  return (
    <ConfirmDialog
      open
      title="Save this path?"
      message={[
        "This path doesn't look like a Cyberpunk 2077 installation: bin/x64/Cyberpunk2077.exe is missing.",
        "Mods installed here won't reach the game.",
      ]}
      confirmText="Save anyway"
      onConfirm={save.saveAnyway}
      onCancel={save.closeDialog}
    />
  );
}

function RelocateDialog({ save }) {
  const { oldPath, newPath, count } = save.dialog;
  return (
    <ConfirmDialog
      open
      title="Game path changed"
      message={`${plural(count, "installed mod")} still point to the old location. Move their files to the new one?`}
      confirmText="Move files"
      cancelText="Just change path"
      onConfirm={save.moveMods}
      onCancel={save.keepModsInPlace}
    >
      <p className="relocate-path">{oldPath}</p>
      <p className="relocate-path">{newPath}</p>
    </ConfirmDialog>
  );
}

function RelocatedDialog({ save }) {
  return (
    <ConfirmDialog
      open
      title="Moving mods"
      message={relocationLines(save.dialog.report)}
      confirmText="OK"
      cancelText={null}
      onConfirm={save.closeDialog}
      onCancel={save.closeDialog}
    />
  );
}

function CandidatePicker({ picker }) {
  return (
    <ReportModal title="Pick the installation you launch" onClose={picker.dismiss}>
      <div className="candidate-list">
        {picker.candidates.map((path) => (
          <button type="button" key={path} className="candidate-item" onClick={() => picker.choose(path)}>
            {path}
          </button>
        ))}
      </div>
    </ReportModal>
  );
}

const SAVE_DIALOGS = {
  [SAVE_DIALOG.INVALID_PATH]: InvalidPathDialog,
  [SAVE_DIALOG.RELOCATE]: RelocateDialog,
  [SAVE_DIALOG.RELOCATED]: RelocatedDialog,
};

// Whatever the form is asking about right now: the game path, or which install
export default function SettingsDialogs({ save, picker }) {
  const SaveDialog = save.dialog ? SAVE_DIALOGS[save.dialog.type] : null;
  return (
    <>
      {SaveDialog && <SaveDialog save={save} />}
      {picker.candidates && <CandidatePicker picker={picker} />}
    </>
  );
}
