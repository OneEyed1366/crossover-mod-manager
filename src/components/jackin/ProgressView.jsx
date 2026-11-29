import { PHASE } from "./phases";
import { CONFLICT_TYPE, STAGE_LABELS } from "./messages";
import { isIndeterminate } from "./progressFigures";
import RequirementsBlock from "./RequirementsBlock";

function StageLine({ progress, isConflict, labels }) {
  const { stage, mod_name } = progress || {};
  const modName = mod_name || labels.modLabel;
  const stageClass = isConflict ? "warning" : stage;
  return (
    <div className={`jackin-stage stage-${stageClass}`}>
      {isConflict ? "WARNING" : STAGE_LABELS[stage] || stage || "CONNECTING"}
      {modName && <span className="jackin-mod-name"> — {modName}</span>}
      {labels.fileLabel && <span className="jackin-file-name"> · {labels.fileLabel}</span>}
    </div>
  );
}

function ConflictBox({ errorInfo, actions }) {
  return (
    <div className="jackin-conflict">
      <div className="jackin-conflict-title">{errorInfo.title}</div>
      <div className="jackin-conflict-hint">{errorInfo.hint}</div>
      <div className="jackin-conflict-actions">
        <button type="button" className="jackin-btn" onClick={actions.cancelConflict}>Cancel</button>
        <button type="button" className="jackin-btn primary" onClick={actions.reinstall}>Reinstall</button>
      </div>
    </div>
  );
}

function ErrorBox({ errorInfo }) {
  return (
    <div className="jackin-error-detail">
      <div className="jackin-error-title">{errorInfo.title}</div>
      <div className="jackin-error-hint">{errorInfo.hint}</div>
    </div>
  );
}

function Detail({ progress, errorInfo, actions }) {
  if (errorInfo?.type === CONFLICT_TYPE) return <ConflictBox errorInfo={errorInfo} actions={actions} />;
  if (errorInfo) return <ErrorBox errorInfo={errorInfo} />;
  return <div className="jackin-message">{progress?.message}</div>;
}

// Before the download: what the mod needs that the game won't load, and a choice.
// After it, only if that check couldn't run
function Requirements({ phase, progress, requirements }) {
  if (phase === PHASE.REQUIREMENTS && progress?.requirements) {
    return (
      <>
        <RequirementsBlock list={progress.requirements} />
        <div className="jackin-reqs-hint">
          Nothing is downloaded yet. NexusMods lists no versions — only whether each is installed is checked.
        </div>
      </>
    );
  }
  if (phase === PHASE.DONE && requirements) {
    return <RequirementsBlock list={[...requirements.missing, ...requirements.optional]} />;
  }
  return null;
}

function Bar({ percent, stage, phase }) {
  if (percent !== null) {
    return (
      <div className="jackin-progress-wrap">
        <div className="jackin-progress-bar" style={{ width: `${percent}%` }} />
      </div>
    );
  }
  if (!isIndeterminate(phase, percent, stage)) return null;
  return (
    <div className="jackin-progress-wrap">
      <div className="jackin-progress-indeterminate" />
    </div>
  );
}

// What the run is doing: the step, its message, a question or a failure, and a bar
export default function ProgressView({ run, progress, errorInfo, requirements, percent, actions }) {
  const isConflict = errorInfo?.type === CONFLICT_TYPE;
  return (
    <div className="jackin-progress-area">
      <StageLine progress={progress} isConflict={isConflict} labels={run.labels} />
      <Detail progress={progress} errorInfo={errorInfo} actions={actions} />
      <Requirements phase={run.phase} progress={progress} requirements={requirements} />
      <Bar percent={percent} stage={progress?.stage} phase={run.phase} />
    </div>
  );
}
