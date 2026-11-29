import plural from "../../lib/plural";

export function hasProblems(report) {
  return Boolean(report.error) || report.not_found > 0 || report.failed?.length > 0;
}

// One line per thing the player has to know about a finished move
export function relocationLines(report) {
  if (report.error) return [`Relocation failed: ${report.error}`];
  const lines = [`Moved ${plural(report.moved, "file")} across ${plural(report.mods_affected, "mod")}.`];
  if (report.not_found > 0) {
    lines.push(`${plural(report.not_found, "file")} not found on disk, so those mods may need reinstalling.`);
  }
  if (report.failed?.length > 0) lines.push(`${plural(report.failed.length, "file")} could not be moved.`);
  return lines;
}
