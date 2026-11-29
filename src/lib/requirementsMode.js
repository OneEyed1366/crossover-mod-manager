// The words `RequirementsMode` in settings.rs is saved and read as
export const REQUIREMENTS_MODE = { REQUIRED: "required", ALL: "all", ASK: "ask", OFF: "off" };

// Value, label and the line the setting shows for it
export const REQUIREMENTS_PILLS = [
  [REQUIREMENTS_MODE.REQUIRED, "Default", "Installs the missing required mods first, skips optional ones. Needs Premium."],
  [REQUIREMENTS_MODE.ALL, "Default + optional", "Installs the optional requirements and a collection's optional mods too. Needs Premium."],
  [REQUIREMENTS_MODE.ASK, "Dialog", "Stops and asks about every requirement the game won't load."],
  [REQUIREMENTS_MODE.OFF, "Don't install", "Installs the mod alone and never checks its requirements."],
];
