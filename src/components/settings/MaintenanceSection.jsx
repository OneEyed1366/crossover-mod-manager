import { useState } from "react";
import { invoke } from "@tauri-apps/api/core";
import BackupList from "./BackupList";
import useBackups from "./useBackups";
import useFlash from "./useFlash";

function CleanTempButton({ flash, hint }) {
  const [isCleaning, setIsCleaning] = useState(false);

  const clean = async () => {
    setIsCleaning(true);
    try {
      flash(await invoke("clean_temp_files"));
    } catch (error) {
      flash(`Failed: ${error}`);
    } finally {
      setIsCleaning(false);
    }
  };

  return (
    <button
      type="button"
      className="setting-button"
      onClick={clean}
      disabled={isCleaning}
      {...hint("remove leftover archives and extraction dirs from /tmp")}
    >
      {isCleaning ? "Cleaning..." : "Clean temporary files"}
    </button>
  );
}

// Rare chores, folded away: the file check, the temp cleanup and the database backups
export default function MaintenanceSection({ check, onRestored, hint }) {
  const [status, flash] = useFlash();
  const backups = useBackups(flash, onRestored);

  return (
    <details className="setting-fold">
      <summary>Maintenance</summary>
      <div className="setting-fold-body">
        <div className="setting-actions-row">
          <button
            type="button"
            className="setting-button"
            onClick={check.run}
            disabled={check.isBusy}
            {...hint("look for missing, misplaced, unloadable and leftover mod files")}
          >
            {check.isBusy ? "Checking..." : "Check mod files"}
          </button>
          <CleanTempButton flash={flash} hint={hint} />
          <button
            type="button"
            className="setting-button"
            onClick={backups.create}
            {...hint("copy the mod database, collections included. Mod files are not copied")}
          >
            Back up database
          </button>
        </div>
        {status && <p className="setting-note">{status}</p>}
        <BackupList backups={backups.backups} onRestore={backups.restore} onDelete={backups.remove} hint={hint} />
      </div>
    </details>
  );
}
