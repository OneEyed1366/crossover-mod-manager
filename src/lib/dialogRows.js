import plural from "./plural";
import { REQUIREMENT_STATE, describeRequirementState } from "./requirementState";

const hasLiveHolder = (entry) => entry.holders.some((holder) => holder.enabled);
const unique = (names) => [...new Set(names)];
const allHolderNames = (entries) => unique(entries.flatMap((entry) => entry.holders.map((holder) => holder.mod_name)));
const liveHolderNames = (entries) => unique(
  entries.flatMap((entry) => entry.holders.filter((holder) => holder.enabled).map((holder) => holder.mod_name)),
);

// A requirement the game won't load, as a dialog row
export function requirementItem(requirement) {
  const dlc = requirement.dlc ? " (DLC)" : "";
  return {
    icon: requirement.state === REQUIREMENT_STATE.GHOSTED ? "◇" : "✗",
    label: `${requirement.name}${dlc} — ${describeRequirementState(requirement.state)}`,
    value: requirement.notes ?? undefined,
  };
}

// The shared files a removal kept: still used by live mods, or ghosted for the ghosted ones
function sharedFileRows(kept, words) {
  const live = kept.filter(hasLiveHolder);
  const ghosted = kept.filter((entry) => !hasLiveHolder(entry));
  const rows = [];
  if (live.length) {
    rows.push({ icon: "◆", label: `${words.live(live.length)} — still used by ${liveHolderNames(live).join(", ")}` });
  }
  if (ghosted.length) {
    rows.push({ icon: "◇", label: `${words.ghosted(ghosted.length)} — kept for ${allHolderNames(ghosted).join(", ")}${words.tail}` });
  }
  return rows;
}

// Rows of the Flatline result: what went, what stayed and for whom
export function removeResultItems(result) {
  if (!result) return [];
  const rows = [{ icon: "✓", label: `Deleted ${plural(result.removed, "file")} from disk` }];
  rows.push(...sharedFileRows(result.kept ?? [], {
    live: (count) => `Kept ${plural(count, "shared file")} on disk`,
    ghosted: (count) => `Ghosted ${plural(count, "shared file")} instead of deleting`,
    tail: "",
  }));
  if (result.failed?.length) {
    rows.push({ icon: "✗", label: `${plural(result.failed.length, "file")} could not be deleted — see the log` });
  }
  return rows;
}

// Rows of the Flatline dialog: what goes, what stays for other mods
export function removeConfirmItems(confirm) {
  const shared = confirm?.shared ?? [];
  const total = confirm?.total ?? 0;
  const deleted = shared.length
    ? `Deletes ${total - shared.length} of ${plural(total, "game file")} from disk`
    : "Deletes game files from disk";
  return [
    { icon: "✗", label: deleted },
    ...sharedFileRows(shared, {
      live: (count) => `Keeps ${plural(count, "shared file")}`,
      ghosted: (count) => `Ghosts ${plural(count, "shared file")} instead of deleting`,
      tail: " (unslotted)",
    }),
    { icon: "◈", label: "Keeps metadata record (Flatlined filter)" },
    { icon: "⚿", label: "Cannot be undone" },
  ];
}
