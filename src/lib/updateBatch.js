// Must match `UPDATES_BATCH_ID` in batch.rs
export const UPDATES_BATCH_ID = "updates";

// Must match `REQUIREMENTS_BATCH_ID` in batch.rs
export const REQUIREMENTS_BATCH_ID = "requirements";

// A newer file is known from NETRUN, so the API can fetch it without the browser
export const isUpdatable = (mod) => (
  !mod.removed && !!mod.update_available && !!mod.latest_file_id && mod.latest_file_id !== mod.file_id
);

export const updatableMods = (mods) => mods.filter(isUpdatable);
