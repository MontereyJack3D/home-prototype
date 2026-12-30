import { MoneyScreen } from "@/components/money/MoneyScreen";
import { TabScreen } from "@/components/ui/TabScreen";

export default function MoneyPage() {
  return (
    <TabScreen title="Money">
      <MoneyScreen />
    </TabScreen>
  );
}
