import { STAGE } from "../../lib/stages";

export { STAGE };

export const STAGE_LABELS = {
  [STAGE.FETCHING]: "FETCHING",
  [STAGE.DOWNLOADING]: "DOWNLOADING",
  [STAGE.EXTRACTING]: "EXTRACTING",
  [STAGE.INSTALLING]: "INSTALLING",
  [STAGE.REGISTERING]: "REGISTERING",
  [STAGE.REQUIREMENTS]: "REQUIREMENTS",
  [STAGE.DONE]: "COMPLETE",
  [STAGE.ERROR]: "ERROR",
};

export const CONFLICT_TYPE = "conflict";

// The first entry that matches the backend's message wins
const FRIENDLY_ERRORS = [
  {
    matches: (msg) => msg.includes("installation is already in progress"),
    describe: () => ({
      title: "Another install is running",
      hint: "Only one mod can be installed at a time. Wait for the current one to finish, or abort it first.",
    }),
  },
  {
    matches: (msg) => msg.includes("already installed"),
    // The message reads: "Mod 'Something v1.2' with the same..."
    describe: (msg) => ({
      type: CONFLICT_TYPE,
      title: "Already jacked in",
      modName: msg.match(/Mod '(.+?)' with the same/)?.[1] || null,
      hint: "This chrome is already installed with the same file version.",
    }),
  },
  {
    matches: (msg) => msg.includes("403") && msg.includes("premium"),
    describe: () => ({
      title: "Premium required for direct links",
      hint: "Click \"Download with Mod Manager\" on nexusmods.com instead — that provides a download key that works for all users.",
    }),
  },
  {
    matches: (msg) => msg.includes("401") || msg.includes("Invalid API Key"),
    describe: () => ({
      title: "Invalid or missing API key",
      hint: "Go to Config → paste your NexusMods API key. Get one at nexusmods.com/users/myaccount?tab=api+access",
    }),
  },
  {
    matches: (msg) => msg.includes("404"),
    describe: () => ({
      title: "Mod or file not found",
      hint: "The mod ID or file ID in the URL may be wrong. Check the link on nexusmods.com.",
    }),
  },
  {
    matches: (msg) => msg.includes("Not a valid NXM link"),
    describe: () => ({
      title: "That link isn't an NXM link",
      hint: "Use \"Download with Mod Manager\" on nexusmods.com and paste the full nxm:// link, query string included.",
    }),
  },
  {
    matches: (msg) => msg.includes("timed out"),
    describe: () => ({
      title: "Nexus timed out",
      hint: "The download or API call ran out of time. Check your connection and retry.",
    }),
  },
];

export function friendlyError(msg) {
  if (!msg) return null;
  const entry = FRIENDLY_ERRORS.find(({ matches }) => matches(msg));
  return entry ? entry.describe(msg) : null;
}
