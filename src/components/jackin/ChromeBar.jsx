// The strip across the top of a full-screen uplink: who is talking, and what is going on
export default function ChromeBar({ system, status }) {
  return (
    <div className="jackin-chrome-bar">
      <span className="jackin-chrome-tag">NEXUS UPLINK</span>
      <span className="jackin-chrome-divider" />
      <span className="jackin-chrome-sys">{system}</span>
      <span className="jackin-chrome-divider" />
      <span className="jackin-chrome-status">{status}</span>
    </div>
  );
}
