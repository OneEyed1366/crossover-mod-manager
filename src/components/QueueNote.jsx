import { invoke } from "@tauri-apps/api/core";
import "./BatchOverlay.css";

const SHOWN_LABELS = 2;

// Links that arrived while an install runs; they start one by one after it
export default function QueueNote({ queue, isFloating = false }) {
  if (queue.length === 0) return null;
  const hiddenCount = queue.length - SHOWN_LABELS;
  const more = hiddenCount > 0 ? ` +${hiddenCount}` : "";
  const clear = () => invoke("clear_queued_links").catch((error) => console.error("clear_queued_links failed:", error));

  return (
    <div className={isFloating ? "batch-queue batch-queue-floating" : "batch-queue"}>
      <span>Next in line ({queue.length}): {queue.slice(0, SHOWN_LABELS).join(", ")}{more}</span>
      <button type="button" className="jackin-btn" onClick={clear}>Clear</button>
    </div>
  );
}
