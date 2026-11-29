import { PHASE } from "./phases";

function Readout({ percentText, stats }) {
  return (
    <span className="jackin-footer-readout">
      {percentText} {stats.speed && `// ${stats.speed}`} {stats.eta && `// ETA ${stats.eta}`}
    </span>
  );
}

function ExitButton({ label, onClick }) {
  return (
    <button type="button" className="jackin-btn exit" onClick={onClick}>
      {label} <span className="jackin-key">esc</span>
    </button>
  );
}

// The buttons of the phase the run is in
function Actions({ run, errorInfo, busy, actions }) {
  switch (run.phase) {
    case PHASE.WORKING:
      return (
        <button type="button" className="jackin-btn danger" onClick={actions.abort} disabled={run.isCancelling}>
          {run.isCancelling ? "Aborting..." : "Cancel"}
        </button>
      );
    case PHASE.ERROR:
      // A conflict has its own buttons in the header
      if (errorInfo?.type) return null;
      return (
        <>
          <ExitButton label="Dismiss" onClick={actions.close} />
          {!busy && <button type="button" className="jackin-btn primary" onClick={actions.retry}>Retry</button>}
        </>
      );
    case PHASE.REQUIREMENTS:
      return (
        <>
          <ExitButton label="Cancel" onClick={actions.close} />
          <button type="button" className="jackin-btn primary" onClick={actions.acceptRequirements}>
            Install anyway
          </button>
        </>
      );
    case PHASE.DONE:
      return <button type="button" className="jackin-btn primary" onClick={actions.close}>Done</button>;
    default:
      return null;
  }
}

export default function JackInFooter({ run, percentText, errorInfo, busy, actions }) {
  return (
    <div className="jackin-footer">
      <div className="jackin-footer-info">
        {run.phase === PHASE.WORKING && percentText && <Readout percentText={percentText} stats={run.stats} />}
      </div>
      <div className="jackin-footer-actions">
        <Actions run={run} errorInfo={errorInfo} busy={busy} actions={actions} />
      </div>
    </div>
  );
}
