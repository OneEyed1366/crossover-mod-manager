import { PHASE } from "./phases";

// The transcript of the run
export default function JackInTerminal({ terminal, phase }) {
  const { lines, glitchLines, isBlockGlitch, termRef } = terminal;
  return (
    <div className={`jackin-terminal ${isBlockGlitch ? "block-glitch" : ""}`} ref={termRef}>
      {lines.map((line, i) => (
        <div key={i} className={`jackin-line jackin-line-${line.type} ${glitchLines.has(i) ? "glitch" : ""}`}>
          {line.text}
        </div>
      ))}
      {phase === PHASE.WORKING && <span className="jackin-cursor" />}
    </div>
  );
}
