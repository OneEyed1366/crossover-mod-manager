import plural from "../../lib/plural";
import { parentDir, shortPath } from "./formatters";

const SHOWN_FOLDERS = 3;

export const FILE_MARK = { MISSING: "missing", STATE: "state", PLAIN: "plain" };

// A mod in a report; clicking its name opens it in the mod list
export function ModRow({ name, detail, onOpen, children }) {
  return (
    <div className="report-mod">
      <button type="button" className="report-mod-name" onClick={onOpen}>
        {name}{detail && `: ${detail}`}
      </button>
      {children}
    </div>
  );
}

export function FileLine({ text, mark = FILE_MARK.PLAIN }) {
  return <div className={`report-file report-file-${mark}`}>{text}</div>;
}

// Where a mod's files would land: each folder once, however many files go there
export function MoveLines({ moves }) {
  const folders = Array.from(new Set(moves.map((move) => parentDir(move.to))));
  return (
    <>
      {folders.slice(0, SHOWN_FOLDERS).map((folder) => (
        <FileLine key={folder} text={`to ${shortPath(folder)}/`} />
      ))}
      {folders.length > SHOWN_FOLDERS && <FileLine text={`and ${folders.length - SHOWN_FOLDERS} more`} />}
    </>
  );
}

export function RepairButton({ isBusy, busyLabel, label, onClick, isDisabled = false }) {
  return (
    <button type="button" className="setting-button" disabled={isBusy || isDisabled} onClick={onClick}>
      {isBusy ? busyLabel : label}
    </button>
  );
}

export function BlockedNote({ count }) {
  if (count === 0) return null;
  return <p className="report-summary">{plural(count, "file")} will be skipped because the destination is taken.</p>;
}

// What a repair did, with the reminder that the game has to restart to see it
export function RepairSummary({ result }) {
  if (result.error) return <p className="report-error">Repair failed: {result.error}</p>;
  const pruned = result.pruned_dirs > 0 ? `, ${plural(result.pruned_dirs, "empty folder")} removed` : "";
  return (
    <>
      <p className="report-ok">
        Repaired {plural(result.repaired_mods, "mod")}, {plural(result.moved_files, "file")} moved{pruned}.
      </p>
      {(result.skipped_files > 0 || result.failed_files > 0) && (
        <p className="report-summary">{result.skipped_files} skipped, {result.failed_files} failed.</p>
      )}
      {result.backup && <p className="report-summary">Database backed up as {result.backup}.</p>}
      <p className="report-summary">Restart the game for the change to take effect.</p>
    </>
  );
}
