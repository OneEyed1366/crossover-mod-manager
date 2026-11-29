import { useState } from "react";
import { FILTER_PILLS, SORT_PILLS } from "../lib/modView";
import useSearchPlaceholder from "../hooks/app/useSearchPlaceholder";

export function Pills({ pills, current, onPick, hint }) {
  return (
    <div className="radio-pills">
      {pills.map(([value, label, description]) => (
        <button
          type="button"
          key={value}
          className={`pill ${current === value ? "active" : ""}`}
          onClick={() => onPick(value)}
          {...hint(description)}
        >
          {label}
        </button>
      ))}
    </div>
  );
}

function SearchBox({ query, onQuery }) {
  const [isFocused, setIsFocused] = useState(false);
  const placeholder = useSearchPlaceholder();
  return (
    <div className="action-search-wrap">
      <input
        type="search"
        className="action-search"
        value={query}
        onChange={(e) => onQuery(e.target.value)}
        onFocus={() => setIsFocused(true)}
        onBlur={() => setIsFocused(false)}
      />
      {!query && !isFocused && (
        <span className="action-search-placeholder">{placeholder}<span className="type-cursor" /></span>
      )}
    </div>
  );
}

function UpdateAll({ updates, hint }) {
  if (updates.count === 0) return null;
  return (
    <div className="radio-pills">
      <button
        type="button"
        className="pill active"
        disabled={updates.isDisabled}
        onClick={updates.start}
        {...hint("download every newer file through the Nexus API, no browser needed (Premium)")}
      >
        Update all ({updates.count})
      </button>
    </div>
  );
}

// Search, filter and sort of the mod list, and the update of every outdated mod at once
export default function ActionBar({ view, hint, updates }) {
  return (
    <div className="action-bar">
      <SearchBox query={view.searchQuery} onQuery={view.set.searchQuery} />
      <Pills pills={FILTER_PILLS} current={view.filter} onPick={view.set.filter} hint={hint} />
      <Pills pills={SORT_PILLS} current={view.sort} onPick={view.set.sort} hint={hint} />
      <UpdateAll updates={updates} hint={hint} />
    </div>
  );
}
