import { useEffect, useState } from "react";

const LINE_GLITCH_SHARE = 0.6;
const MAX_GLITCHED_LINES = 3;
const LINE_GLITCH_MS = 750;
const BLOCK_GLITCH_MS = 550;

// Now and then a few lines, or the whole terminal, flicker while a run is working
export default function useGlitches(isWorking, lineCount) {
  const [glitchLines, setGlitchLines] = useState(new Set());
  const [isBlockGlitch, setIsBlockGlitch] = useState(false);

  useEffect(() => {
    if (!isWorking) return;
    let timer;

    const glitchLinesOnce = () => {
      const count = 1 + Math.floor(Math.random() * MAX_GLITCHED_LINES);
      const indexes = new Set();
      for (let i = 0; i < count; i++) indexes.add(Math.floor(Math.random() * lineCount));
      setGlitchLines(indexes);
      setTimeout(() => setGlitchLines(new Set()), LINE_GLITCH_MS);
    };

    const glitchBlockOnce = () => {
      setIsBlockGlitch(true);
      setTimeout(() => setIsBlockGlitch(false), BLOCK_GLITCH_MS);
    };

    const schedule = () => {
      timer = setTimeout(() => {
        if (Math.random() < LINE_GLITCH_SHARE && lineCount > 0) glitchLinesOnce();
        else glitchBlockOnce();
        schedule();
      }, 2_000 + Math.random() * 6_000);
    };

    schedule();
    return () => clearTimeout(timer);
  }, [isWorking, lineCount]);

  return { glitchLines, isBlockGlitch };
}
