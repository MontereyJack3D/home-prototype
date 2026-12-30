import type { Site } from "@/data/explore";

/** The made-up website behind the wallet in the Extension view. */
export const SHOP: Site = { id: "tide", name: "Tidewater Prints", host: "tidewaterprints.example", job: "collect", what: "Small prints from people who live by the sea" };

export const PRINTS = [
  { id: "low-tide", name: "Low Tide", by: "Made by Noor", usd: 4, art: "linear-gradient(160deg,#f2c9a1,#7fa7a8 55%,#2f5d6b)" },
  { id: "salt-wind", name: "Salt Wind", by: "Made by Ivo", usd: 3, art: "linear-gradient(200deg,#cfd9c0,#6d8f7a 50%,#30473c)" },
  { id: "night-ferry", name: "Night Ferry", by: "Made by Lena", usd: 12, art: "linear-gradient(170deg,#2a3358,#5a4a7c 55%,#e0a36b)" },
];
