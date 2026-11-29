import { useState } from "react";
import { FILTER, SORT } from "../../lib/modView";
import useEscape from "../useEscape";

// How the mod list is looked at: searched, filtered and sorted
export default function useModView() {
  const [searchQuery, setSearchQuery] = useState("");
  const [filter, setFilter] = useState(FILTER.ALL);
  const [sort, setSort] = useState(SORT.RECENT);

  // The bottom of the Escape stack: with no overlay open, Escape clears the search
  useEscape(!!searchQuery, () => setSearchQuery(""));

  return {
    searchQuery,
    filter,
    sort,
    set: { searchQuery: setSearchQuery, filter: setFilter, sort: setSort },
  };
}
