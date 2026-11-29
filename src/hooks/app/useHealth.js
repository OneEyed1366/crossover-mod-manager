import { useState } from "react";
import { invoke } from "@tauri-apps/api/core";

// Issues fixed on the Config page itself; the rest carry their own button
const CONFIG_ISSUES = new Set([
  "no_game_path", "game_path_missing", "game_path_invalid", "game_path_readonly",
  "no_api_key", "orphan_mod_dirs",
]);

// The Config scan that owns each silent-breakage issue; the first one reported decides
const REPAIR_SCAN = {
  wrapped_mods: "wrapped",
  partial_wrapped_mods: "wrapped",
  mangled_paths: "mangled",
};

const SAME_FILE_ISSUE = "same_file_updates";

const issuesOf = (health) => (!health.healthy && health.issues?.length > 0 ? health.issues : []);

// The startup self-check: game path, API key and NXM handler, as a banner that cannot be missed
export default function useHealth() {
  const [issues, setIssues] = useState([]);

  const recheck = () => invoke("check_startup_health")
    .then((health) => setIssues(issuesOf(health)))
    .catch((error) => console.error("check_startup_health failed:", error));

  const registerNxm = async () => {
    await invoke("register_nxm_handler").catch((error) => console.error("register_nxm_handler failed:", error));
    recheck();
  };

  const needsSameFileCheck = issues.some((issue) => issue.code === SAME_FILE_ISSUE);

  const dismiss = () => {
    // The same-file notice is one-time: dismissing it is final
    if (needsSameFileCheck) invoke("dismiss_same_file_updates_check").catch((error) => console.error(error));
    setIssues([]);
  };

  return {
    issues,
    hasNxmIssue: issues.some((issue) => issue.code?.startsWith("nxm")),
    needsSameFileCheck,
    needsConfig: issues.some((issue) => CONFIG_ISSUES.has(issue.code)),
    repairScan: REPAIR_SCAN[issues.find((issue) => REPAIR_SCAN[issue.code])?.code],
    recheck,
    registerNxm,
    dismiss,
  };
}
