import { useState } from "react";
import { invoke } from "@tauri-apps/api/core";
import describeFailure from "../batchReasons";
import ChromeBar from "./jackin/ChromeBar";
import { REQUIREMENTS_BATCH_ID, UPDATES_BATCH_ID } from "../lib/updateBatch";
import { toPercent } from "./jackin/progressFigures";
import QueueNote from "./QueueNote";
import "./JackInOverlay.css";
import "./BatchOverlay.css";

const STAGE_DOWNLOADING = "downloading";
const VISIBLE_RESULTS = 14;
const RESULT_TAGS = { installed: "OK", skipped: "SKIP", failed: "FAIL" };
const RESULT_LINE_TYPES = { installed: "done", skipped: "warning", failed: "error" };

// How the screen names the run, by its batch id: any other id is a collection
const COLLECTION_KIND = { title: "Collection", doneTitle: "Collection done", system: "COLLECTION" };
const KIND = {
  [UPDATES_BATCH_ID]: { title: "Updating mods", doneTitle: "Updates done", system: "UPDATES" },
  [REQUIREMENTS_BATCH_ID]: { title: "Installing requirements", doneTitle: "Requirements done", system: "REQUIREMENTS" },
};

function Bar({ percent }) {
  return (
    <div className="jackin-progress-wrap">
      <div className="jackin-progress-bar" style={{ width: `${percent}%` }} />
    </div>
  );
}

function Counters({ installed, skipped, failed }) {
  return (
    <div className="batch-counters">
      <span className="batch-count-ok">{installed} installed</span>
      <span>{skipped} skipped</span>
      <span className={failed > 0 ? "batch-count-fail" : undefined}>{failed} failed</span>
    </div>
  );
}

function ResultLine({ item }) {
  const detail = item.reason ? ` · ${describeFailure(item.reason)}` : "";
  return (
    <div className={`jackin-line jackin-line-${RESULT_LINE_TYPES[item.outcome]}`}>
      [{RESULT_TAGS[item.outcome]}] {item.name}{detail}
    </div>
  );
}

function RunningView({ batch, items, progress, queue, kind }) {
  const [isStopping, setIsStopping] = useState(false);
  const isDownloading = progress?.stage === STAGE_DOWNLOADING && progress.total_bytes > 0;
  const filePercent = isDownloading ? toPercent(progress.bytes_received || 0, progress.total_bytes) : 0;

  const skip = () => invoke("cancel_install").catch((error) => console.error("cancel_install failed:", error));
  const stopAll = () => {
    setIsStopping(true);
    invoke("cancel_collection").catch((error) => console.error("cancel_collection failed:", error));
  };

  return (
    <>
      <div className="jackin-header">
        <div className="jackin-title-row">
          <div className="jackin-title">{kind.title}</div>
          <div className="jackin-pct">{batch.index}/{batch.total}</div>
        </div>
        <Bar percent={toPercent(batch.index - 1, batch.total)} />
        <Counters installed={batch.installed} skipped={batch.skipped} failed={batch.failed} />
        <div className="jackin-stage">{batch.current}</div>
        <div className="jackin-message">{progress?.message}</div>
        <Bar percent={filePercent} />
      </div>
      <div className="jackin-terminal batch-results">
        {items.slice(-VISIBLE_RESULTS).map((item, i) => <ResultLine key={`${item.name}:${i}`} item={item} />)}
      </div>
      <div className="jackin-footer">
        <QueueNote queue={queue} />
        <div className="jackin-footer-actions">
          <button type="button" className="jackin-btn" onClick={skip} disabled={isStopping}>Skip this mod</button>
          <button type="button" className="jackin-btn danger" onClick={stopAll} disabled={isStopping}>
            {isStopping ? "Stopping..." : "Stop all"}
          </button>
        </div>
      </div>
    </>
  );
}

function FailureLine({ failure }) {
  const note = failure.retryable ? "" : " (a retry will not help)";
  return (
    <div className="jackin-line jackin-line-error">
      [FAIL] {failure.name} {failure.version} · {describeFailure(failure.reason)}{note}
    </div>
  );
}

function SummaryView({ summary, queue, onClose, kind }) {
  const [retryError, setRetryError] = useState(null);
  const handled = summary.installed + summary.skipped + summary.failed + summary.skipped_optional;
  const untried = summary.total - handled;

  const retry = () => invoke("retry_failed_collection").catch((error) => setRetryError(String(error)));

  return (
    <>
      <div className="jackin-header">
        <div className="jackin-title-row">
          <div className="jackin-title">{summary.stopped ? "Stopped" : kind.doneTitle}</div>
          <div className="jackin-pct">{summary.installed}/{summary.total}</div>
        </div>
        <Counters installed={summary.installed} skipped={summary.skipped} failed={summary.failed} />
        {summary.skipped_optional > 0 && (
          <div className="jackin-message">{summary.skipped_optional} optional mods left out</div>
        )}
        {untried > 0 && <div className="jackin-message">{untried} mods were not tried</div>}
      </div>
      <div className="jackin-terminal">
        {summary.failures.map((failure) => <FailureLine key={`${failure.mod_id}:${failure.file_id}`} failure={failure} />)}
        {summary.failed === 0 && <div className="jackin-line jackin-line-done">[OK] Nothing failed</div>}
        {retryError && <div className="jackin-line jackin-line-error">[ERROR] {retryError}</div>}
      </div>
      <div className="jackin-footer">
        <QueueNote queue={queue} />
        <div className="jackin-footer-actions">
          {summary.can_retry && (
            <button type="button" className="jackin-btn" onClick={retry}>
              Retry {summary.failures.filter((failure) => failure.retryable).length} failed
            </button>
          )}
          <button type="button" className="jackin-btn primary" onClick={onClose}>Done</button>
        </div>
      </div>
    </>
  );
}

// Covers Jack In for the length of a collection: one screen with counters and
// results, instead of a mod's own COMPLETE and a cleared log 300 times over
export default function BatchOverlay({ batch, items, summary, queue, progress, onClose }) {
  if (!batch && !summary) return null;
  const kind = KIND[(batch ?? summary).collection_id] ?? COLLECTION_KIND;
  const finished = summary?.stopped ? "STOPPED" : "COMPLETE";
  const status = batch ? "TRANSFER IN PROGRESS" : finished;
  return (
    <div className="jackin-overlay batch-overlay">
      <ChromeBar system={kind.system} status={status} />
      {batch
        ? <RunningView batch={batch} items={items} progress={progress} queue={queue} kind={kind} />
        : <SummaryView summary={summary} queue={queue} onClose={onClose} kind={kind} />}
    </div>
  );
}
