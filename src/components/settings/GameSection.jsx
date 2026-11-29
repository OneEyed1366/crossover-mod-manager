function PathRow({ form, setField, picker, hint }) {
  return (
    <div className="setting-row">
      <label htmlFor="game-path">Game path</label>
      <div className="path-selector">
        <input
          id="game-path"
          type="text"
          value={form.game_path}
          onChange={(event) => setField("game_path", event.target.value)}
          placeholder="Select your Cyberpunk 2077 installation..."
          {...hint("path to Cyberpunk 2077 in CrossOver bottle")}
        />
        <div className="path-buttons">
          <button
            type="button"
            className="setting-button setting-button-alt"
            onClick={picker.detect}
            disabled={picker.isDetecting}
            {...hint("scan CrossOver bottles for Cyberpunk 2077")}
          >
            {picker.isDetecting ? "Detecting..." : "Auto-Detect"}
          </button>
          <button type="button" className="setting-button" onClick={picker.browse} {...hint("pick game folder manually")}>
            Browse
          </button>
        </div>
      </div>
      {picker.result && <p className="setting-note">{picker.result}</p>}
    </div>
  );
}

// The game folder, the Nexus key and the one startup option
export default function GameSection({ form, setField, picker, hint }) {
  return (
    <section className="setting-section">
      <h3>General</h3>
      <PathRow form={form} setField={setField} picker={picker} hint={hint} />
      <div className="setting-row">
        <label htmlFor="nexus-key">NexusMods API key</label>
        <div className="path-selector">
          <input
            id="nexus-key"
            type="password"
            value={form.nexusmods_api_key}
            onChange={(event) => setField("nexusmods_api_key", event.target.value)}
            placeholder="Enter your NexusMods API key..."
            {...hint("required for sync and downloading mods via NXM links")}
          />
        </div>
      </div>
      <div className="setting-row setting-toggle-row">
        <label className="toggle-label">
          <input
            type="checkbox"
            checked={form.show_splash}
            onChange={(event) => setField("show_splash", event.target.checked)}
          />
          <span {...hint("show boot sequence animation on app launch")}>Show splash screen on startup</span>
        </label>
      </div>
    </section>
  );
}
