import { useEffect, useRef, useState } from "react";
import validateNxmLink from "./validateNxmLink";

const FOCUS_DELAY_MS = 100;
const SUBMIT_KEY = "Enter";

function SideloadRoute({ onSideload, onClose }) {
  return (
    <>
      <div className="jackin-alt">
        <span className="jackin-alt-rule" />
        <span className="jackin-alt-label">or</span>
        <span className="jackin-alt-rule" />
      </div>
      <div className="jackin-sideload">
        <button type="button" className="jackin-btn" onClick={() => { onSideload(); onClose(); }}>
          Sideload from disk
        </button>
        <p className="jackin-desc-alt jackin-sideload-hint">
          For manual downloads — pick a <span className="jackin-desc-em">.zip</span>,{" "}
          <span className="jackin-desc-em">.7z</span> or <span className="jackin-desc-em">.rar</span>{" "}
          you already have, or just drag it onto this window.
        </p>
      </div>
    </>
  );
}

// The empty screen: a link to paste, or an archive to sideload
export default function InputView({ onSubmit, onSideload, onClose }) {
  const [url, setUrl] = useState("");
  const [inputError, setInputError] = useState(null);
  const inputRef = useRef(null);

  useEffect(() => {
    const timer = setTimeout(() => inputRef.current?.focus(), FOCUS_DELAY_MS);
    return () => clearTimeout(timer);
  }, []);

  const go = () => {
    const link = url.trim();
    if (!link) return;
    const problem = validateNxmLink(link);
    setInputError(problem);
    if (!problem) onSubmit(link);
  };

  return (
    <div className="jackin-input-area">
      <p className="jackin-desc">Paste an NXM link to download and install</p>
      <p className="jackin-desc-alt">
        Or, on the mod's page at <span className="jackin-desc-em">nexusmods.com</span>, click{" "}
        <span className="jackin-desc-em">"Download with Mod Manager"</span> — the app catches
        the link and installs the mod automatically, no manual paste needed.
      </p>
      {inputError && <p className="jackin-input-error">{inputError}</p>}
      <div className="jackin-input-row">
        <input
          ref={inputRef}
          type="text"
          className="jackin-input"
          placeholder="nxm://cyberpunk2077/mods/..."
          value={url}
          onChange={(e) => { setUrl(e.target.value); setInputError(null); }}
          onKeyDown={(e) => { if (e.key === SUBMIT_KEY) go(); }}
        />
        <button type="button" className="jackin-btn primary" disabled={!url.trim()} onClick={go}>Go</button>
        <button type="button" className="jackin-btn exit" onClick={onClose}>
          Abort <span className="jackin-key">esc</span>
        </button>
      </div>
      {onSideload && <SideloadRoute onSideload={onSideload} onClose={onClose} />}
    </div>
  );
}
