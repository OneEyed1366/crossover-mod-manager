import plural from "../../lib/plural";
import useRepair from "./useRepair";
import { BlockedNote, ModRow, MoveLines, RepairButton, RepairSummary } from "./ReportParts";

// Files from an archive packed on Windows: the whole path became the file's name
export default function MangledSection({ data, onOpenMod, onChanged }) {
  const repair = useRepair("repair_mangled_paths", onChanged);
  if (repair.result) return <RepairSummary result={repair.result} />;
  return (
    <>
      <p className="report-summary">
        {plural(data.file_count, "file")} in {plural(data.mod_count, "mod")} came from an archive packed
        on Windows, so the folders they need were never created and no mod loader can find them.
        Repairing rebuilds the folders and updates the database, backed up first.
      </p>
      <BlockedNote count={data.blocked_count} />
      {data.mods.map((mod) => (
        <ModRow key={mod.id} name={mod.name} detail={plural(mod.file_count, "file")} onOpen={() => onOpenMod(mod.id)}>
          <MoveLines moves={mod.moves} />
        </ModRow>
      ))}
      <RepairButton
        isBusy={repair.isBusy}
        busyLabel="Repairing..."
        label="Repair now"
        onClick={() => repair.repair({ modIds: null })}
      />
    </>
  );
}
