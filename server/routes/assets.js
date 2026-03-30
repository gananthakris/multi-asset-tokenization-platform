import { Router } from "express";
import db from "../db.js";

const router = Router();

// ─── HELPERS ─────────────────────────────────────────────────────────────────
function formatAsset(row) {
  return {
    id:              row.id,
    name:            row.name,
    type:            row.type,
    emoji:           row.emoji,
    color:           row.color,
    hologramImage:   row.hologram_image,
    worldLabel:      row.world_label,
    worldLine:       row.world_line,
    worldStopId:     row.world_stop_id,
    worldStopLabel:  row.world_stop_label,
    worldTeaser:     row.world_teaser,
    worldPosition:   JSON.parse(row.world_position   || "[]"),
    worldLookAt:     JSON.parse(row.world_look_at     || "[]"),
    worldViewPosition: JSON.parse(row.world_view_position || "[]"),
    genieGreeting:   row.genie_greeting,
    genieContext:    row.genie_context,
    description:     row.description,
    details:         JSON.parse(row.details || "{}"),
  };
}

// ─── GET /api/assets ─────────────────────────────────────────────────────────
router.get("/", (_req, res) => {
  const rows = db.prepare("SELECT * FROM assets ORDER BY id").all();
  res.json(rows.map(formatAsset));
});

// ─── GET /api/assets/:id ─────────────────────────────────────────────────────
router.get("/:id", (req, res) => {
  const row = db.prepare("SELECT * FROM assets WHERE id = ?").get(req.params.id);
  if (!row) return res.status(404).json({ error: "Asset not found" });
  res.json(formatAsset(row));
});

// ─── GET /api/assets/:id/twin ─────────────────────────────────────────────────
// The "digital twin" — an enriched, structured snapshot of an asset's full state.
// This is what the AI layer reads before generating a grounded response.
router.get("/:id/twin", (req, res) => {
  const row = db.prepare("SELECT * FROM assets WHERE id = ?").get(req.params.id);
  if (!row) return res.status(404).json({ error: "Asset not found" });

  const token  = db.prepare("SELECT * FROM tokens WHERE asset_id = ?").get(req.params.id);
  const txs    = db.prepare("SELECT * FROM transactions WHERE asset_id = ? ORDER BY timestamp DESC LIMIT 5").all(req.params.id);
  const details = JSON.parse(row.details || "{}");

  res.json({
    twinId:           `twin-asset-${row.id}`,
    assetId:          row.id,
    syncedAt:         new Date().toISOString(),
    dataCompleteness: 94,
    confidenceScore:  0.91,
    asset: formatAsset(row),
    tokenRecord: token ? {
      address:      token.token_address,
      chain:        token.chain,
      standard:     token.standard,
      totalSupply:  token.total_supply,
      pricePerToken: token.price_per_token,
      holders:      token.holders,
      verified:     !!token.contract_verified,
      mintedAt:     token.minted_at,
    } : null,
    recentActivity: txs.map(t => ({
      type:      t.type,
      txHash:    t.tx_hash,
      amount:    t.amount,
      valueUsd:  t.value_usd,
      timestamp: t.timestamp,
    })),
    valuationSnapshot: {
      current:     details.estimatedValue,
      yield:       details.yield || null,
      lastUpdated: new Date().toISOString(),
      source:      "platform_asset_registry",
    },
  });
});

export default router;
