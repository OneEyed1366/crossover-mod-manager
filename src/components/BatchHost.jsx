import BatchOverlay from "./BatchOverlay";
import QueueNote from "./QueueNote";
import useBatchProgress from "../hooks/useBatchProgress";

// Mounted beside the app: a collection run and the link queue come from the
// backend's events alone, so neither needs the app's own state
export default function BatchHost() {
  const { batch, items, summary, queue, progress, closeSummary } = useBatchProgress();

  const onClose = () => {
    closeSummary();
    // Jack In sits under the summary, parked on the last mod's result: Escape closes it as well
    setTimeout(() => window.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" })), 0);
  };

  return (
    <>
      <BatchOverlay batch={batch} items={items} summary={summary} queue={queue} progress={progress} onClose={onClose} />
      {!batch && !summary && <QueueNote queue={queue} isFloating />}
    </>
  );
}
