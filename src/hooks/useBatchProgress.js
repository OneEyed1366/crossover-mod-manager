import { useEffect, useRef, useState } from "react";
import { listen } from "@tauri-apps/api/event";

// Collection run as the backend reports it: live counters, one row per mod,
// the closing summary and the links waiting behind the running install
export default function useBatchProgress() {
  const [batch, setBatch] = useState(null);
  const [items, setItems] = useState([]);
  const [summary, setSummary] = useState(null);
  const [queue, setQueue] = useState([]);
  // The mod in flight: its stage, message and bytes
  const [progress, setProgress] = useState(null);
  const isRunningRef = useRef(false);

  useEffect(() => {
    const pending = [
      listen("batch-progress", (event) => {
        const { active } = event.payload;
        // A run's first event (a retry too) starts a clean screen
        if (active && !isRunningRef.current) {
          setItems([]);
          setSummary(null);
        }
        isRunningRef.current = active;
        setBatch(active ? event.payload : null);
      }),
      listen("batch-item", (event) => setItems((prev) => [...prev, event.payload])),
      listen("collection-complete", (event) => setSummary(event.payload)),
      listen("install-queue", (event) => setQueue(event.payload.pending)),
      listen("install-progress", (event) => setProgress(event.payload)),
    ];
    return () => pending.forEach((entry) => entry.then((unlisten) => unlisten()));
  }, []);

  const closeSummary = () => {
    setSummary(null);
    setItems([]);
  };

  return { batch, items, summary, queue, progress, closeSummary };
}
