import { Suspense } from "react";
import { ScreenHeader } from "@/components/ui/ScreenHeader";
import { TokenDetail, TokenDetailSkeleton } from "@/components/token/TokenDetail";
import { ALL_TOKEN_SYMBOLS } from "@/data/mock";

export function generateStaticParams() {
  return ALL_TOKEN_SYMBOLS.map((symbol) => ({ symbol }));
}

export default function TokenPage({ params }: PageProps<"/token/[symbol]">) {
  return (
    <Suspense
      fallback={
        <>
          <ScreenHeader title="" />
          <TokenDetailSkeleton />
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
      <TokenDetail symbol={symbol} />
    </>
  );
}
