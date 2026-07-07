import express from "express";
import { fileURLToPath } from "url";
import path from "path";
import fs from "fs";
import { orchestrate } from "../agent/orchestrator.js";
import { listTools } from "../agent/tools.js";
import type { ProductRef } from "../core/types.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SHARE_FILE = path.join(__dirname, "..", "..", "boothforge-share-data.json");

const app = express();
app.use(express.json({ limit: "5mb" }));

app.get("/api/health", (_req, res) => res.json({ ok: true, tools: listTools() }));

app.post("/api/design", async (req, res) => {
  try {
    const { text, refs, conceptId, revision } = req.body as {
      text: string;
      refs?: ProductRef[];
      conceptId?: string;
      revision?: string;
    };
    if (!text) return res.status(400).json({ error: "text is required" });
    const result = await orchestrate({ text, refs, conceptId, revision });
    res.json(result);
  } catch (e) {
    res.status(500).json({ error: (e as Error).message });
  }
});

// In-memory + file-backed share store (single-file, local-first).
type ShareRecord = { id: string; createdAt: string; payload: unknown };
function readShares(): Record<string, ShareRecord> {
  try {
    return JSON.parse(fs.readFileSync(SHARE_FILE, "utf8"));
  } catch {
    return {};
  }
}
function writeShares(s: Record<string, ShareRecord>) {
  fs.writeFileSync(SHARE_FILE, JSON.stringify(s, null, 2));
}

app.post("/api/share", async (req, res) => {
  try {
    const { text, refs } = req.body as { text: string; refs?: ProductRef[] };
    const result = await orchestrate({ text, refs });
    const id = Math.random().toString(36).slice(2, 10);
    const shares = readShares();
    shares[id] = { id, createdAt: new Date().toISOString(), payload: result };
    writeShares(shares);
    res.json({ shareId: id, url: `/share/${id}` });
  } catch (e) {
    res.status(500).json({ error: (e as Error).message });
  }
});

app.get("/api/share/:id", (req, res) => {
  const shares = readShares();
  const rec = shares[req.params.id];
  if (!rec) return res.status(404).json({ error: "not found" });
  res.json(rec.payload);
});

const PORT = Number(process.env.PORT ?? 8787);
if (process.env.NODE_ENV !== "test") {
  app.listen(PORT, () => console.log(`BoothForge API on http://localhost:${PORT}`));
}

export default app;
