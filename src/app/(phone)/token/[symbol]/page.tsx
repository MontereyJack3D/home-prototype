import { Suspense } from "react";
import { ScreenHeader } from "@/components/ui/ScreenHeader";
import { TokenDrawer, TokenDrawerSkeleton } from "@/components/token/TokenDrawer";
import { ALL_TOKEN_SYMBOLS } from "@/data/mock";

export function generateStaticParams() {
  return ALL_TOKEN_SYMBOLS.map((symbol) => ({ symbol }));
}

/** Direct load of /token/[symbol]: the same drawer content as a full page. */
export default function TokenPage({ params }: PageProps<"/token/[symbol]">) {
  return (
    <Suspense
      fallback={
        <>
          <ScreenHeader title="" />
          <main className="px-4 py-4">
            <TokenDrawerSkeleton />
          </main>
        </>
      }
    >
      <TokenScreen params={params} />
    </Suspense>
  );
}

async function TokenScreen({ params }: { params: PageProps<"/token/[symbol]">["params"] }) {
  const { symbol } = await params;
  return (
    <>
      <ScreenHeader title={symbol.toUpperCase()} />
      <main className="px-4 pt-2 pb-8">
        <TokenDrawer symbol={symbol} mode="page" />
      </main>
    </>
  );
}
