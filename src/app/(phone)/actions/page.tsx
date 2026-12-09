import { ActionMenu } from "@/components/actions/ActionMenu";
import { ScreenHeader } from "@/components/ui/ScreenHeader";

/** Full-page version, used on a hard load or refresh of /actions. */
export default function ActionsPage() {
  return (
    <>
      <ScreenHeader title="All actions" />
      <main className="px-4 pb-8">
        <ActionMenu />
      </main>
    </>
  );
}
