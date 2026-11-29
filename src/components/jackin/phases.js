import { STAGE } from "./messages";

// Where the overlay is: waiting for a link, running, or on an outcome
export const PHASE = {
  INPUT: "input",
  WORKING: "working",
  DONE: "done",
  ERROR: "error",
  REQUIREMENTS: "requirements",
};

const STAGE_PHASES = {
  [STAGE.DONE]: PHASE.DONE,
  [STAGE.ERROR]: PHASE.ERROR,
  // Paused before the download: the user decides
  [STAGE.REQUIREMENTS]: PHASE.REQUIREMENTS,
};

export const phaseOfStage = (stage) => STAGE_PHASES[stage] ?? PHASE.WORKING;

export const isFinished = (phase) => phase === PHASE.DONE || phase === PHASE.ERROR;
