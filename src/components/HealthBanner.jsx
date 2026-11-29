// The startup self-check: what is wrong, and a button for what can be fixed from here
export default function HealthBanner({ health, onSync, onRepair, onConfig }) {
  if (health.issues.length === 0) return null;
  return (
    <div className="health-banner">
      <div className="health-banner-body">
        <span className="health-banner-icon">⚠</span>
        <div className="health-banner-msgs">
          {health.issues.map((issue, i) => (
            <div key={i} className={`health-banner-line health-${issue.type || "warning"}`}>
              {issue.message}
            </div>
          ))}
        </div>
      </div>
      <div className="health-banner-actions">
        {health.hasNxmIssue && <button type="button" onClick={health.registerNxm}>Register NXM handler</button>}
        {health.needsSameFileCheck && <button type="button" onClick={onSync}>Run NETRUN</button>}
        {health.repairScan && (
          <button type="button" onClick={() => onRepair(health.repairScan)}>Repair mods</button>
        )}
        {health.needsConfig && <button type="button" onClick={onConfig}>Open Config</button>}
        <button type="button" className="health-banner-dismiss" onClick={health.dismiss}>Dismiss</button>
      </div>
    </div>
  );
}
