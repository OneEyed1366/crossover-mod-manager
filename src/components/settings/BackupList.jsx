import { useState } from "react";
import ConfirmDialog from "../ConfirmDialog";
import { formatBackupDate, formatSize } from "./formatters";

const BACKUP_ACTION = { RESTORE: "restore", DELETE: "delete" };

const DIALOG_COPY = {
  [BACKUP_ACTION.RESTORE]: {
    title: "Restore backup?",
    confirmText: "Restore",
    message: (date) => `Replace the current mod database with the backup from ${date}? Mod files on disk are not touched.`,
  },
  [BACKUP_ACTION.DELETE]: {
    title: "Delete backup?",
    confirmText: "Delete",
    message: (date) => `Delete the backup from ${date}? The current database and mod files stay as they are.`,
  },
};

function BackupRow({ backup, onAsk, hint }) {
  return (
    <div className="backup-item">
      <div className="backup-info">
        <span className="backup-date">{formatBackupDate(backup.name)}</span>
        <span className="backup-size">{formatSize(backup.size)}</span>
      </div>
      <div className="backup-actions">
        <button
          type="button"
          className="backup-action-btn backup-restore"
          onClick={() => onAsk(BACKUP_ACTION.RESTORE, backup.name)}
          {...hint("replace current database with this backup")}
        >
          Restore
        </button>
        <button
          type="button"
          className="backup-action-btn backup-delete"
          onClick={() => onAsk(BACKUP_ACTION.DELETE, backup.name)}
          {...hint("permanently delete this backup file")}
        >
          Delete
        </button>
      </div>
    </div>
  );
}

// Saved copies of the mod database. Restoring or deleting one asks first
export default function BackupList({ backups, onRestore, onDelete, hint }) {
  const [pending, setPending] = useState(null);
  if (backups.length === 0) return null;

  const confirm = () => {
    const { action, name } = pending;
    setPending(null);
    if (action === BACKUP_ACTION.RESTORE) onRestore(name);
    else onDelete(name);
  };

  const copy = pending ? DIALOG_COPY[pending.action] : null;

  return (
    <>
      <h4 className="setting-subhead">Backups</h4>
      <div className="backup-list">
        {backups.map((backup) => (
          <BackupRow key={backup.name} backup={backup} hint={hint} onAsk={(action, name) => setPending({ action, name })} />
        ))}
      </div>
      {copy && (
        <ConfirmDialog
          open
          danger
          title={copy.title}
          message={copy.message(formatBackupDate(pending.name))}
          confirmText={copy.confirmText}
          onConfirm={confirm}
          onCancel={() => setPending(null)}
        />
      )}
    </>
  );
}
