import { TabScreen } from "@/components/ui/TabScreen";
import { HistoryList } from "@/components/history/HistoryList";

export default function HistoryPage() {
  return (
    <TabScreen title="History" proposedTitle="Activity">
      <main className="px-4 pt-2 pb-8">
        <HistoryList />
      </main>
    </TabScreen>
  );
}
