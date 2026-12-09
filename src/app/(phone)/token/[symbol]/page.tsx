import { Suspense } from "react";
import { TokenScreen } from "@/components/token/TokenScreen";
import { ALL_TOKEN_SYMBOLS } from "@/data/mock";

export function generateStaticParams() {
  return ALL_TOKEN_SYMBOLS.map((symbol) => ({ symbol }));
}

/** Token page: price chart, actions picked for this person, balance by network, activity, market facts. */
export default function TokenPage({ params }: PageProps<"/token/[symbol]">) {
  return (
    <Suspense fallback={null}>
      <TokenBody params={params} />
    </Suspense>
  );
}

async function TokenBody({ params }: { params: PageProps<"/token/[symbol]">["params"] }) {
  const { symbol } = await params;
  return <TokenScreen symbol={symbol} />;
}
