import { SearchPanel } from "@/components/search/SearchPanel";
import { ScreenHeader } from "@/components/ui/ScreenHeader";

/** Full-page version, used on a hard load or refresh of /search. */
export default function SearchPage() {
  return (
    <>
      <ScreenHeader title="Search" />
      <main className="px-4 pb-8">
        <SearchPanel />
      </main>
    </>
  );
}
