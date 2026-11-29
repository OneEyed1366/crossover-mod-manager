import plural from "../../lib/plural";
import { FILE_MARK, FileLine, ModRow } from "./ReportParts";

// Mods whose files are gone from the disk, or sit in the wrong on/off state
export default function ValidationSection({ data, onOpenMod }) {
  return (
    <>
      {data.missing_files > 0 && (
        <p className="report-summary">{plural(data.missing_files, "file")} missing out of {data.total_files}.</p>
      )}
      {data.mismatched_files > 0 && (
        <p className="report-summary">
          {plural(data.mismatched_files, "file")} in the wrong state: a slotted mod with ghosted files does
          nothing, an unslotted one with active files runs anyway. Toggle the mod off and on to fix it.
        </p>
      )}
      {data.affected_mods.map((mod) => (
        <ModRow
          key={mod.id}
          name={mod.name}
          detail={[
            mod.missing.length > 0 && `${mod.missing.length}/${mod.total} missing`,
            mod.mismatched.length > 0 &&
              `${mod.mismatched.length}/${mod.total} ${mod.enabled ? "ghosted while slotted" : "active while unslotted"}`,
          ].filter(Boolean).join(", ")}
          onOpen={() => onOpenMod(mod.id)}
        >
          {mod.missing.map((path) => <FileLine key={path} text={path} mark={FILE_MARK.MISSING} />)}
          {mod.mismatched.map((path) => <FileLine key={path} text={path} mark={FILE_MARK.STATE} />)}
        </ModRow>
      ))}
    </>
  );
}
