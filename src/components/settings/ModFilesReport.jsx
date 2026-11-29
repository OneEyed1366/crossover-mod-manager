import plural from "../../lib/plural";
import LeftoverSection from "./LeftoverSection";
import MangledSection from "./MangledSection";
import ReportModal from "./ReportModal";
import { CHECK } from "./useModFilesCheck";
import ValidationSection from "./ValidationSection";
import WrappedSection from "./WrappedSection";

const SECTIONS = [
  {
    key: CHECK.VALIDATION,
    title: "Missing or misplaced files",
    Body: ValidationSection,
    hasFindings: (data) => data.missing_files > 0 || data.mismatched_files > 0,
  },
  { key: CHECK.WRAPPED, title: "Mods in a redundant folder", Body: WrappedSection, hasFindings: (data) => data.mod_count > 0 },
  { key: CHECK.MANGLED, title: "Scrambled file paths", Body: MangledSection, hasFindings: (data) => data.mod_count > 0 },
  { key: CHECK.LEFTOVER, title: "Leftover mod folders", Body: LeftoverSection, hasFindings: (data) => data.dir_count > 0 },
];

function AllClear({ totals }) {
  return (
    <p className="report-ok">
      All clear: {plural(totals.total_files, "file")} across {plural(totals.total_mods, "mod")} are where the game
      expects them.
    </p>
  );
}

// What the four read-only checks found, only the ones that found something
export default function ModFilesReport({ report, onClose, onOpenMod, onChanged }) {
  const failed = SECTIONS.filter((section) => report[section.key].error);
  const found = SECTIONS.filter((section) => !report[section.key].error && section.hasFindings(report[section.key]));
  const isClear = failed.length === 0 && found.length === 0;

  return (
    <ReportModal title="Mod files check" onClose={onClose}>
      {failed.map((section) => (
        <p key={section.key} className="report-error">{section.title}: check failed. {report[section.key].error}</p>
      ))}
      {found.map(({ key, title, Body }) => (
        <section key={key} className="report-section">
          <h4>{title}</h4>
          <Body data={report[key]} onOpenMod={onOpenMod} onChanged={onChanged} />
        </section>
      ))}
      {isClear && <AllClear totals={report[CHECK.VALIDATION]} />}
    </ReportModal>
  );
}
