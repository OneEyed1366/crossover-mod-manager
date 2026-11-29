import useEscape from "../hooks/useEscape";
import ChromeBar from "./jackin/ChromeBar";
import InputView from "./jackin/InputView";
import JackInFooter from "./jackin/JackInFooter";
import JackInTerminal from "./jackin/JackInTerminal";
import ProgressView from "./jackin/ProgressView";
import { friendlyError } from "./jackin/messages";
import { PHASE } from "./jackin/phases";
import { chromeStatus, progressPercent } from "./jackin/progressFigures";
import useJackInActions from "./jackin/useJackInActions";
import useJackInRun from "./jackin/useJackInRun";
import useProgressSync from "./jackin/useProgressSync";
import "./JackInOverlay.css";

const SYSTEM_NAME = `CROSSOVER MOD MANAGER v${__APP_VERSION__}`;

// Props are the app's own: `onSubmit`, `onSideload`, `onRetry`, `onReinstall`,
// `onAcceptRequirements` and `onDismiss` are the callbacks `useJackInActions` calls
export default function JackInOverlay(props) {
  const { open, progress, busy, notice, requirements, onSideload } = props;
  const run = useJackInRun(progress);
  useProgressSync(run, { open, progress, notice });
  const actions = useJackInActions(run, progress, busy, props);
  // Not mid-transfer: hiding the screen would leave an install running with nothing to show for it
  useEscape(open && run.phase !== PHASE.WORKING, actions.close);

  if (!open) return null;

  const errorInfo = run.phase === PHASE.ERROR ? friendlyError(progress?.message) : null;
  const percent = progressPercent(progress);
  const percentText = percent === null ? null : `${percent.toFixed(1)}%`;

  return (
    <div className="jackin-overlay">
      <ChromeBar system={SYSTEM_NAME} status={chromeStatus(run.phase, errorInfo)} />
      <div className="jackin-header">
        <div className="jackin-title-row">
          <div className="jackin-title">Jack In</div>
          {percentText && <div className="jackin-pct">{percentText}</div>}
        </div>
        {run.phase === PHASE.INPUT ? (
          <InputView onSubmit={actions.submit} onSideload={onSideload} onClose={actions.close} />
        ) : (
          <ProgressView
            run={run}
            progress={progress}
            errorInfo={errorInfo}
            requirements={requirements}
            percent={percent}
            actions={actions}
          />
        )}
      </div>
      <JackInTerminal terminal={run.terminal} phase={run.phase} />
      <JackInFooter run={run} percentText={percentText} errorInfo={errorInfo} busy={busy} actions={actions} />
    </div>
  );
}
