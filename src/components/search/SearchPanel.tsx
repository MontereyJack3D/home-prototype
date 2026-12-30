"use client";

import { useEffect, useRef, useState } from "react";
import { SearchField } from "@/components/flow/kit";
import { SearchResults, openTopResult } from "./SearchResults";

/** The one search, as its own screen or as a sheet over any tab. Explore shows the same results under its own field. */
export function SearchPanel({ inSheet = false }: { inSheet?: boolean }) {
  const [query, setQuery] = useState("");
  const [visit, setVisit] = useState(0);
  const form = useRef<HTMLFormElement>(null);

  // Next keeps a closed screen and its state in the background, so start over for the next visit.
  // The field itself stays, or it would lose focus.
  useEffect(
    () => () => {
      setQuery("");
      setVisit((v) => v + 1);
    },
    [],
  );

  // In a sheet, the sheet moves focus here itself so it can give it back on close.
  useEffect(() => {
    if (!inSheet) form.current?.querySelector("input")?.focus();
  }, [inSheet]);

  return (
    <div data-search className="flex flex-col gap-4">
      <form
        ref={form}
        role="search"
        onSubmit={(e) => {
          e.preventDefault();
          if (query.trim()) openTopResult(e.currentTarget, query);
        }}
        className={`sticky z-10 -mx-4 px-4 pb-1 ${inSheet ? "top-0 bg-surface" : "top-[60px] bg-bg"}`}
      >
        <SearchField value={query} onChange={setQuery} label="Search or do anything" placeholder="Search or do anything" autoFocusInSheet={inSheet} />
      </form>
      <SearchResults key={visit} query={query} replace={inSheet} />
    </div>
  );
}
