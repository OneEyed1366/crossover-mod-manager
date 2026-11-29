export const TAB = { MODS: "mods", COLLECTIONS: "collections", SETTINGS: "settings", MANIFEST: "manifest" };

export const FILTER = { ALL: "all", ENABLED: "enabled", DISABLED: "disabled", UPDATES: "updates", REMOVED: "removed" };

export const SORT = { RECENT: "recent", NAME: "name" };

// Value, label and the hint the footer shows on hover
export const FILTER_PILLS = [
  [FILTER.ALL, "All", "show all slotted and ghosted chrome"],
  [FILTER.ENABLED, "Slotted", "show only slotted (active) mods"],
  [FILTER.DISABLED, "Ghosted", "show only ghosted (inactive) mods"],
  [FILTER.UPDATES, "Updates", "show mods with available updates"],
  [FILTER.REMOVED, "Flatlined", "show removed mods still in the database"],
];

export const SORT_PILLS = [
  [SORT.RECENT, "Recent", "sort by install date, newest first"],
  [SORT.NAME, "A–Z", "sort alphabetically by mod name"],
];
