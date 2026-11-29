import { useEffect, useRef } from "react";
import { listen } from "@tauri-apps/api/event";

// Listens to one backend event for the life of the component; the handler may change each render
export default function useTauriEvent(name, handler) {
  const handlerRef = useRef(handler);
  handlerRef.current = handler;

  useEffect(() => {
    const pending = listen(name, (event) => handlerRef.current(event));
    pending.catch((error) => console.error(`Failed to listen to ${name}:`, error));
    return () => {
      pending.then((unlisten) => unlisten()).catch(() => {});
    };
  }, [name]);
}
