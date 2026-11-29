import { useEffect, useRef, useState } from "react";
import { SIDELOAD_EXTENSIONS, findArchive } from "../../lib/installNotices";

const DRAG_ENTER_TYPES = ["enter", "over"];

function dropArchives(dropped, { isAccepting, onArchive, onTurnedAway, onRejected }) {
  if (!isAccepting) {
    onTurnedAway("drop ignored · finish the current install first");
    return;
  }
  const archive = findArchive(dropped);
  if (archive) {
    onArchive(archive);
    return;
  }
  onRejected(dropped.length
    ? `✗ unsupported file · sideload accepts ${SIDELOAD_EXTENSIONS.join(", ")}`
    : "✗ nothing to sideload");
}

// Native drag and drop: Tauri takes file drops before the webview, so HTML5 `onDrop` never fires
export default function useArchiveDrop(handlers) {
  const [isDragActive, setIsDragActive] = useState(false);
  // The listener is set up once, and reads the current handlers through this
  const handlersRef = useRef(handlers);
  handlersRef.current = handlers;

  useEffect(() => {
    let unlisten = null;
    let isDisposed = false;

    const onDragDrop = (event) => {
      const { type, paths } = event.payload || {};
      if (DRAG_ENTER_TYPES.includes(type)) {
        if (handlersRef.current.isAccepting) setIsDragActive(true);
        return;
      }
      setIsDragActive(false);
      if (type === "drop") dropArchives(paths || [], handlersRef.current);
    };

    import("@tauri-apps/api/webview")
      .then(({ getCurrentWebview }) => getCurrentWebview().onDragDropEvent(onDragDrop))
      .then((stop) => {
        if (isDisposed) stop();
        else unlisten = stop;
      })
      .catch((error) => console.error("Failed to set up drag and drop:", error));

    return () => {
      isDisposed = true;
      if (unlisten) unlisten();
    };
  }, []);

  return isDragActive;
}
