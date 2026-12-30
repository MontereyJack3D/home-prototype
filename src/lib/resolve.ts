import { predictionById } from "@/data/explore";
import type { Prediction } from "@/data/mock";
import { derivePortfolio } from "@/lib/balanceService";
import { formatUsd } from "@/lib/format";
import { sharesOf } from "@/lib/ledger";
import { useAppStore } from "@/lib/store";

/** Demo controls: decide a market. Winnings are paid out on their own, so there is nothing to claim. */
export function resolveMarket(marketId: string, answer: "Yes" | "No") {
  const m = predictionById(marketId);
  const before = useAppStore.getState();
  if (!m || before.personas[before.userState].resolved[marketId]) return;
  // Anything still on its way in this market lands first.
  for (const x of before.personas[before.userState].pending) if (x.about === marketId) before.settlePending(before.userState, x.id);

  const s = useAppStore.getState();
  const mine = derivePortfolio(s.userState, s.personas[s.userState]).predictions.filter((p) => p.marketId === marketId);
  for (const p of mine) settle(p, p.side === answer);
  s.patch((p) => ({ resolved: { ...p.resolved, [marketId]: answer } }));
}

function settle(p: Prediction, won: boolean) {
  const paid = Math.round(sharesOf(p) * 100) / 100;
  const cost = Math.round((p.valueUsd - p.pnlUsd) * 100) / 100;
  const href = `/market?id=${p.marketId}`;
  useAppStore.getState().record({
    effects: [{ t: "predictionClose", id: p.id }, ...(won ? [{ t: "token" as const, symbol: "usdc", network: "Network A", qty: paid }] : [])],
    tx: {
      kind: "payout",
      title: won ? `Won: ${p.market}` : `Lost: ${p.market}`,
      detail: won ? `${paid.toFixed(2)} ${p.side} shares paid $1 each` : `Your ${p.side} shares paid nothing`,
      amountUsd: won ? paid : cost,
      direction: won ? "in" : "out",
      ...(won ? { got: { label: `${paid.toFixed(2)} USDC`, usd: paid, network: "Network A" } } : { gave: { label: `What you paid, ${formatUsd(cost)}`, usd: cost } }),
      feeUsd: 0,
      networks: ["Network A"],
      why: won ? "Winnings are paid out automatically. There was nothing to claim." : `It was decided against ${p.side}, so the shares are worth nothing. You can't lose more than you paid.`,
      next: { label: "See how it was decided", href },
    },
    notice: { kind: "resolved", title: won ? `You won: ${p.market}` : `Decided: ${p.market}`, body: won ? `${formatUsd(paid)} is in your balance as USDC.` : `It went against your ${p.side}. You lost the ${formatUsd(cost)} you put in, and nothing more.`, href },
  });
}
