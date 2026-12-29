import { Placeholder } from "@/components/ui/ScreenHeader";
import { TabScreen } from "@/components/ui/TabScreen";

export default function ExplorePage() {
  return (
    <TabScreen
      title="Explore"
      proposedNote="With this bar, Social moves here as Traders, next to sites and a labeled browser."
    >
      <Placeholder>
        Markets, perps, top traders and ways to earn live here, not on Home. Coming later.
      </Placeholder>
    </TabScreen>
  );
}
