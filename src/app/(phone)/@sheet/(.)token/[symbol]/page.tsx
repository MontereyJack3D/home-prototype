import { Suspense } from "react";
import { RouteSheet } from "@/components/shell/RouteSheet";
import { TokenDrawer } from "@/components/token/TokenDrawer";
import { ALL_TOKEN_SYMBOLS, MOCK } from "@/data/mock";

export function generateStaticParams() {
  return ALL_TOKEN_SYMBOLS.map((symbol) => ({ symbol }));
}

/** Intercepted /token/[symbol]: the token drawer as a bottom sheet over Home. */
export default function TokenSheet({ params }: PageProps<"/token/[symbol]">) {
  return (
    <Suspense fallback={null}>
      <TokenSheetBody params={params} />
    </Suspense>
  );
}

async function TokenSheetBody({ params }: { params: PageProps<"/token/[symbol]">["params"] }) {
  const { symbol } = await params;
  const name =
    Object.values(MOCK)
      .flatMap((a) => a.tokens)
      .find((t) => t.symbol === symbol)?.name ?? (symbol === "musd" ? "Digital dollar" : symbol.toUpperCase());
  return (
    <RouteSheet title={name}>
      <TokenDrawer symbol={symbol} mode="sheet" />
    </RouteSheet>
  );
}
