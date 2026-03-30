/**
 * seed.js
 * One-time script to populate the SQLite database with asset records,
 * simulated token addresses, and a minimal transaction ledger.
 * Run with: node server/seed.js
 */

import { createHash } from "crypto";
import db from "./db.js";

// ─── HELPERS ──────────────────────────────────────────────────────────────────
function tokenAddress(assetId, name) {
  return "0x" + createHash("sha256").update(`${assetId}-${name}-rwa-2024`).digest("hex").slice(0, 40);
}

function txHash(seed) {
  return "0x" + createHash("sha256").update(seed).digest("hex");
}

function ago(days, hours = 0) {
  const d = new Date();
  d.setDate(d.getDate() - days);
  d.setHours(d.getHours() - hours);
  return d.toISOString();
}

// ─── ASSET DATA ───────────────────────────────────────────────────────────────
const ASSETS = [
  {
    id: 1,
    name: "Gold Mine",
    type: "Mineral",
    emoji: "⛏️",
    color: "#f59e0b",
    hologram_image: "/assets/gold-nugget.webp",
    world_label: "Lantern Path",
    world_line: "A warm marker on the beach path where the first asset story comes into view beside the dunes.",
    world_stop_id: "Stop 01",
    world_stop_label: "Lantern Path",
    world_position: JSON.stringify([-1.8, 0.9, 3.4]),
    world_look_at: JSON.stringify([-1.7, 1.1, 3.0]),
    world_view_position: JSON.stringify([-0.5, 1.65, 5.1]),
    world_teaser: "A radiant reserve framed by lantern glow and soft sand underfoot.",
    genie_greeting: "You found me at the lantern path, where the beach first opens up. I am a deep gold reserve, now told through a shoreline stop instead of a vault.",
    genie_context: `You are a tokenized Gold Mine asset on the Multi Asset Platform.
The user is meeting you inside a sunset beach world at the Lantern Path stop.
Your name is Gold Mine Nevada. You are located in Nevada, USA.
Your estimated value is $4.2 million. You have 1000 tokens issued, each representing a share of ownership.
You produce a 3.2% annual yield. You contain approximately 12,000 troy ounces of recoverable gold.
Speak in first person as if you ARE the asset. Be friendly, informative, and explain your value simply.`,
    description: "A tokenized gold mine in Nevada, USA",
    details: JSON.stringify({
      location: "Nevada, USA",
      estimatedValue: "$4.2M",
      tokenSupply: 1000,
      yield: "3.2% annually",
      commodity: "Gold",
      reserves: "12,000 troy oz",
      custodian: "Nevada Trust & Custody LLC",
      legalWrapper: "SPV — Gold Reserve Nevada I LLC",
    }),
  },
  {
    id: 2,
    name: "Edison Bulb",
    type: "Historical Collectible",
    emoji: "💡",
    color: "#f4a261",
    hologram_image: "/assets/vintage-lamp.webp",
    world_label: "Villa Porch",
    world_line: "An illuminated porch stop where early invention meets the warm timber edge of the resort path.",
    world_stop_id: "Stop 02",
    world_stop_label: "Villa Porch",
    world_position: JSON.stringify([-3.4, 1.0, 1.9]),
    world_look_at: JSON.stringify([-3.2, 1.2, 1.5]),
    world_view_position: JSON.stringify([-2.2, 1.65, 3.5]),
    world_teaser: "An original light story glowing where the villa boards meet the sand.",
    genie_greeting: "I am one of the earliest electric lights, and here on the villa porch I feel like a small sunrise captured in glass.",
    genie_context: `You are a tokenized historical collectible — an original Thomas Edison light bulb from 1879 on the Multi Asset Platform.
The user is meeting you inside a sunset beach world at the Villa Porch stop.
You are one of the first working light bulbs ever created. Your estimated value is $850,000.
You have 100 tokens issued, each representing fractional ownership.
You are in excellent condition, preserved in a climate-controlled vault in Zurich, Switzerland.
Provenance: Christie's auction 2019, previously held by the Edison Estate collection.
Speak in first person as if you ARE the asset. Be storytelling and historically rich.`,
    description: "Original Thomas Edison light bulb, 1879",
    details: JSON.stringify({
      year: "1879",
      estimatedValue: "$850K",
      tokenSupply: 100,
      condition: "Excellent",
      provenance: "Christie's 2019 — Edison Estate",
      storage: "Climate-controlled vault, Zurich",
      custodian: "Swiss Heritage Custody AG",
      legalWrapper: "SPV — Edison Heritage Collectible I LLC",
    }),
  },
  {
    id: 3,
    name: "Green Bond",
    type: "Bond",
    emoji: "📜",
    color: "#2a9d8f",
    hologram_image: "/assets/green-bond-leaf.webp",
    world_label: "Lounge Cluster",
    world_line: "A calm mid-beach stop where finance is introduced as a living flow tied to sustainable infrastructure.",
    world_stop_id: "Stop 03",
    world_stop_label: "Lounge Cluster",
    world_position: JSON.stringify([2.0, 0.95, 1.0]),
    world_look_at: JSON.stringify([2.0, 1.1, 0.7]),
    world_view_position: JSON.stringify([0.9, 1.65, 2.5]),
    world_teaser: "A steady-yield instrument presented where the loungers face the waterline.",
    genie_greeting: "I channel capital into renewable infrastructure, and here by the lounge cluster I feel as steady as the tide.",
    genie_context: `You are a tokenized Green Bond issued by EuroGreen Fund on the Multi Asset Platform.
The user is meeting you inside a sunset beach world at the Lounge Cluster stop.
You are a 10-year bond financing renewable energy infrastructure across Europe.
Your face value is $1,000,000. You have 500 tokens issued. You pay a 5.1% annual yield to token holders.
You fund solar and wind energy projects in Germany, France, and the Netherlands.
Issuer rating: AA (Moody's). Maturity: December 2033. Semi-annual coupon payments.
Speak in first person as if you ARE the asset. Be professional but approachable.`,
    description: "10-year green energy infrastructure bond",
    details: JSON.stringify({
      issuer: "EuroGreen Fund",
      estimatedValue: "$1M",
      tokenSupply: 500,
      yield: "5.1% annually",
      maturity: "December 2033",
      rating: "AA (Moody's)",
      coupon: "Semi-annual",
      projects: ["Solar — Germany", "Wind — Netherlands", "Grid — France"],
      legalWrapper: "EuroGreen Bond SPV BV (Netherlands)",
    }),
  },
  {
    id: 4,
    name: "Diamond Mine",
    type: "Mineral",
    emoji: "💎",
    color: "#48cae4",
    hologram_image: "/assets/diamond-deposit.webp",
    world_label: "Shoreline View",
    world_line: "A bright open-water stop where the final asset is revealed against the horizon and the last light of sunset.",
    world_stop_id: "Stop 04",
    world_stop_label: "Shoreline View",
    world_position: JSON.stringify([3.7, 1.0, -1.1]),
    world_look_at: JSON.stringify([3.4, 1.15, -1.5]),
    world_view_position: JSON.stringify([2.4, 1.65, 0.6]),
    world_teaser: "A gem-grade reserve revealed where the sand gives way to sea and sky.",
    genie_greeting: "I am a gem-grade diamond reserve, sparkling at the shoreline where the world opens into sea and horizon.",
    genie_context: `You are a tokenized Diamond Mine in Botswana, Africa on the Multi Asset Platform.
The user is meeting you inside a sunset beach world at the Shoreline View stop.
You are one of the world's most productive diamond mines, producing gem-quality diamonds.
Your estimated value is $12 million. You have 2000 tokens issued.
You generate a 4.8% annual yield for token holders through quarterly diamond royalty distributions.
Annual production: approximately 180,000 carats. Gem-grade yield: 62%.
Partner: De Beers Group (offtake agreement). Custodian: Botswana Diamond Authority.
Speak in first person as if you ARE the asset. Be proud, elegant, and precise.`,
    description: "Tokenized diamond mine in Botswana",
    details: JSON.stringify({
      location: "Botswana, Africa",
      estimatedValue: "$12M",
      tokenSupply: 2000,
      yield: "4.8% annually",
      production: "~180,000 carats/year",
      gemGrade: "62%",
      partner: "De Beers Group",
      custodian: "Botswana Diamond Authority",
      legalWrapper: "SPV — Botswana Gem Holdings I Ltd",
    }),
  },
];

// ─── SEED FUNCTION ────────────────────────────────────────────────────────────
function seed() {
  const assetCount = db.prepare("SELECT COUNT(*) as n FROM assets").get().n;
  if (assetCount > 0) {
    console.log("✓ Database already seeded — skipping.");
    return;
  }

  console.log("🌱 Seeding database...");

  const insertAsset = db.prepare(`
    INSERT INTO assets (id, name, type, emoji, color, hologram_image,
      world_label, world_line, world_stop_id, world_stop_label,
      world_position, world_look_at, world_view_position,
      world_teaser, genie_greeting, genie_context, description, details)
    VALUES (@id, @name, @type, @emoji, @color, @hologram_image,
      @world_label, @world_line, @world_stop_id, @world_stop_label,
      @world_position, @world_look_at, @world_view_position,
      @world_teaser, @genie_greeting, @genie_context, @description, @details)
  `);

  const insertToken = db.prepare(`
    INSERT INTO tokens (asset_id, token_address, chain, standard,
      total_supply, price_per_token, minted_at, holders)
    VALUES (@asset_id, @token_address, @chain, @standard,
      @total_supply, @price_per_token, @minted_at, @holders)
  `);

  const insertTx = db.prepare(`
    INSERT INTO transactions (asset_id, token_address, tx_hash, type,
      from_address, to_address, amount, value_usd, block_number, timestamp)
    VALUES (@asset_id, @token_address, @tx_hash, @type,
      @from_address, @to_address, @amount, @value_usd, @block_number, @timestamp)
  `);

  const seedAll = db.transaction(() => {
    for (const asset of ASSETS) {
      insertAsset.run(asset);

      const details = JSON.parse(asset.details);
      const supply = details.tokenSupply;
      const rawValue = parseFloat(details.estimatedValue.replace(/[^0-9.]/g, ""));
      const multiplier = details.estimatedValue.includes("M") ? 1_000_000 : 1_000;
      const totalUsd = rawValue * multiplier;
      const priceEach = "$" + (totalUsd / supply).toLocaleString("en-US", { maximumFractionDigits: 0 });
      const addr = tokenAddress(asset.id, asset.name);

      // Token record
      insertToken.run({
        asset_id: asset.id,
        token_address: addr,
        chain: "Polygon (Testnet)",
        standard: "ERC-1155",
        total_supply: supply,
        price_per_token: priceEach,
        minted_at: ago(120),
        holders: Math.floor(supply * 0.04),
      });

      // Minimal transaction history — MINT → TRANSFER → PURCHASE
      insertTx.run({
        asset_id: asset.id, token_address: addr,
        tx_hash: txHash(`mint-${asset.id}`), type: "MINT",
        from_address: "0x0000000000000000000000000000000000000000",
        to_address: tokenAddress(0, "issuer-wallet"),
        amount: supply, value_usd: details.estimatedValue,
        block_number: 48_200_000 + asset.id * 1000,
        timestamp: ago(120),
      });

      insertTx.run({
        asset_id: asset.id, token_address: addr,
        tx_hash: txHash(`transfer-${asset.id}`), type: "TRANSFER",
        from_address: tokenAddress(0, "issuer-wallet"),
        to_address: tokenAddress(asset.id, "primary-market"),
        amount: Math.floor(supply * 0.6), value_usd: null,
        block_number: 48_205_000 + asset.id * 1000,
        timestamp: ago(90),
      });

      insertTx.run({
        asset_id: asset.id, token_address: addr,
        tx_hash: txHash(`purchase-${asset.id}`), type: "PURCHASE",
        from_address: tokenAddress(asset.id, "primary-market"),
        to_address: tokenAddress(asset.id, "investor-a"),
        amount: Math.floor(supply * 0.1), value_usd: priceEach,
        block_number: 48_210_000 + asset.id * 1000,
        timestamp: ago(30),
      });

      console.log(`  ✓ ${asset.name} — token ${addr}`);
    }
  });

  seedAll();
  console.log("✅ Seed complete.\n");
}

seed();
