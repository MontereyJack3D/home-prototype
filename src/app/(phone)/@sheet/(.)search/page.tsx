import { SearchPanel } from "@/components/search/SearchPanel";
import { RouteSheet } from "@/components/shell/RouteSheet";

/** Intercepted /search: opens as a sheet over the tab the person was on. */
export default function SearchSheet() {
  return (
    <RouteSheet title="Search" tall>
      <SearchPanel inSheet />
    </RouteSheet>
  );
}
