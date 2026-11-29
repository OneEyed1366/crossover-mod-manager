// The first entry whose marker appears in the reason wins
const REASON_HINTS = [
  { markers: ["403", "premium"], text: "NexusMods wants Premium for this link" },
  { markers: ["401", "invalid api key"], text: "API key is invalid or missing" },
  { markers: ["404"], text: "File is gone from NexusMods" },
  { markers: ["timed out"], text: "NexusMods timed out" },
];

export default function describeFailure(reason) {
  const lower = reason.toLowerCase();
  const hint = REASON_HINTS.find(({ markers }) => markers.some((marker) => lower.includes(marker)));
  return hint ? hint.text : reason;
}
