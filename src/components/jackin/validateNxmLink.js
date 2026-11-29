const NXM_PREFIX = "nxm://";
const GAME_DOMAIN = "cyberpunk2077";
const KIND_MODS = "mods";
const KIND_COLLECTIONS = "collections";
const FORMAT_HINT =
  "Invalid format — need nxm://cyberpunk2077/mods/{id}/files/{id}?... or nxm://cyberpunk2077/collections/{slug}";

// What is wrong with a pasted link, or null when it can be installed
export default function validateNxmLink(link) {
  if (!link.startsWith(NXM_PREFIX)) return "Invalid URL — must start with nxm://";
  if (!link.includes(GAME_DOMAIN)) return "Invalid URL — must be a Cyberpunk 2077 mod link";
  // `parts` read as the game, the kind, then the mod id or the collection slug
  const parts = link.slice(NXM_PREFIX.length).split("/").filter(Boolean);
  const isModLink = parts.length >= 4 && parts[1] === KIND_MODS && Boolean(parts[3]);
  const isCollectionLink = parts[1] === KIND_COLLECTIONS && Boolean(parts[2]);
  return isModLink || isCollectionLink ? null : FORMAT_HINT;
}
