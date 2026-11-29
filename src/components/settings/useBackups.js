import { useEffect, useState } from "react";
import { invoke } from "@tauri-apps/api/core";

// The saved copies of the mod database (collections live in it too), and what can be done to them
export default function useBackups(flash, onRestored) {
  const [backups, setBackups] = useState([]);

  const load = async () => {
    try {
      setBackups(await invoke("list_backups"));
    } catch (error) {
      console.error("list_backups failed:", error);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const run = async (command, args, describe) => {
    try {
      flash(describe(await invoke(command, args)));
      await load();
      return true;
    } catch (error) {
      flash(`Failed: ${error}`);
      return false;
    }
  };

  const restore = async (name) => {
    const isRestored = await run("restore_backup", { name }, () => "Restored. Reloading mods...");
    if (isRestored) onRestored?.();
  };

  return {
    backups,
    create: () => run("backup_database", {}, (name) => `Backup created: ${name}`),
    restore,
    remove: (name) => run("delete_backup", { name }, () => "Backup deleted"),
  };
}
