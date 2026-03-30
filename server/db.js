import Database from "better-sqlite3";
import { fileURLToPath } from "url";
import path from "path";
import os from "os";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// Store DB in the system temp dir so SQLite has full write permissions.
// For production (Railway/Render) this resolves to /tmp on the server.
const dbPath = process.env.DB_PATH || path.join(os.tmpdir(), "multi-asset-platform.db");

const db = new Database(dbPath);
db.pragma("journal_mode = MEMORY"); // avoids WAL file permission issues on mounted volumes

// ─── SCHEMA ───────────────────────────────────────────────────────────────────
db.exec(`
  CREATE TABLE IF NOT EXISTS assets (
    id               INTEGER PRIMARY KEY,
    name             TEXT    NOT NULL,
    type             TEXT    NOT NULL,
    color            TEXT,
    emoji            TEXT,
    hologram_image   TEXT,
    world_label      TEXT,
    world_line       TEXT,
    world_stop_id    TEXT,
    world_stop_label TEXT,
    world_position   TEXT,
    world_look_at    TEXT,
    world_view_position TEXT,
    world_teaser     TEXT,
    genie_greeting   TEXT,
    genie_context    TEXT,
    description      TEXT,
    details          TEXT,
    created_at       TEXT DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS tokens (
    id               INTEGER PRIMARY KEY AUTOINCREMENT,
    asset_id         INTEGER NOT NULL REFERENCES assets(id),
    token_address    TEXT    NOT NULL UNIQUE,
    chain            TEXT    NOT NULL DEFAULT 'Polygon (Testnet)',
    standard         TEXT    NOT NULL DEFAULT 'ERC-1155',
    total_supply     INTEGER NOT NULL,
    price_per_token  TEXT,
    minted_at        TEXT    DEFAULT (datetime('now')),
    holders          INTEGER DEFAULT 1,
    contract_verified INTEGER DEFAULT 1
  );

  CREATE TABLE IF NOT EXISTS transactions (
    id            INTEGER PRIMARY KEY AUTOINCREMENT,
    asset_id      INTEGER NOT NULL REFERENCES assets(id),
    token_address TEXT    NOT NULL,
    tx_hash       TEXT    NOT NULL UNIQUE,
    type          TEXT    NOT NULL,
    from_address  TEXT,
    to_address    TEXT,
    amount        INTEGER,
    value_usd     TEXT,
    block_number  INTEGER,
    timestamp     TEXT    DEFAULT (datetime('now'))
  );
`);

export default db;
