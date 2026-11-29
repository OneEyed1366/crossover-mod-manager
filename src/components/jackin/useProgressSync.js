import { useEffect } from "react";
import { PHASE, isFinished, phaseOfStage } from "./phases";
import { addProgressLine, nextLabels, progressLine } from "./transcript";

// Keeps a run in step with the backend's `install-progress` events and its turned-away notices
export default function useProgressSync(run, { open, progress, notice }) {
  const { phase, terminal, stats, set, go } = run;

  useEffect(() => {
    if (!progress) return;
    const { stage, message } = progress;
    if (progress.nxm_url) set.lastNxmUrl(progress.nxm_url);
    set.labels((current) => nextLabels(progress, current));

    const nextPhase = phaseOfStage(stage);
    // A working stage after a finished run is a new install: the old outcome's lines and
    // figures go, or its FAULT DETECTED header and buttons would stay over the new download
    if (nextPhase === PHASE.WORKING && isFinished(phase)) {
      go.clearTranscript();
      stats.reset();
    }
    set.phase(nextPhase);

    const event = `${stage}:${message}`;
    if (run.prevEventRef.current === event) return;
    run.prevEventRef.current = event;
    const line = progressLine(progress);
    terminal.update((lines) => addProgressLine(lines, stage, line));
  }, [progress?.stage, progress?.message]);

  // A second install request was turned away while this one runs: its own line, never a failure
  useEffect(() => {
    if (notice?.seq) terminal.pushNotice(notice.text);
  }, [notice?.seq]);

  useEffect(() => {
    if (isFinished(phase)) set.isCancelling(false);
  }, [phase]);

  // Not when an install is what opened it: its progress already set the state to keep
  useEffect(() => {
    if (open && !progress) go.resetAll();
  }, [open]);
}
