const KB = 1_024;
const MB = KB * KB;
const BACKUP_NAME = /mods_(\d{4})(\d{2})(\d{2})_(\d{2})(\d{2})(\d{2})\.json/;

export function formatSize(bytes) {
  if (bytes < KB) return `${bytes} B`;
  if (bytes < MB) return `${(bytes / KB).toFixed(1)} KB`;
  return `${(bytes / MB).toFixed(1)} MB`;
}

// A name like mods_20261124_080501.json reads as 24.11.2026, 08:05:01
export function formatBackupDate(name) {
  const match = name?.match(BACKUP_NAME);
  if (!match) return name || "";
  const [, year, month, day, hours, minutes, seconds] = match;
  return `${day}.${month}.${year}, ${hours}:${minutes}:${seconds}`;
}

export const parentDir = (path) => path.slice(0, path.lastIndexOf("/"));

// The part of a path the player recognises: what sits under the game folder
export const shortPath = (path) => path.split("Cyberpunk 2077/").pop();
