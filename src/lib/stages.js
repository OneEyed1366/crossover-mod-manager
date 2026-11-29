// The backend's `install-progress` stages
export const STAGE = {
  FETCHING: "fetching",
  DOWNLOADING: "downloading",
  EXTRACTING: "extracting",
  INSTALLING: "installing",
  REGISTERING: "registering",
  REQUIREMENTS: "requirements",
  DONE: "done",
  ERROR: "error",
};

// Stopped to ask: the install neither runs nor failed
export const isStageFinished = (stage) => stage === STAGE.DONE || stage === STAGE.ERROR;
