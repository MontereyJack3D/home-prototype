# Home Redesign Prototype

A clickable mobile prototype of a redesigned crypto wallet Home screen that changes by user state (New, Holder, Trader). It is a concept with a neutral dark style. See [SPEC.md](SPEC.md) for the full spec.

## Live preview

https://home-prototype-seven.vercel.app

Public: anyone with the address can open it. Open it on a laptop so Demo controls show beside the phone (they appear at 1024px wide and up). Preview deployments of work in progress stay behind a Vercel login.

## Two-minute demo

Open it on a laptop, so Demo controls show beside the phone. Start with **Reset every balance, pin and setting** at the bottom of the panel. That also brings back the proposed navigation bar, which is the default.

1. **New (25 seconds).** Pick **New**. Home has one job: get set up. Tap **Add funds**, buy $50 of ETH, and go Home. The same screen has rebuilt itself around what this person now holds.
2. **Holder (45 seconds).** Pick **Holder**. Balance first, then the four shortcuts, then only what they own. Scroll to the suggestion about OP and tap **See my options**. Explore opens on OP: swap it, lend it or vote with it, each with its catch. Tap **Vote with it**, vote, and read the receipt: no fee, nothing left the wallet.
3. **Trader (35 seconds).** Pick **Trader**. It opens on a **Steady** day: balance, shortcuts, open positions, no alerts. Then pick **Needs attention** under Trader's day. Same person, same total, but now Home leads with what is at risk: a service incident, a risky approval, then the ETH short close to liquidation. On the ETH short, tap **Add margin** and watch the liquidation price move before you confirm.
4. **When things go wrong (15 seconds).** Pick **Offline**. The last known balance stays, anything that spends says why it is paused, and Receive still works. Never $0.

With more time:

- **Decide a prediction** settles a market this person holds as won or lost.
- **Device > Extension** shows the same wallet as a browser panel over a sample shop. Connect, then buy a print.
- **Settings > Personalize Home** (from the menu) says why each shortcut was picked, and turns it off.
- **Show before / after** flips to the current-style Home with numbered problems.
- **Navigation bar** compares the current bar (Social and a floating +) with the proposed one (Activity, with the same search on every tab).

## Link options

Add these to any address, alone or together, to set the demo up from a link: `/home?user=trader&day=attention&nav=proposed&condition=offline`.

| Option | Values |
| --- | --- |
| `user` | `new`, `holder`, `trader` |
| `day` | `steady` (default), `attention`. The Trader's day, so use it with `user=trader` |
| `nav` | `current`, `proposed` (default) |
| `device` | `mobile`, `extension` |
| `condition` | `normal`, `loading`, `network`, `stale`, `offline`, `error` |

## Run it

Needs Node 20 or later.

```bash
npm install
npm run dev
```

Open http://localhost:3000. It goes straight to `/home`.

- **Desktop:** the app sits in a centered 390x844 phone frame. On wide screens (1024px and up) a **Demo controls** panel on the right switches the user state and holds the before / after toggle.
- **Phone:** open the same URL on your phone (same Wi-Fi, use your computer's local IP, for example `http://192.168.1.20:3000`). It renders full screen with no frame.

Other scripts:

```bash
npm run build   # production build
npm start       # serve the production build
npm run lint
```

## Routes

| Route | What it is |
| --- | --- |
| `/home` | The redesigned Home. Layout changes with the user state (New, Holder, Trader). Pull down to refresh, tap the balance to hide amounts |
| `/explore` | Things you could own or use. Rooms: `?room=trade`, `predict`, `follow` or `visit`. `?with=op` starts from a token you hold |
| `/actions` | Full action menu. Opens as a bottom sheet from the + button; a direct load shows it as a page |
| `/search` | Search for actions, what you own, places, accounts and the market. Opens as a sheet from the search icon on Home, Money and Activity with the proposed bar, and on Home with the current one; a direct load shows it as a page |
| `/token/[symbol]` | Token page: chart, context-sensitive actions, balance by network, activity, market facts, Buy in a sticky footer. Every tile opens its flow with the token filled in |
| `/buy` | Buy: pick a token, then amount and payment method. `/buy?token=eth` skips the picker |
| `/swap` | Swap, including between networks. `?from=op&to=eth` fills it in, `?mode=bridge` moves one token to another network |
| `/send` | Send: pick a token, then amount and recipient. `?token=usdc&to=sam&amount=5` fills it in. Warns about first-time and look-alike addresses |
| `/sell` | Sell a token for cash, to a bank or card. `?token=eth` |
| `/batch-sell` | Combine tokens under $1 into one. Unverified tokens are left out |
| `/import` | Add a token or NFT by address, with a warning when it is not on a verified list |
| `/scan` | Camera-style screen with three sample codes: an address, a payment request and a site |
| `/money` | The Money account: balance, today's rate, what it earned, Add, Move out and Card |
| `/money/add` | Add from tokens held, or a card or bank. `?token=dai` skips the picker |
| `/money/out` | Move out. `?where=wallet`, `bank` or `person` |
| `/money/card` | The card, or one page about getting one |
| `/receive` | Receive: one address and QR code for every network that shares it, with others below. `/receive?token=eth` covers only that token's networks |
| `/onboarding/save` | First-run flow: save |
| `/onboarding/trade` | First-run flow: trade |
| `/onboarding/predict` | First-run flow: predict |
| `/checkout?item=` | A purchase asked for by the sample site in the Extension view |
| `/position?id=` | One perp: result, distance to liquidation, add margin, reduce, close, stop loss. `&do=margin`, `reduce`, `close` or `stop` opens that sheet. With no id: the perps account |
| `/market?id=` | A prediction market: chance over time, how it is decided, buy, sell early |
| `/trader?id=` | A trader: past trades, return next to worst drop, what they trade, copy |
| `/copy?trade=` | A ready-made review of a copied trade, at this person's own size |
| `/share` | Share your trades: exactly what is public |
| `/site?id=` | The in-app browser on a sample site. `?url=` opens any typed address |
| `/lend?token=`, `/stake`, `/vote?token=op` | Put a token to work or vote with it. `&out=1` takes it back |
| `/security` | App lock, recovery phrase check (fake words only), approvals, tokens to review, what leaves the device. `?see=phrase`, `approvals`, `tokens` or `data` |
| `/settings` | `?see=home` (shortcuts and personalization), `currency`, `networks`, `contacts` or `notifications` |
| `/help` | Short lessons and support. `?see=fees`, `networks`, `approvals`, `perps`, `predictions` or `support` |
| `/social` | The Follow room as a tab, for the current bar |
| `/receipt?id=` | One transaction. While it is in flight: speed up or cancel. Once done: the receipt |
| `/history` | Activity: pending first, then every transaction by day, with filters and search. Each row opens its receipt. `?view=sites` opens Sites, `?q=eth` fills in the search |
| `/components` | Review page: every component in every state (full width, no phone frame) |

## Where things live

- `src/app/globals.css`: design tokens from SPEC.md in Tailwind v4's `@theme` block (Tailwind v4 is configured in CSS, so this is the Tailwind config). Use them as `bg-surface`, `text-secondary`, `border-border`, `text-gain`, `rounded-card`, `rounded-pill`, `font-display`.
- `src/app/layout.tsx`: loads Inter and Space Grotesk with `next/font`.
- `src/app/(phone)/`: every prototype screen. Its layout adds the phone frame and demo controls. `/components` sits outside it so the review page uses the full window.
- `src/components/`: reusable components, one per file: `Header`, `BalanceBlock`, `SystemBanner`, `PendingPill`, `ShortcutRow`, `SectionHeader`, `PositionCard`, `TokenRow`, `SuggestionCard`, `BottomNav`, `BottomSheet`. They take props and hold no app state, so the review page can show any state.
- `src/components/icons.tsx`: inline stroke SVG icons on a 24px grid. No emoji or icon fonts.
- `src/lib/store.ts`: Zustand store. `personas` holds everything each demo user has done (ledger, pending, sites, contacts and so on), so New, Holder and Trader never mix. Saved across reloads; Reset in Demo controls clears it.
- `src/lib/ledger.ts`: the ledger. A confirmed transaction is a list of small effects (token amounts by network, predictions, perps, Money). Nothing else moves a balance.
- `src/components/shell/PendingTxDriver.tsx`: runs everything in flight and writes it to the ledger when it confirms.
- `src/lib/fees.ts`, `src/lib/networks.ts`, `src/lib/pay.ts`: what each network charges, which token pays, and the one-line explanation.
- `src/components/flow/kit.tsx`: shared parts for every spending flow (choose, review, pending, receipt).
- `src/lib/actions.ts`: the single action list used by both the + menu and the shortcut row, with per-state default shortcuts.
- `src/data/mock.ts`: typed mock data for New, Holder and Trader, with both of the Trader's days.
- `src/lib/balanceService.ts`: fake balance service. Applies the ledger on top of the sample data. Every screen reads balances from `usePortfolio()`; spending flows read `useSpendable()`, which also takes off what is in flight. It simulates a 600ms load (skeletons show meanwhile, never $0).
- `src/components/explore/`: one file per Explore room. `src/components/search/`: the one search, and `src/lib/places.ts`: the screens it can open. `src/data/explore.ts` holds its sample traders, sites and markets, all made up.
- `src/lib/condition.ts`, `src/components/ConditionNotice.tsx`: failure states and their wording, shared by Home and Explore.
- `src/lib/format.ts`: number formatting.
- `src/components/home/BeforeHome.tsx` and `src/lib/beforeProblems.ts`: the annotated Before view shown when Demo controls is set to Before.
- `src/components/sites/SiteList.tsx`: sites with access and one tap to remove it. Shared by Visit, Activity and Security.
- `src/components/history/HistoryList.tsx`, `src/components/home/NotificationsSheet.tsx`: History (clock) and Notifications (bell).
- `src/lib/suggestions.ts`: rule-based suggestion ranker. Each rule has states, a trigger over mock data, copy, CTA, type (safety or growth) and a metric. Safety alerts show under the balance and the top growth suggestion shows after the token list; Demo controls > Suggestions lists every rule and can force one.
- `src/components/home/TokenList.tsx`: Home token rows, with tokens under $1 and unverified tokens folded into "Small balances".
- `src/lib/market.ts`: sample prices, chart series, market facts, receive addresses and buy quotes for every token, held or not.
- `src/components/extension/`: the sample site behind the wallet, the connected-site bar and its checkout. `src/components/shell/PhoneFrame.tsx` picks phone, panel or full screen.
- `src/lib/perps.ts`, `src/components/perps/`: perp math, the ticket, the first-time check and the position page. `src/lib/resolve.ts` settles a prediction from Demo controls.
- `src/components/follow/`, `src/components/earn/`, `src/components/sites/SiteScreen.tsx`: traders and copying, lend, stake and vote, and the in-app browser.
- `src/components/settings/`: Security, Settings and Help. `src/components/shell/LockScreen.tsx`: the lock, and locking when the person comes back.
- `src/lib/sendRoute.ts`: mock send routing (use what is on the destination network first, move the rest) and its fee. `src/lib/swapRoute.ts` does the same for swaps, with price impact.
- `src/lib/recipients.ts`: checks who a send is going to, including look-alike addresses.
- `src/data/accounts.ts`: accounts, contacts and the Money account for each user.
- `src/components/home/AccountSheet.tsx`, `src/lib/accountNames.ts`: the account hub: totals, switching, create, import and rename.
- `src/app/(phone)/@sheet/(.)actions`: intercepting route that shows `/actions` as a sheet inside the phone. `(.)search` does the same for `/search`.
- `src/components/ui/ByNav.tsx`, `src/components/shell/NavScript.tsx`: show the right bar from the first frame, before saved state loads.
