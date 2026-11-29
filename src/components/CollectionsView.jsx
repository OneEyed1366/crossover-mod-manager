import { useState } from "react";
import useCollections from "../hooks/app/useCollections";
import plural from "../lib/plural";
import ConfirmDialog from "./ConfirmDialog";
import "./CollectionsView.css";

function MemberLine({ member }) {
  return (
    <li className={`collection-member ${member.enabled ? "" : "is-ghosted"}`}>
      <span className="collection-member-name">{member.name}</span>
      {!member.enabled && <span className="mod-badge mod-badge-ghosted">GHOSTED</span>}
      {member.yours && <span className="collection-member-tag">yours</span>}
      {member.also_in.length > 0 && (
        <span className="collection-member-tag">also in {member.also_in.join(", ")}</span>
      )}
    </li>
  );
}

function CollectionCard({ collection, isBusy, onToggle, onDelete, hint }) {
  const [isOpen, setIsOpen] = useState(false);
  const { members } = collection;
  const slotted = members.filter((member) => member.enabled).length;
  const shared = members.filter((member) => member.also_in.length > 0).length;
  const toggleHint = collection.enabled
    ? "ghost the mods only this collection holds, shared and your own stay"
    : "bring back what this collection ghosted";

  return (
    <section className="collection-card">
      <div className="collection-head">
        <button type="button" className="collection-title" onClick={() => setIsOpen(!isOpen)}>
          {isOpen ? "▾" : "▸"} {collection.name}
        </button>
        <span className="collection-meta">
          rev {collection.revision} · {slotted}/{members.length} slotted
          {shared > 0 && ` · ${shared} shared`}
        </span>
        <div className="collection-actions">
          <button
            type="button"
            className="pill"
            disabled={isBusy}
            onClick={() => onToggle(collection, !collection.enabled)}
            {...hint(toggleHint)}
          >
            {collection.enabled ? "Ghost" : "Slot"}
          </button>
          <button
            type="button"
            className="pill"
            disabled={isBusy}
            onClick={() => onDelete(collection)}
            {...hint("flatline the mods only this collection holds and forget it")}
          >
            Delete
          </button>
        </div>
      </div>
      {isOpen && (
        <ul className="collection-members">
          {members.map((member) => <MemberLine key={member.id} member={member} />)}
        </ul>
      )}
    </section>
  );
}

function DeleteDialog({ pending, onConfirm, onCancel }) {
  const name = pending?.collection.name;
  const removing = pending?.plan.remove.length ?? 0;
  const kept = pending?.plan.kept ?? [];
  return (
    <ConfirmDialog
      open={!!pending}
      title="Delete Collection"
      message={`"${name}": ${plural(removing, "mod")} only it holds will be flatlined, ${kept.length} stay slotted.`}
      confirmText="Delete"
      cancelText="Cancel"
      danger
      onConfirm={onConfirm}
      onCancel={onCancel}
    >
      {kept.length > 0 && (
        <ul className="cdlg-files">
          {kept.map((entry) => <li key={entry.id}>{entry.name} · {entry.why}</li>)}
        </ul>
      )}
    </ConfirmDialog>
  );
}

// The collections the installed mods came from; a mod in two shows under both
export default function CollectionsView({ hint }) {
  const view = useCollections();
  const { collections, notice } = view;

  return (
    <div className="collections-view">
      {notice && <p className="collections-notice">{notice}</p>}
      {collections === null && <p className="collections-empty">Reading collections…</p>}
      {collections?.length === 0 && (
        <p className="collections-empty">
          No collections yet. Jack In a collection link and its mods show up here. For one you installed
          earlier, Jack In its link again: the mods already installed are sorted into it.
        </p>
      )}
      {collections?.map((collection) => (
        <CollectionCard
          key={collection.slug}
          collection={collection}
          isBusy={view.isBusy}
          onToggle={view.setEnabled}
          onDelete={view.askDelete}
          hint={hint}
        />
      ))}
      <DeleteDialog pending={view.pendingDelete} onConfirm={view.confirmDelete} onCancel={view.cancelDelete} />
    </div>
  );
}
