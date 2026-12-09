# Home Redesign Prototype

A clickable mobile prototype of a redesigned crypto wallet Home screen that changes by user state (New, Holder, Trader). It is a concept with a neutral dark style. See [SPEC.md](SPEC.md) for the full spec.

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
| `/explore` | Placeholder. Markets, perps and earn live here, not on Home |
| `/actions` | Full action menu. Opens as a bottom sheet from the + button; a direct load shows it as a page |
| `/token/[symbol]` | Token drawer: total, spendable anywhere, by-network split and a mocked cross-network Send flow. Opens as a sheet from a token row on Home; a direct load shows it as a page |
| `/onboarding/save` | First-run flow: save |
| `/onboarding/trade` | First-run flow: trade |
| `/onboarding/predict` | First-run flow: predict |
| `/history` | Transaction history |
| `/components` | Review page: every component in every state (full width, no phone frame) |

## Where things live

- `src/app/globals.css`: design tokens from SPEC.md in Tailwind v4's `@theme` block (Tailwind v4 is configured in CSS, so this is the Tailwind config). Use them as `bg-surface`, `text-secondary`, `border-border`, `text-gain`, `rounded-card`, `rounded-pill`, `font-display`.
- `src/app/layout.tsx`: loads Inter and Space Grotesk with `next/font`.
- `src/app/(phone)/`: every prototype screen. Its layout adds the phone frame and demo controls. `/components` sits outside it so the review page uses the full window.
- `src/components/`: reusable components, one per file: `Header`, `BalanceBlock`, `SystemBanner`, `PendingPill`, `ShortcutRow`, `SectionHeader`, `PositionCard`, `TokenRow`, `SuggestionCard`, `BottomNav`, `BottomSheet`. They take props and hold no app state, so the review page can show any state.
- `src/components/icons.tsx`: inline stroke SVG icons on a 24px grid. No emoji or icon fonts.
- `src/lib/store.ts`: Zustand store with `userState`, `privacyMode`, `pinnedShortcuts`, `dismissedSuggestions`, `pendingTx` (plus `showBefore` for the demo toggle).
- `src/lib/actions.ts`: the single action list used by both the + menu and the shortcut row, with per-state default shortcuts.
- `src/data/mock.ts`: typed mock data for New, Holder and Trader.
- `src/lib/balanceService.ts`: fake balance service. Every screen reads money from `usePortfolio()`, which derives totals from line items and simulates a 600ms load (skeletons show meanwhile, never $0).
- `src/lib/format.ts`: number formatting.
- `src/components/home/BeforeHome.tsx` and `src/lib/beforeProblems.ts`: the annotated Before view shown when Demo controls is set to Before.
- `src/components/history/HistoryList.tsx`, `src/components/home/NotificationsSheet.tsx`: History (clock) and Notifications (bell).
- `src/lib/suggestions.ts`: rule-based suggestion ranker. Each rule has states, a trigger over mock data, copy, CTA, type (safety or growth) and a metric. Home shows the top one; Demo controls > Suggestions lists every rule and can force one.
- `src/lib/sendRoute.ts`: mock send routing (use what is on the destination network first, bridge the rest) and the one all-in, worst-case fee.
- `src/app/(phone)/@sheet/(.)actions`: intercepting route that shows `/actions` as a sheet inside the phone.
