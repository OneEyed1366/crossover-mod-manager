import GameSection from "./settings/GameSection";
import MaintenanceSection from "./settings/MaintenanceSection";
import ModFilesReport from "./settings/ModFilesReport";
import RequirementsModeSetting from "./RequirementsModeSetting";
import SaveBar from "./settings/SaveBar";
import SettingsDialogs from "./settings/SettingsDialogs";
import useGamePathPicker from "./settings/useGamePathPicker";
import useModFilesCheck from "./settings/useModFilesCheck";
import useSettingsForm from "./settings/useSettingsForm";
import useSettingsSave from "./settings/useSettingsSave";
import "./Settings.css";

// The Config tab: where the game is, how required mods install, and the folded chores
export default function Settings({ hint = () => ({}), onNavigateToMod, onSaved, autoScan, onAutoScanDone }) {
  const { form, setField, savedPath, setSavedPath } = useSettingsForm();
  const picker = useGamePathPicker((path) => setField("game_path", path));
  const save = useSettingsSave({ form, savedPath, setSavedPath, onSaved });
  const check = useModFilesCheck({ autoScan, onAutoScanDone });

  const openModFromReport = (modId) => {
    check.close();
    onNavigateToMod?.(modId);
  };

  return (
    <div className="settings">
      <div className="settings-content">
        <GameSection form={form} setField={setField} picker={picker} hint={hint} />
        <RequirementsModeSetting hint={hint} />
        <MaintenanceSection check={check} onRestored={onSaved} hint={hint} />
        <SaveBar save={save} isDisabled={!form.game_path} hint={hint} />
      </div>
      <SettingsDialogs save={save} picker={picker} />
      {check.report && (
        <ModFilesReport report={check.report} onClose={check.close} onOpenMod={openModFromReport} onChanged={onSaved} />
      )}
    </div>
  );
}
