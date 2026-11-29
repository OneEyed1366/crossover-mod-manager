import { useState } from "react";
import plural from "../../lib/plural";
import useRepair from "./useRepair";
import { formatSize } from "./formatters";
import { FileLine, RepairButton } from "./ReportParts";

const KIND_HOLDS_USER_DATA = "holds_user_data";
const KIND_ORPHANED_GHOSTS = "orphaned_ghosts";
const SAMPLE_FILES = 4;

const KIND_NOTES = {
  [KIND_HOLDS_USER_DATA]: " · has settings",
  [KIND_ORPHANED_GHOSTS]: " · switched-off mod files",
};

function FolderRow({ dir, isPicked, onToggle }) {
  return (
    <label className="report-mod report-pick">
      <input type="checkbox" checked={isPicked} onChange={onToggle} />
      <span className="report-mod-name">
        {dir.name}: {plural(dir.file_count, "file")}, {formatSize(dir.bytes)}{KIND_NOTES[dir.kind]}
      </span>
      <FileLine text={dir.sample.slice(0, SAMPLE_FILES).join(", ")} />
    </label>
  );
}

function RemovedSummary({ result }) {
  if (result.error) return <p className="report-error">Cleanup failed: {result.error}</p>;
  return (
    <>
      <p className="report-ok">Removed {plural(result.deleted, "folder")}.</p>
      {result.failed.length > 0 && <p className="report-summary">{result.failed.length} left in place:</p>}
      {result.failed.map((path) => <FileLine key={path} text={path} />)}
    </>
  );
}

// Folders in Cyber Engine Tweaks that no installed mod owns. Tidying, never a repair
export default function LeftoverSection({ data, onChanged }) {
  // A folder holding settings starts unchecked: deleting it throws the configuration away
  const [picked, setPicked] = useState(() =>
    data.dirs.filter((dir) => dir.kind !== KIND_HOLDS_USER_DATA).map((dir) => dir.path),
  );
  const cleanup = useRepair("clean_orphan_mod_dirs", onChanged);
  if (cleanup.result) return <RemovedSummary result={cleanup.result} />;

  const toggle = (path) =>
    setPicked((current) => (current.includes(path) ? current.filter((entry) => entry !== path) : [...current, path]));

  return (
    <>
      <p className="report-summary">
        {plural(data.dir_count, "folder")} ({formatSize(data.bytes)}) hold no mod any more, so Cyber Engine
        Tweaks logs a warning for each at every launch. The game works either way.
      </p>
      {data.dirs.map((dir) => (
        <FolderRow key={dir.path} dir={dir} isPicked={picked.includes(dir.path)} onToggle={() => toggle(dir.path)} />
      ))}
      <RepairButton
        isBusy={cleanup.isBusy}
        isDisabled={picked.length === 0}
        busyLabel="Clearing..."
        label={`Delete ${plural(picked.length, "folder")}`}
        onClick={() => cleanup.repair({ paths: picked })}
      />
    </>
  );
}
