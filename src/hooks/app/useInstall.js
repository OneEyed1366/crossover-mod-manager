import { nextNotice } from "../../lib/installNotices";
import { isStageFinished } from "../../lib/stages";
import { createJackInDismiss } from "./jackInDismiss";
import useArchiveDrop from "./useArchiveDrop";
import useInstallState from "./useInstallState";
import useSideload from "./useSideload";
import useUrlInstall from "./useUrlInstall";

// Everything that installs a mod: an NXM link, an archive picked or dropped, and the Jack In screen
export default function useInstall({ library, setStatusMsg, syncProgress, setFilter }) {
  const { state, set, acceptedRef } = useInstallState();
  const { installProgress, sideloadPath } = state;

  // Work is under way right now, not just a finished run's outcome on screen
  const isRunning = (!!installProgress && !isStageFinished(installProgress.stage)) || !!syncProgress;
  // A finished run's result on screen blocks nothing, an open sideload form does
  const isAccepting = !isRunning && !sideloadPath;

  // Shown on the status bar and on the Jack In screen, which covers the bar whenever this happens
  const turnAway = (text) => {
    setStatusMsg(`⏳ ${text}`);
    set.busyNotice((previous) => nextNotice(previous, text));
  };

  const context = { state, set, setStatusMsg, library, setFilter };
  const url = useUrlInstall(context);
  const sideload = useSideload({ isAccepting, set, setStatusMsg, turnAway });
  const isDragActive = useArchiveDrop({
    isAccepting,
    onArchive: sideload.openForm,
    onTurnedAway: turnAway,
    onRejected: setStatusMsg,
  });

  return {
    state,
    set,
    acceptedRef,
    isBusy: !!installProgress || !!syncProgress || !!sideloadPath,
    isRunning,
    isDragActive,
    turnAway,
    url,
    sideload,
    dismiss: createJackInDismiss(context),
  };
}
