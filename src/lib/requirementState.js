export const REQUIREMENT_STATE = {
  GHOSTED: "ghosted",
  FLATLINED: "flatlined",
};

export function describeRequirementState(state) {
  if (state === REQUIREMENT_STATE.GHOSTED) return "installed but ghosted";
  if (state === REQUIREMENT_STATE.FLATLINED) return "flatlined";
  return "not installed";
}
