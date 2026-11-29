import { useEffect, useRef, useState } from "react";

const FLASH_MS = 5_000;

// A line of text that clears itself, for the result of a button press
export default function useFlash() {
  const [text, setText] = useState("");
  const timerRef = useRef(null);

  useEffect(() => () => clearTimeout(timerRef.current), []);

  const flash = (message) => {
    clearTimeout(timerRef.current);
    setText(message);
    timerRef.current = setTimeout(() => setText(""), FLASH_MS);
  };

  return [text, flash];
}
