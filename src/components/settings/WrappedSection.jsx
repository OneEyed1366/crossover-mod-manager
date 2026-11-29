import plural from "../../lib/plural";
import useRepair from "./useRepair";
import { BlockedNote, ModRow, MoveLines, RepairButton, RepairSummary } from "./ReportParts";

const KIND_PARTIAL = "partial";

function WrappedRow({ mod, onOpen, children }) {
  return (
    <ModRow name={mod.name} detail={`${plural(mod.file_count, "file")} under ${mod.wrapper}/`} onOpen={onOpen}>
      <MoveLines moves={mod.moves} />
      {children}
    </ModRow>
  );
}

// Every file of these mods sits in a redundant folder, so none of it loads
function WholeMods({ mods, blockedCount, repair, onOpenMod }) {
  if (mods.length === 0) return null;
  const files = mods.reduce((total, mod) => total + mod.file_count, 0);
  return (
    <>
      <p className="report-summary">
        {plural(mods.length, "mod")} sit inside a redundant folder, so no mod loader can see them.
        Repairing moves {plural(files, "file")} where they belong and updates the database, backed up first.
      </p>
      <BlockedNote count={blockedCount} />
      {mods.map((mod) => <WrappedRow key={mod.id} mod={mod} onOpen={() => onOpenMod(mod.id)} />)}
      <RepairButton
        isBusy={repair.isBusy}
        busyLabel="Repairing..."
        label="Repair now"
        onClick={() => repair.repair({ modIds: null })}
      />
    </>
  );
}

// Only part of these mods is in the wrapper, so moving it is the player's call
function PartialMods({ mods, repair, onOpenMod }) {
  if (mods.length === 0) return null;
  return (
    <>
      <p className="report-summary report-summary-warn">
        {plural(mods.length, "mod")} put part of themselves in a redundant folder, so they half-work.
        Check the mod's page before moving: an optional FOMOD variant you never picked looks the same
        on disk, and moving its files activates it.
      </p>
      {mods.map((mod) => (
        <WrappedRow key={mod.id} mod={mod} onOpen={() => onOpenMod(mod.id)}>
          <RepairButton
            isBusy={repair.isBusy}
            busyLabel="Moving..."
            label="Move these files"
            onClick={() => repair.repair({ modIds: [mod.id] })}
          />
        </WrappedRow>
      ))}
    </>
  );
}

// Mods installed inside a folder the game does not read
export default function WrappedSection({ data, onOpenMod, onChanged }) {
  const repair = useRepair("repair_wrapped_mods", onChanged);
  if (repair.result) return <RepairSummary result={repair.result} />;
  const whole = data.mods.filter((mod) => mod.kind !== KIND_PARTIAL);
  const partial = data.mods.filter((mod) => mod.kind === KIND_PARTIAL);
  return (
    <>
      <WholeMods mods={whole} blockedCount={data.blocked_count} repair={repair} onOpenMod={onOpenMod} />
      <PartialMods mods={partial} repair={repair} onOpenMod={onOpenMod} />
    </>
  );
}
