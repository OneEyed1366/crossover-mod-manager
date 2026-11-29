import { useRef, useState } from "react";
import { PHASE } from "./phases";
import useDownloadStats from "./useDownloadStats";
import useTerminal from "./useTerminal";

export const NO_LABELS = { modLabel: null, fileLabel: null };

// One Jack In run: where it is, what it names, its transcript and download figures
export default function useJackInRun(progress) {
  const [phase, setPhase] = useState(PHASE.INPUT);
  const [labels, setLabels] = useState(NO_LABELS);
  const [lastNxmUrl, setLastNxmUrl] = useState(null);
  const [isCancelling, setIsCancelling] = useState(false);
  const prevEventRef = useRef(null);
  const terminal = useTerminal(phase === PHASE.WORKING);
  const stats = useDownloadStats(progress);

  const clearTranscript = () => {
    terminal.clear();
    prevEventRef.current = null;
  };

  // A link was submitted
  const begin = (link) => {
    setLastNxmUrl(link);
    setPhase(PHASE.WORKING);
  };

  // Another attempt: the last one's lines and names go
  const restart = () => {
    clearTranscript();
    setLabels(NO_LABELS);
    setIsCancelling(false);
    setPhase(PHASE.WORKING);
  };

  const backToInput = () => {
    clearTranscript();
    setPhase(PHASE.INPUT);
  };

  // The user answered a question: go on with the same transcript
  const resume = () => {
    prevEventRef.current = null;
    setPhase(PHASE.WORKING);
  };

  const resetAll = () => {
    backToInput();
    setLastNxmUrl(null);
    setLabels(NO_LABELS);
    setIsCancelling(false);
    stats.reset();
  };

  return {
    phase,
    labels,
    lastNxmUrl,
    isCancelling,
    prevEventRef,
    terminal,
    stats,
    set: { phase: setPhase, labels: setLabels, lastNxmUrl: setLastNxmUrl, isCancelling: setIsCancelling },
    go: { begin, restart, backToInput, resume, resetAll, clearTranscript },
  };
}
