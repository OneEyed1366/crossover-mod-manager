import { useEffect, useState } from "react";
import { invoke } from "@tauri-apps/api/core";

export const CHECK = { VALIDATION: "validation", WRAPPED: "wrapped", MANGLED: "mangled", LEFTOVER: "leftover" };

const CHECK_COMMANDS = {
  [CHECK.VALIDATION]: "validate_mod_files",
  [CHECK.WRAPPED]: "scan_wrapped_mods",
  [CHECK.MANGLED]: "scan_mangled_paths",
  [CHECK.LEFTOVER]: "scan_orphan_mod_dirs",
};

const outcomeOf = (settled) => (settled.status === "fulfilled" ? settled.value : { error: String(settled.reason) });

// Runs every read-only check at once, so one failing check hides none of the others
export default function useModFilesCheck({ autoScan, onAutoScanDone }) {
  const [report, setReport] = useState(null);
  const [isBusy, setIsBusy] = useState(false);

  const run = async () => {
    setIsBusy(true);
    setReport(null);
    const names = Object.keys(CHECK_COMMANDS);
    const settled = await Promise.allSettled(names.map((name) => invoke(CHECK_COMMANDS[name])));
    setReport(Object.fromEntries(names.map((name, index) => [name, outcomeOf(settled[index])])));
    setIsBusy(false);
  };

  // The startup banner's Repair button asks for the report instead of leaving the player to find it
  useEffect(() => {
    if (!autoScan) return;
    onAutoScanDone?.();
    run();
  }, [autoScan]);

  return { report, isBusy, run, close: () => setReport(null) };
}
