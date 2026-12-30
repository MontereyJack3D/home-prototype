"use client";

import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { ART, siteById } from "@/data/explore";
import { PRINTS, SHOP } from "@/data/shop";
import type { Portfolio } from "@/lib/balanceService";
import { formatUsd } from "@/lib/format";
import { planPay } from "@/lib/pay";
import { ConditionBanner } from "@/components/ConditionNotice";
import { EmptyState, FlowGate, FlowPage, Fresh, MainButton, ReviewDetails, useConfirm } from "@/components/flow/kit";
import { PayWith } from "@/components/flow/PayWith";

/** A purchase a site asked for. The site only asks: nothing happens until it is approved here. */
export function Checkout() {
  const id = useSearchParams().get("item");
  return (
    <Fresh key={id}>
      <FlowGate title="Review purchase" what="your tokens">
        {(spend) => <Buy spend={spend} id={id} />}
      </FlowGate>
    </Fresh>
  );
}

function Buy({ spend, id }: { spend: Portfolio; id: string | null }) {
  const confirm = useConfirm();
  const [payWith, setPayWith] = useState<string | null>(null);
  const [serial] = useState(() => Date.now());
  const [feeToken, setFeeToken] = useState<string | null>(null);
  const print = PRINTS.find((p) => p.id === id);
  const item = print ?? ART.find((p) => p.id === id);
  const site = print ? SHOP : siteById("easel")!;
  if (!item)
    return (
      <FlowPage title="Review purchase">
        <EmptyState title="Nothing to buy here" body="The site didn't say what this is for, so there is nothing to approve." action={{ label: "Go to Home", href: "/home" }} />
      </FlowPage>
    );
  const pay = planPay(spend.tokens, item.usd, payWith, "Network A", feeToken);
  const buy = () =>
    confirm({
      label: `Buying ${item.name}`,
      effects: [...pay.effects, { t: "collectible", item: { id: `${item.id}-${serial}`, name: item.name, from: site.name } }],
      tx: {
        kind: "collect",
        title: `Bought ${item.name}`,
        detail: site.name,
        amountUsd: item.usd,
        direction: "out",
        gave: { label: pay.leaves, usd: item.usd },
        got: { label: item.name },
        feeUsd: pay.feeUsd,
        networks: pay.networks,
        siteId: site.id,
        who: site.name,
        why: `${pay.why} The site can't take anything else.`,
        retry: `/checkout?item=${item.id}`,
        next: { label: "See it on Home", href: "/home" },
      },
    });
  return (
    <FlowPage title="Review purchase" subtitle={site.host} footer={<MainButton networks={pay.networks} onClick={buy}>Pay {formatUsd(item.usd)}</MainButton>}>
      <ConditionBanner />
      <PayWith plan={pay} onChange={setPayWith} />
      <ReviewDetails
        leaves={{ value: pay.leaves, note: `${site.name} asks for ${formatUsd(item.usd)}` }}
        arrivesLabel="You get"
        arrives={{ value: item.name, note: "Shows under Collectibles on Home" }}
        feeUsd={pay.feeUsd}
        fee={pay.fee}
        onFee={setFeeToken}
        takes="About 15 seconds"
        risks={["You may not be able to sell it for what you paid.", "Purchases can't be undone. Refunds are up to the site."]}
      />
    </FlowPage>
  );
}
