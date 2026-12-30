import { Suspense } from "react";
import { SettingsScreen } from "@/components/settings/SettingsScreen";

/** Currency, networks, contacts, notifications and personalization. ?see= opens one of them. */
export default function Page() {
  return (
    <Suspense fallback={null}>
      <SettingsScreen />
    </Suspense>
  );
}
