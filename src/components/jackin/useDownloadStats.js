import { useEffect, useRef, useState } from "react";
import { STAGE } from "./messages";

const BYTES_PER_KB = 1_024;
const BYTES_PER_MB = BYTES_PER_KB * 1_024;
const SECONDS_PER_MINUTE = 60;
// Too little data gives a wild guess
const MIN_ELAPSED_SECONDS = 1;
const MIN_BYTES = 1_024;

function formatEta(secondsLeft) {
  if (secondsLeft < 1) return "< 1s";
  if (secondsLeft < SECONDS_PER_MINUTE) return `~${Math.ceil(secondsLeft)}s`;
  const minutes = Math.floor(secondsLeft / SECONDS_PER_MINUTE);
  return `~${minutes}m ${Math.ceil(secondsLeft % SECONDS_PER_MINUTE)}s`;
}

function formatSpeed(bytesPerSecond) {
  if (bytesPerSecond > BYTES_PER_MB) return `${(bytesPerSecond / BYTES_PER_MB).toFixed(1)} MB/s`;
  return `${(bytesPerSecond / BYTES_PER_KB).toFixed(0)} KB/s`;
}

const EMPTY_STATS = { eta: null, speed: null };

// Speed and time left of the running download, from where it started
export default function useDownloadStats(progress) {
  const [stats, setStats] = useState(EMPTY_STATS);
  const startRef = useRef(null); // { time, bytes } when the download started

  const reset = () => {
    startRef.current = null;
    setStats(EMPTY_STATS);
  };

  useEffect(() => {
    const isDownloading = progress?.stage === STAGE.DOWNLOADING;
    if (!isDownloading) {
      startRef.current = null;
      setStats(EMPTY_STATS);
      return;
    }
    if (!progress.total_bytes) return;

    const received = progress.bytes_received || 0;
    if (!startRef.current || startRef.current.bytes > received) {
      startRef.current = { time: Date.now(), bytes: received };
      return;
    }
    const elapsed = (Date.now() - startRef.current.time) / 1_000;
    const downloaded = received - startRef.current.bytes;
    if (elapsed < MIN_ELAPSED_SECONDS || downloaded < MIN_BYTES) return;

    const bytesPerSecond = downloaded / elapsed;
    const secondsLeft = (progress.total_bytes - received) / bytesPerSecond;
    setStats({ eta: formatEta(secondsLeft), speed: formatSpeed(bytesPerSecond) });
  }, [progress?.bytes_received]);

  return { ...stats, reset };
}
