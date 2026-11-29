import { useEffect, useState } from "react";

const EXAMPLES = ["search by name...", "search by author...", "search by version..."];
const TYPE_MS = 70;
const HOLD_MS = 1_800;
const ERASE_MS = 35;

// The search box's hint: types an example, holds it, erases it, moves to the next
export default function useSearchPlaceholder() {
  const [index, setIndex] = useState(0);
  const [text, setText] = useState("");
  const [isTyping, setIsTyping] = useState(true);

  useEffect(() => {
    const full = EXAMPLES[index];
    let timer;
    if (isTyping && text.length < full.length) {
      timer = setTimeout(() => setText(full.slice(0, text.length + 1)), TYPE_MS);
    } else if (isTyping) {
      timer = setTimeout(() => setIsTyping(false), HOLD_MS);
    } else if (text.length > 0) {
      timer = setTimeout(() => setText(text.slice(0, -1)), ERASE_MS);
    } else {
      setIndex((current) => (current + 1) % EXAMPLES.length);
      setIsTyping(true);
    }
    return () => clearTimeout(timer);
  }, [text, isTyping, index]);

  return text;
}
