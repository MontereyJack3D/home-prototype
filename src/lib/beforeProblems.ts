/** The eight problems the Before view calls out, in the order they appear on screen. */
export const BEFORE_PROBLEMS: { n: number; title: string; why: string }[] = [
  {
    n: 1,
    title: "Promo banner above holdings",
    why: "An ad sits where safety alerts belong and pushes the user's own money down the screen.",
  },
  {
    n: 2,
    title: "Perps market cards",
    why: "Leverage is pitched to everyone, including people who have never traded. Markets belong in Explore.",
  },
  {
    n: 3,
    title: "Prediction market cards",
    why: "Markets to browse, not positions the user owns. They compete with real holdings for the same space.",
  },
  {
    n: 4,
    title: "Default watchlist",
    why: "A watchlist nobody chose. It looks personal but is the same list for every user.",
  },
  {
    n: 5,
    title: "Top traders",
    why: "Social discovery on Home. It adds a scroll and has nothing to do with the user's money.",
  },
  {
    n: 6,
    title: "NFTs grid",
    why: "A full grid for a wallet that holds no NFTs. Empty sections still cost a scroll.",
  },
  {
    n: 7,
    title: "Duplicate Earn prompts",
    why: "Earn is pitched in three places: the banner and two cards. One home per thing means one suggestion at most.",
  },
  {
    n: 8,
    title: "Separate + sheet over the action row",
    why: "A second action system that covers the first. Users can't tell which one has Bridge or Sell.",
  },
];
