import { describeTurnedAway } from "../../lib/installNotices";
import { STAGE } from "../../lib/stages";
import useTauriEvent from "./useTauriEvent";

// The backend events that drive the Jack In flow
export default function useInstallEvents({ install, setCloseConfirm }) {
  useTauriEvent("close-requested", () => setCloseConfirm(true));
  useTauriEvent("install-progress", (event) => {
    // A fresh question (any link, the browser's included) resets the answer
    if (event.payload?.stage === STAGE.REQUIREMENTS) install.set.requirementsAccepted(false);
    install.set.installProgress(event.payload);
  });
  useTauriEvent("relay-status", (event) => install.set.relayStatus(event.payload));
  useTauriEvent("install-busy", (event) => install.turnAway(describeTurnedAway(event.payload)));
}
