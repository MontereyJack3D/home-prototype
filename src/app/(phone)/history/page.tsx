import { ScreenHeader } from "@/components/ui/ScreenHeader";
import { HistoryList } from "@/components/history/HistoryList";

export default function HistoryPage() {
  return (
    <>
      <ScreenHeader title="History" />
      <main className="px-4 pt-2 pb-8">
        <HistoryList />
      </main>
    </>
  );
}
