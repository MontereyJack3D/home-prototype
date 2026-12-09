import { ActionMenu } from "@/components/actions/ActionMenu";
import { RouteSheet } from "@/components/shell/RouteSheet";

/** Intercepted /actions: opens as a bottom sheet over the current screen. */
export default function ActionsSheet() {
  return (
    <RouteSheet title="All actions">
      <ActionMenu inSheet />
    </RouteSheet>
  );
}
