# Home Redesign Prototype Spec

## Purpose
A clickable mobile prototype for a Staff PM interview. It shows a redesigned crypto wallet Home screen that changes by user state. It is a concept, not a clone: use a neutral dark style, no MetaMask fox, logo or brand colors.

## Principles
1. Simplify: Home has at most 5 sections, each with one job.
2. Personalize by state: New, Holder and Trader each get different defaults.
3. One home per thing: no feature appears in more than one place; one action system.
4. Streamline: positions and the next action within one scroll; status appears only when it matters.

## Users (switchable in a demo control panel)
- New: empty wallet, first session.
- Holder: $133.94 total. Predictions $111.50 (83%), Tokens $22.44 (17%).
- Trader: $4,812.40 total, open perps and a prediction. Has two days, with the same total: Steady (the default, nothing at risk and no alerts) and Needs attention (a service incident, a risky approval and an ETH short near liquidation). They are two sets of sample data, so every screen agrees. Switching starts the Trader over.

## Layout rules
- Header: account switcher (left); History (clock), Notifications (bell with count), Menu (right). All icon buttons 44px.
- Balance: large number, today's change formatted to 2 decimals ("-$0.10 (-0.07%) today"), then a freshness line "Updated 12s ago". Tap the balance to hide amounts (privacy mode). Pull to refresh.
- System banner (above balance): ONLY for safety alerts and live incidents. Never promos. A service incident can be closed: it stays closed until the message changes or the demo is reset, and stays in Notifications. Safety alerts have no close button. They go away when the problem is fixed.
- Pending pill (below balance): only while a transaction is in flight; it disappears on confirm.
- Shortcut row: 4 buttons, picked from the + menu. Defaults: New and Holder = Buy, Swap, Send, Receive. Trader = Perps, Predict, Swap, Send. Users can pin their own.
- Sections, in order: positions (predictions and perps with P&L), tokens (one row per asset, grouped across networks with an all-networks badge and "All networks · N"; a chevron on grouped rows shows or hides the by-network split in place, and tapping the row opens the token page; tokens under $1 and unverified tokens fold into a "Small balances" row with their count and total and a Show / Hide toggle, hidden by default), one growth suggestion card, link to Explore. Safety alerts sit right under the balance instead (see Suggestion slots).
- Bottom nav, current: Home, Explore, Money, Social, plus a floating + button that opens the full action menu. Home keeps History in the header, with search to its left.
- Bottom nav, proposed (Demo controls > Navigation bar): Home, Explore, Money, Activity. No +. History leaves the header and becomes Activity, search takes its place, and Social moves into Explore as Traders. This is the default, on a first visit and after Reset.
- Not on Home: perps or prediction market cards, top traders, default watchlist, NFTs grid, promo banners, Earn pitches other than one suggestion.

## + menu (bottom sheet, searchable)
- Move tokens: Buy (card, bank or Apple Pay), Sell (cash out to bank or card, any token, any network), Send, Receive, Bridge.
- Trade: Swap, Perps, Predictions, Copy a trader.
- Earn: Add to Money account.
- Tools: Scan QR, Batch sell, Import token or NFT.
Each row shows "Shortcut" if it is in the row, else "Pin".

## Token page
Opens from any token row. Price with change for the chosen range, a chart (1H, 1D, 1W, 1M, 1Y, drag to read a price), action tiles picked for the person and token (Trader on a perps market: Long, Short, Swap, Send; stablecoins: Send, Earn, Swap, Receive; everyone else: Swap, Send, Receive, More; unfunded: Receive, More), then Your balance with the by-network split and the "Spendable anywhere" box, recent activity for that token, and market facts. A sticky footer always has Buy as the main button, with Sell beside it and "Your position" above when the token is held. Every tile opens its flow with this token filled in.

## Explore
Things I could own or use. Things I already own stay on Home.
- Four rooms, each named for what you do there: Trade (tokens, RWAs, perps), Predict (prediction markets), Follow (traders), Visit (browser and sites). For you is the front page.
- A new product joins a room. It never adds a fifth, and an item lives in one room only.
- For you starts from the tokens this person holds: pick one, see up to three things to do with it, each with its catch. Then at most three picks, each with a reason about this person. No reason, no pick. Then "Look around", one row for each of the four rooms, and the page ends. It shows for everyone, including with picks off. No ads.
- Everything ends in an action: buy, copy, connect. Explore is not a feed.
- Perps open on the lowest leverage and say what drop would close the trade. Traders rank by steadiness, with the worst drop next to the return. Copying asks before every trade. Sites show what they can still do, with one tap to remove it.
- Search covers everything, in this order: actions, what I own, places (screens and my accounts), then the market. Actions have a solid icon no token can have. Enter opens an exact name, else the top result, and picking an account switches to it.
- With the proposed bar, search is the same on every tab: an icon at the top of Home, Money and Activity, and the field on Explore. Before anything is typed it lists every action, each with Pin.
- With the current bar, Home has the same search, to the left of History.
- With the current bar, Follow is left out because Social is its own tab.

## When things go wrong
Demo controls > When things go wrong. Never show $0 for "we don't know". Say the assets are safe, say how old a number is, pause only what is affected, and offer a way forward. Offline, only Receive stays on.

## Buy and Receive
- Buy: from a token page it opens on the amount for that token. From a generic entry point (Add funds, shortcut, + menu) it asks which token first. Amount with quick picks, Pay with sheet (Apple Pay, Card, Bank), network choice, and a quote before paying. A New wallet's first purchase counts as its first move.
- Receive: one address and QR code, on screen right away, for every network that shares them. Tap the network count to see which. Networks with a different address format are separate rows below. From a token page it covers only that token's networks.

## Actions change the account
- Every confirmed action is written to a ledger, kept per user and saved across reloads. Totals, Home, Explore and Activity all read the sample data plus the ledger.
- Starting balances never change: New $0, Holder $133.94, Trader $4,812.40.
- Every spending flow has four steps: choose, review, pending, receipt. Review always answers: what leaves, what arrives, the total fee in dollars, how long, what could go wrong.
- Several things can be in flight. Home shows the newest, with a count for the rest. Tapping it opens it: speed up or cancel.
- The receipt says in one line what the app handled and why.
- A New user stays New: after a first purchase, Home switches to the holdings layout and growth suggestions wait.

## Swap, Send, Sell and small balances
- Swap opens on the largest token this person can use, never one they do not hold. Bridging is part of Swap: the route handles it and the review says so in one line. It warns before a swap that moves the price by 3% or more.
- Send checks the recipient. A first-time address gets a caution. An address whose start and end match a known one, but not its middle, stops the send until the person checks it.
- Fees: each network charges in its own token. If someone has none, the fee comes from the token they are moving, already selected, with a Change link. The main button is never dead: it says what is wrong and offers the fix.
- Batch sell lists tokens under $1 with the total and the fee, and warns when fees take 5% or more. Unverified tokens are never included.
- Digital dollars always live in the Money account, whichever way they were bought.

## Accounts
- Tapping the account name opens every account. "All accounts" is one true total at the top. The Money account belongs to the person, not to one account, so it is counted once, on its own line.
- Tapping an account switches Home, Activity, Explore and Receive to it. A small line under the Home balance shows the total across all accounts, when it differs from the balance.
- Names are never the same twice: a taken name offers a free one. Importing never accepts typed words. It shows made-up ones and says so.
- With more than five accounts, a search finds one by name or address.

## Money
- Balance first, then today's rate with "This can change", then what it earned this month, one bar a week.
- Three actions: Add, Move out, Card. Add starts from tokens already held, dollars first, and is the same flow as Swap with the result fixed. A card or bank comes second.
- Move out goes to my wallet, a bank or card, or another person. Money holds only dollars, so the network fee comes off the amount and the receipt says so.
- The page always says where the earnings come from, what could go wrong, and that this is not a bank account. It never promises a return.
- New sees three short lines and one button. Holder starts without a card and sees one plain page about it.

## Activity
- Pending first, then everything by day. Filters: All, Sent, Received, Trades, Predictions, Sites. Search covers tokens, people, sites and networks.
- Every row opens a receipt. A failed one says why, says nothing left the wallet when that is true, and offers Try again with the same details.
- Sites lists every site with access, when it was last used and what it can still do. Removing access is one tap. Visit and Security read the same list.

## Perps
- Leverage starts at the lowest. The ticket shows the liquidation price in dollars and as a percent move before anything else is asked.
- Before a first perp, three questions on what leverage and liquidation mean. A wrong answer explains and lets them try again. It is asked once.
- A position page always shows how far it is from liquidation, then Add margin, Reduce, Close and Stop loss.

## Predictions
- A market page shows the chance over time, how it is decided and when it closes. Shares can be sold early at the going price.
- Winnings are paid out on their own. A loss says how much was lost, and that it can't be more than was put in.

## Traders
- Return always sits next to worst drop, and losing trades are listed with the winners.
- Copying never trades without asking. Each trade opens a review at the person's own size, which they can skip. Pause and stop are one tap.
- Sharing starts with today's trades. The setup page lists what is public and what never is.

## Sites, lending, staking and voting
- The in-app browser keeps the wallet's bar on top: back, the address, and what the site can see. A typed address that isn't known warns first and never connects by itself.
- Lent and staked tokens still count in the balance but can't be spent. The token page takes them back.
- Every rate says it can change and names what could go wrong. Voting is free and moves nothing.
- Real-world assets say what they follow, when the price moves and who might not be allowed to buy them. Buying asks the person to confirm they are allowed.

## Extension
- The same app in a 380 by 600 panel, hanging from the top right of a made-up site. Same tabs, order, names and rules.
- Extension adds a bar for the site on the page: its name, what it can do, and one tap to change which account it sees or to disconnect. It also adds full screen.
- Mobile keeps its labeled browser, Scan QR and face unlock. Extension hides them.
- A site only asks. Connect opens the permission sheet, and Buy opens a review in the panel.

## Security, Settings and Help
- All three open from the menu. Security leads with what can go wrong: lock, recovery phrase, approvals, unverified tokens, then what leaves the device.
- The recovery phrase check only ever shows made-up words, and says so. The app never asks anyone to type a phrase.
- Removing an approval is one tap. Hidden tokens leave Home and every total, and can be brought back.
- Personalize shows why each Home shortcut was picked, lets the person replace any of them, and can be turned off. Off means the same shortcuts for everyone, no Explore picks and no tips. Safety alerts stay.
- Notifications turn off by type. Each one opens the thing it is about.
- Lessons take under a minute: the point first, then one link to try it.

## Suggestion slots
- Every card opens the screen that does what it says, with the details filled in. None opens the action menu.
- Safety: right under the balance, above the fold. The top safety alert shows; any others are behind "N more safety alerts". Safety alerts cannot be muted.
- Growth: one card after the token list, never above holdings. "Not now" mutes that type for 14 days.
The card says plainly if the action is a swap, bridge or leverage.

## Design tokens
- Background #000000, surface #111216, raised #17181C, border #2A2D35
- Text #F2F3F5, secondary #B4B9C2, muted #9AA0AA
- Accent #7AA7FF, gain #4ADE80, loss #F87171, warning #FBBF24
- Fonts: Inter (body), Space Grotesk (balances and headings)
- Radius: 14px cards, 28px nav pill; spacing on a 4px grid
- Body text contrast at least 4.5:1; all touch targets at least 44px

## Copy rules
Plain language, no jargon in first-session screens, no em dashes anywhere.
