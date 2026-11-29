import { useCallback, useEffect, useState } from "react";
import { invoke } from "@tauri-apps/api/core";
import plural from "../../lib/plural";
import useTauriEvent from "./useTauriEvent";

const keptText = (kept) => (kept?.length ? `, ${kept.length} kept` : "");

// The list from the backend, reloaded when mods change under it
function useCollectionList(onError) {
  const [collections, setCollections] = useState(null);

  const load = useCallback(async () => {
    try {
      setCollections(await invoke("list_collections"));
    } catch (error) {
      console.error("list_collections failed:", error);
      onError(`✗ ${error}`);
    }
  }, [onError]);

  useEffect(() => {
    load();
  }, [load]);
  useTauriEvent("mod-toggled", load);
  useTauriEvent("mod-installed", load);
  useTauriEvent("collection-complete", load);
  return { collections, load };
}

// The collections the installed mods came from, and what switching one off or deleting it does
export default function useCollections() {
  const [isBusy, setIsBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [pendingDelete, setPendingDelete] = useState(null);
  const { collections, load } = useCollectionList(setNotice);

  const run = async (command, args, describe) => {
    setIsBusy(true);
    setNotice("");
    try {
      setNotice(describe(await invoke(command, args)));
    } catch (error) {
      setNotice(`✗ ${error}`);
    } finally {
      setIsBusy(false);
      load();
    }
  };

  const askDelete = async (collection) => {
    try {
      const plan = await invoke("preview_collection_delete", { slug: collection.slug });
      setPendingDelete({ collection, plan });
    } catch (error) {
      setNotice(`✗ ${error}`);
    }
  };

  const confirmDelete = () => {
    const { slug } = pendingDelete.collection;
    setPendingDelete(null);
    run("delete_collection", { slug }, (result) => `${plural(result.removed, "mod")} removed${keptText(result.kept)}`);
  };

  const setEnabled = (collection, enabled) =>
    run(
      "set_collection_enabled",
      { slug: collection.slug, enabled },
      (result) => `${plural(result.moved, "mod")} switched${keptText(result.kept)}`,
    );

  return {
    collections,
    isBusy,
    notice,
    pendingDelete,
    setEnabled,
    askDelete,
    confirmDelete,
    cancelDelete: () => setPendingDelete(null),
  };
}
