export const SIDELOAD_EXTENSIONS = ["zip", "7z", "rar"];

// Why the Jack In screen was closed, besides a plain Done or Dismiss
export const DISMISS_REASON = {
  CONFLICT_CANCEL: "conflict-cancel",
  REQUIREMENTS_CANCEL: "requirements-cancel",
};

// Whether the Jack In screen is up: it shows over everything, a dev relay's screen excepted
export const isJackInShown = ({ nxmInput, installProgress, relayStatus }) => (
  (nxmInput || !!installProgress) && !relayStatus
);

// The first dropped path that is a mod archive
export function findArchive(paths) {
  return paths.find((path) => SIDELOAD_EXTENSIONS.includes(path.split(".").pop()?.toLowerCase()));
}

// Names a turned-away request without its NXM link: the query string carries a download key
// A sideload path is shown by file name only, for the same reason
export function shortenTurnedAway(detail) {
  if (!detail) return null;
  const nxm = detail.match(/^nxm:\/\/([^/]+)\/mods\/(\d+)(?:\/files\/(\d+))?/i);
  if (nxm) {
    const [, game, modId, fileId] = nxm;
    const file = fileId ? ` · file ${fileId}` : "";
    return `${game} mod ${modId}${file}`;
  }
  return detail.split("/").pop() || null;
}

// The line for a request the backend turned away
export function describeTurnedAway({ source, detail } = {}) {
  const what = source === "sideload" ? "sideload" : "download";
  const label = shortenTurnedAway(detail);
  const named = label ? ` · ${label}` : "";
  return `${what} ignored · already jacking in${named}`;
}

// `seq`, not the text, is what makes a repeated rejection show again
export const nextNotice = (previous, text) => ({ text, seq: (previous?.seq ?? 0) + 1 });

// The footer line once the Jack In screen is closed, or null to show the library status again
export function describeDismissal(reason, wasSuccess, modName) {
  if (reason === DISMISS_REASON.CONFLICT_CANCEL) return "installation skipped · mod already jacked in";
  if (reason === DISMISS_REASON.REQUIREMENTS_CANCEL) return "installation cancelled · requirements not loaded";
  if (!wasSuccess) return null;
  return modName ? `✓ ${modName} jacked in successfully` : "✓ mod jacked in successfully";
}
