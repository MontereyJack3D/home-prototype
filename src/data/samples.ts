/** Sample addresses and codes for Import and Scan. None of them are real. */
export const IMPORTS = [
  { address: "0x7a2e90c4b81d53f6e0a97c12d4b86f35ea09c1d7", label: "A verified token", kind: "token" as const, symbol: "ldo" },
  { address: "0x90be4a17c3d82f56e1b07a94fc25d8630b7e1f48", label: "An unlisted token", kind: "token" as const, symbol: "beans" },
  { address: "0xc15d8e3f7024ab96e0d1f58b37c94a620e8db753", label: "A collectible", kind: "nft" as const, item: { id: "easel-12", name: "Harbor Morning #12", from: "Easel" } },
  { address: "0x3f6b01d9e8c274a5b0e7f1936d5ca842170be9fa", label: "An unlisted collectible", kind: "nft" as const, item: { id: "claim-prize", name: "Claim Your Prize #1", from: "Unknown maker", unverified: true } },
];

export const CODES = [
  { id: "address", title: "An address", body: "A friend's address", href: "/send?to=0x4e19a7c25d08b3f6e1c94a7b2d50f8e3c6b91a02" },
  { id: "payment", title: "A payment request", body: "Corner Bakery asks for 4 USDC", href: "/send?token=usdc&amount=4&to=0x72d0f6a9be31c85407ea92d6c3b5f8104e67ad9b" },
  { id: "site", title: "A site", body: "Easel wants to connect", href: "/site?id=easel" },
];
