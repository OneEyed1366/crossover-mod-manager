import plural from "./plural";

// The footer line about the library: how many mods, how many slotted or ghosted, how many to update
export default function libraryStatus(mods) {
  const live = mods.filter((mod) => !mod.removed);
  const slotted = live.filter((mod) => mod.enabled).length;
  const updates = mods.filter((mod) => mod.update_available).length;
  const base = `${mods.length} chrome modules · ${slotted} slotted · ${live.length - slotted} ghosted`;
  return updates > 0 ? `${base} · ${plural(updates, "update")} available` : base;
}
