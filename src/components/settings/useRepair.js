import { useState } from "react";
import { invoke } from "@tauri-apps/api/core";

// One repair button's life: busy while it runs, then what the backend reported
export default function useRepair(command, onChanged) {
  const [isBusy, setIsBusy] = useState(false);
  const [result, setResult] = useState(null);

  const repair = async (args) => {
    setIsBusy(true);
    try {
      setResult(await invoke(command, args));
      onChanged?.();
    } catch (error) {
      setResult({ error: String(error) });
    } finally {
      setIsBusy(false);
    }
  };

  return { isBusy, result, repair };
}
