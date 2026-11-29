import { useEffect, useState } from "react";
import { invoke } from "@tauri-apps/api/core";
import { REQUIREMENTS_MODE, REQUIREMENTS_PILLS } from "../lib/requirementsMode";
import { Pills } from "./ActionBar";

// Saves on click: the Config form's Save button doesn't carry this choice
export default function RequirementsModeSetting({ hint }) {
  const [mode, setMode] = useState(REQUIREMENTS_MODE.REQUIRED);

  useEffect(() => {
    invoke("get_settings")
      .then((settings) => setMode(settings.requirements_mode ?? REQUIREMENTS_MODE.REQUIRED))
      .catch((error) => console.error("get_settings failed:", error));
  }, []);

  const pick = async (next) => {
    const previous = mode;
    setMode(next);
    try {
      await invoke("set_requirements_mode", { mode: next });
    } catch (error) {
      console.error("set_requirements_mode failed:", error);
      setMode(previous);
    }
  };

  const note = REQUIREMENTS_PILLS.find(([value]) => value === mode)?.[2];
  return (
    <section className="setting-section">
      <h3>Required mods</h3>
      <Pills pills={REQUIREMENTS_PILLS} current={mode} onPick={pick} hint={hint} />
      <p className="setting-note">{note}</p>
    </section>
  );
}
