import { useState } from "react";

// The footer shows what a control does while the pointer is on it
export default function useHoverHint() {
  const [hoverHint, setHoverHint] = useState(null);

  const hint = (text) => ({
    onMouseEnter: () => setHoverHint(text),
    onMouseLeave: () => setHoverHint(null),
  });

  return { hoverHint, hint };
}
