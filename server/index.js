import "dotenv/config";
import express from "express";
import cors from "cors";

import assetsRouter from "./routes/assets.js";
import chatRouter   from "./routes/chat.js";

// Auto-seed on startup if the DB is empty
import "./seed.js";

const app  = express();
const PORT = process.env.PORT || 3001;

// ─── MIDDLEWARE ───────────────────────────────────────────────────────────────
app.use(cors());
app.use(express.json());

// ─── ROUTES ───────────────────────────────────────────────────────────────────
app.use("/api/assets", assetsRouter);
app.use("/api/chat",   chatRouter);

// Health check — useful for deployment monitoring (Railway / Render)
app.get("/api/health", (_req, res) => {
  res.json({
    status:    "online",
    service:   "Multi-Asset Tokenization Platform — AI API",
    version:   "1.0.0",
    timestamp: new Date().toISOString(),
  });
});

// ─── START ────────────────────────────────────────────────────────────────────
app.listen(PORT, () => {
  console.log(`\n🚀  Asset AI API  →  http://localhost:${PORT}`);
  console.log(`   /api/health     — server status`);
  console.log(`   /api/assets     — asset registry`);
  console.log(`   /api/assets/:id/twin — digital twin`);
  console.log(`   POST /api/chat  — RAG AI engine\n`);
});
