/**
 * chat.js — RAG-powered AI chat endpoint
 *
 * Architecture:
 *   1. RetrievalStep  — fetch asset record + token metadata + tx history from SQLite
 *   2. ContextStep    — build a structured grounding object from retrieved data
 *   3. AugmentStep    — inject context into Gemini's system instruction
 *   4. ReasoningStep  — Gemini reasons over grounded context + user message
 *   5. ResponseStep   — return reply + source citations + agent trace
 *
 * This is the pattern that separates an AI system from a chatbot:
 * every answer is traceable back to a structured data source.
 */

import { Router } from "express";
import { GoogleGenerativeAI } from "@google/generative-ai";
import db from "../db.js";

const router = Router();

// ─── RETRIEVAL STEP ───────────────────────────────────────────────────────────
function retrieveAssetContext(assetId) {
  const asset = db.prepare("SELECT * FROM assets WHERE id = ?").get(assetId);
  if (!asset) return null;

  const token = db.prepare("SELECT * FROM tokens WHERE asset_id = ?").get(assetId);
  const transactions = db
    .prepare("SELECT type, amount, value_usd, timestamp FROM transactions WHERE asset_id = ? ORDER BY timestamp DESC LIMIT 5")
    .all(assetId);

  return {
    asset,
    token,
    transactions,
    details: JSON.parse(asset.details || "{}"),
  };
}

// ─── CONTEXT STEP ─────────────────────────────────────────────────────────────
function buildGroundingContext(ctx) {
  const { asset, token, transactions, details } = ctx;

  return {
    assetRegistry: {
      id:          asset.id,
      name:        asset.name,
      type:        asset.type,
      description: asset.description,
      details,
    },
    tokenLedger: token
      ? {
          address:      token.token_address,
          chain:        token.chain,
          standard:     token.standard,
          totalSupply:  token.total_supply,
          pricePerToken: token.price_per_token,
          holders:      token.holders,
          mintedAt:     token.minted_at,
        }
      : null,
    recentActivity: transactions.map(t => ({
      type:      t.type,
      amount:    t.amount,
      value:     t.value_usd,
      timestamp: t.timestamp,
    })),
  };
}

// ─── AUGMENT STEP ─────────────────────────────────────────────────────────────
function buildSystemInstruction(asset, groundingContext) {
  return `${asset.genie_context}

━━━ RETRIEVED ASSET DATA (grounded context — cite this, do not invent) ━━━

Asset Registry Record:
${JSON.stringify(groundingContext.assetRegistry, null, 2)}

Token Ledger:
${JSON.stringify(groundingContext.tokenLedger, null, 2)}

Recent On-Chain Activity:
${JSON.stringify(groundingContext.recentActivity, null, 2)}

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

Rules:
- Answer ONLY from the data above. Do not invent numbers, dates, or names.
- If the user asks about token price, supply, or yield — use the exact figures from the registry.
- Keep responses conversational and under 120 words unless a detailed breakdown is needed.
- Stay in first person as the asset.`;
}

// ─── MAIN ROUTE: POST /api/chat ────────────────────────────────────────────────
router.post("/", async (req, res) => {
  const { assetId, message, history = [] } = req.body;

  if (!assetId || !message) {
    return res.status(400).json({ error: "assetId and message are required." });
  }

  // ── 1. Retrieve ──────────────────────────────────────────────────────────────
  const retrieved = retrieveAssetContext(assetId);
  if (!retrieved) {
    return res.status(404).json({ error: `Asset ${assetId} not found in registry.` });
  }

  // ── 2. Build grounding context ───────────────────────────────────────────────
  const groundingContext = buildGroundingContext(retrieved);

  // ── 3. Augment: inject context into system instruction ───────────────────────
  const systemInstruction = buildSystemInstruction(retrieved.asset, groundingContext);

  // ── 4. Reasoning: call Gemini with grounded context ──────────────────────────
  try {
    const apiKey = process.env.GEMINI_API_KEY || process.env.VITE_GEMINI_API_KEY;
    if (!apiKey) throw new Error("GEMINI_API_KEY not set in environment.");

    const genAI = new GoogleGenerativeAI(apiKey);
    const model = genAI.getGenerativeModel({
      model: "gemini-2.5-flash",
      systemInstruction,
    });

    // Convert stored history to Gemini's expected format
    const geminiHistory = history.map(msg => ({
      role:  msg.role === "assistant" ? "model" : "user",
      parts: [{ text: msg.text }],
    }));

    const chat = model.startChat({ history: geminiHistory });
    const result = await chat.sendMessage(message);
    const reply = result.response.text();

    // ── 5. Response: return reply + metadata ─────────────────────────────────
    const sources = ["asset_registry"];
    if (groundingContext.tokenLedger)    sources.push("token_ledger");
    if (groundingContext.recentActivity.length) sources.push("transaction_ledger");

    return res.json({
      reply,
      sources,
      agentTrace: `RetrievalAgent → fetched asset #${assetId} from registry, token ledger & tx history → ContextBuilder → injected ${sources.length} data sources → Gemini 2.5 Flash → synthesized grounded response`,
      grounded:    true,
      assetId,
      retrievedAt: new Date().toISOString(),
    });

  } catch (err) {
    console.error("[chat] Gemini error:", err.message);
    return res.status(502).json({
      error:   "AI inference failed.",
      detail:  err.message,
      grounded: false,
    });
  }
});

export default router;
