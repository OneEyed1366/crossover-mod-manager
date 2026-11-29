// Save sits at the bottom of the form, with how the last save went beside it
export default function SaveBar({ save, isDisabled, hint }) {
  const { notice } = save;
  return (
    <div className="settings-actions">
      <button
        type="button"
        className="setting-button save-button"
        onClick={save.save}
        disabled={save.isSaving || isDisabled}
        {...hint("save all settings to disk")}
      >
        {save.isSaving ? "Saving..." : "Save"}
      </button>
      {notice && <span className={notice.isError ? "save-error" : "save-success"}>{notice.text}</span>}
    </div>
  );
}
