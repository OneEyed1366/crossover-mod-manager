import { useEffect, useMemo, useRef, useState } from "react";

const INITIAL = {
  installProgress: null,
  nxmInput: false,
  busyNotice: null,
  relayStatus: null,
  // Shown after an install whose mod lists requirements that aren't loaded
  installReqs: null,
  sideloadPath: null,
  // The user saw what the mod needs and went on: remembered until the Jack In screen closes
  requirementsAccepted: false,
};

// What the Jack In flow keeps on screen: progress, the link input, notices and the sideload form
export default function useInstallState() {
  const [state, setState] = useState(INITIAL);

  // One setter per field, taking a value or an updater like a `useState` setter does
  const set = useMemo(() => Object.fromEntries(Object.keys(INITIAL).map((name) => [
    name,
    (value) => setState((previous) => ({
      ...previous,
      [name]: typeof value === "function" ? value(previous[name]) : value,
    })),
  ])), []);

  // The mod-installed listener reads it without being set up again
  const acceptedRef = useRef(false);
  useEffect(() => {
    acceptedRef.current = state.requirementsAccepted;
  }, [state.requirementsAccepted]);

  return { state, set, acceptedRef };
}
