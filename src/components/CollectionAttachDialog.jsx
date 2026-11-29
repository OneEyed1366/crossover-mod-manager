import { useState } from "react";
import { invoke } from "@tauri-apps/api/core";
import useTauriEvent from "../hooks/app/useTauriEvent";
import plural from "../lib/plural";
import ConfirmDialog from "./ConfirmDialog";

// The values `AttachChoice` in main.rs reads
const CHOICE = { PART: "part", MINE: "mine", CANCEL: "cancel" };

// A collection link found mods already installed that no collection holds: whose are they
export default function CollectionAttachDialog() {
  const [question, setQuestion] = useState(null);
  useTauriEvent("collection-attach-question", (event) => setQuestion(event.payload));

  const answer = (choice) => {
    setQuestion(null);
    invoke("answer_collection_attach", { choice }).catch((error) => console.error("answer_collection_attach failed:", error));
  };

  const more = question ? question.count - question.names.length : 0;
  return (
    <ConfirmDialog
      open={!!question}
      title="Mods already installed"
      message={[
        `${plural(question?.count ?? 0, "mod")} of "${question?.name}" ${question?.count === 1 ? "is" : "are"} already installed and in no collection.`,
        "Part of the collection: switching the collection off or deleting it reaches them. Mine: they stay as they are.",
      ]}
      confirmText="Part of the collection"
      auxText="Mine"
      cancelText="Cancel install"
      onConfirm={() => answer(CHOICE.PART)}
      onAux={() => answer(CHOICE.MINE)}
      onCancel={() => answer(CHOICE.CANCEL)}
    >
      <ul className="cdlg-files">
        {question?.names.map((name) => <li key={name}>{name}</li>)}
        {more > 0 && <li>…and {more} more</li>}
      </ul>
    </ConfirmDialog>
  );
}
