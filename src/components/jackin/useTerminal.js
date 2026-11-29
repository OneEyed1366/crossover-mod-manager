import { useEffect, useRef, useState } from "react";
import { LINE_TYPE } from "./lineTypes";
import { trimLines } from "./transcript";
import useGlitches from "./useGlitches";

// The transcript: the lines of the install, with a flicker now and then while it works
export default function useTerminal(isWorking) {
  const [lines, setLines] = useState([]);
  const termRef = useRef(null);
  const { glitchLines, isBlockGlitch } = useGlitches(isWorking, lines.length);

  useEffect(() => {
    if (termRef.current) termRef.current.scrollTop = termRef.current.scrollHeight;
  }, [lines]);

  const push = (line) => setLines((previous) => trimLines([...previous, line]));

  const pushNotice = (text) => push({ text: `[IGNORED] ${text}`, type: LINE_TYPE.NOTICE });

  const clear = () => setLines([]);

  return { lines, glitchLines, isBlockGlitch, termRef, push, pushNotice, update: setLines, clear };
}
