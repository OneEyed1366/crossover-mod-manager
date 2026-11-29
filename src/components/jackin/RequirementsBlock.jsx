import { open as openUrl } from "@tauri-apps/plugin-shell";
import { REQUIREMENT_STATE, describeRequirementState } from "../../lib/requirementState";

// Where to get it: the mod's Files tab on NexusMods, or the author's link for one
// hosted elsewhere. A ghosted one is already here
function requirementLink(requirement) {
  if (requirement.dlc || requirement.state === REQUIREMENT_STATE.GHOSTED) return null;
  if (requirement.url) return requirement.url;
  if (requirement.mod_id) return `https://www.nexusmods.com/cyberpunk2077/mods/${requirement.mod_id}?tab=files`;
  return null;
}

function RequirementLine({ requirement }) {
  const link = requirementLink(requirement);
  const open = () => openUrl(link).catch((error) => console.error("open link failed:", error));
  return (
    <div className={`jackin-req ${requirement.optional ? "optional" : ""}`}>
      <span className="jackin-req-mark">{requirement.state === REQUIREMENT_STATE.GHOSTED ? "◇" : "✗"}</span>
      <span
        className={`jackin-req-name ${link ? "jackin-req-link" : ""}`}
        onClick={link ? open : undefined}
        title={link ? `Open ${link}` : undefined}
      >
        {requirement.name}{requirement.dlc ? " (DLC)" : ""}
      </span>
      {link && <span className="jackin-req-open" aria-hidden="true">↗</span>}
      <span className="jackin-req-state"> — {describeRequirementState(requirement.state)}</span>
      {requirement.notes && <span className="jackin-req-notes"> · {requirement.notes}</span>}
    </div>
  );
}

function Group({ title, isRequired = false, list, keyPrefix }) {
  if (list.length === 0) return null;
  const titleClass = isRequired ? "jackin-reqs-title jackin-reqs-required" : "jackin-reqs-title";
  return (
    <>
      <div className={titleClass}>{title}</div>
      {list.map((requirement, i) => <RequirementLine key={`${keyPrefix}${i}`} requirement={requirement} />)}
    </>
  );
}

// Required ones first, optional ones apart
export default function RequirementsBlock({ list }) {
  if (list.length === 0) return null;
  const hasLink = list.some((requirement) => requirementLink(requirement));
  return (
    <div className="jackin-reqs">
      <Group title="Requirements not loaded" isRequired list={list.filter((r) => !r.optional)} keyPrefix="m" />
      <Group title="Optional, not installed" list={list.filter((r) => r.optional)} keyPrefix="o" />
      {hasLink && <div className="jackin-reqs-howto">Click a name ↗ to open its download page</div>}
    </div>
  );
}
