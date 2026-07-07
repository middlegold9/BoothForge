import express from "express";
import { fileURLToPath } from "url";
import path from "path";
import fs from "fs";
import { orchestrate } from "../agent/orchestrator.js";
import { listTools } from "../agent/tools.js";
import { exportDxf, importDxf, exportGltf, writeDwg, autoDimension, applyConstraints, buildManufacturingNotes } from "../core/cad.js";
import { z } from "zod";
import { DEFAULT_VENUE_RULES, type ProductRef, ConstraintSchema, DesignConceptSchema } from "../core/types.js";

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

// ─────────────── CAD endpoints (designer-grade delivery) ───────────────

// POST /api/dxf  { text, refs?, conceptId?, options? } -> DXF text (download)
app.post("/api/dxf", async (req, res) => {
  try {
    const { text, refs, conceptId, options } = req.body as {
      text: string;
      refs?: ProductRef[];
      conceptId?: string;
      options?: Record<string, unknown>;
    };
    if (!text) return res.status(400).json({ error: "text is required" });
    const r = await orchestrate({ text, refs, conceptId });
    const dxf = exportDxf(r.selected, r.brief, options);
    res.setHeader("Content-Type", "application/dxf");
    res.setHeader("Content-Disposition", 'attachment; filename="boothforge.dxf"');
    res.send(dxf);
  } catch (e) {
    res.status(500).json({ error: (e as Error).message });
  }
});

// POST /api/import  { dxf } -> ImportedCad json
app.post("/api/import", async (req, res) => {
  try {
    const { dxf } = req.body as { dxf: string };
    if (!dxf) return res.status(400).json({ error: "dxf is required" });
    if (dxf.length > 5_000_000) return res.status(413).json({ error: "DXF too large" });
    res.json(importDxf(dxf));
  } catch (e) {
    res.status(400).json({ error: (e as Error).message });
  }
});

// POST /api/glb  { text, refs?, conceptId? } -> glTF json
app.post("/api/glb", async (req, res) => {
  try {
    const { text, refs, conceptId } = req.body as { text: string; refs?: ProductRef[]; conceptId?: string };
    if (!text) return res.status(400).json({ error: "text is required" });
    const r = await orchestrate({ text, refs, conceptId });
    res.json(exportGltf(r.sceneSpec));
  } catch (e) {
    res.status(500).json({ error: (e as Error).message });
  }
});

// POST /api/pack  { text, refs? } -> { dxf, glb, bom, notes }
app.post("/api/pack", async (req, res) => {
  try {
    const { text, refs } = req.body as { text: string; refs?: ProductRef[] };
    if (!text) return res.status(400).json({ error: "text is required" });
    const r = await orchestrate({ text, refs });
    const notes = buildManufacturingNotes(r.selected, r.brief, r.bom, DEFAULT_VENUE_RULES);
    res.json({
      dxf: exportDxf(r.selected, r.brief),
      glb: exportGltf(r.sceneSpec),
      bom: r.bom,
      notes,
    });
  } catch (e) {
    res.status(500).json({ error: (e as Error).message });
  }
});

// POST /api/dwg  { text, refs?, conceptId?, options? } -> binary DWG download
app.post("/api/dwg", async (req, res) => {
  try {
    const { text, refs, conceptId, options } = req.body as {
      text: string;
      refs?: ProductRef[];
      conceptId?: string;
      options?: Record<string, unknown>;
    };
    if (!text) return res.status(400).json({ error: "text is required" });
    const r = await orchestrate({ text, refs, conceptId });
    const dxf = exportDxf(r.selected, r.brief, options);
    const dwg = writeDwg(dxf);
    res.setHeader("Content-Type", "application/acad");
    res.setHeader("Content-Disposition", 'attachment; filename="boothforge.dwg"');
    res.send(Buffer.from(dwg));
  } catch (e) {
    res.status(500).json({ error: (e as Error).message });
  }
});

// POST /api/auto-dimension  { dxf } -> AutoDimensioned json
app.post("/api/auto-dimension", async (req, res) => {
  try {
    const { dxf } = req.body as { dxf: string };
    if (!dxf) return res.status(400).json({ error: "dxf is required" });
    if (dxf.length > 5_000_000) return res.status(413).json({ error: "DXF too large" });
    res.json(autoDimension(importDxf(dxf)));
  } catch (e) {
    res.status(400).json({ error: (e as Error).message });
  }
});

// POST /api/constraints  { concept, constraints } -> revised DesignConcept
app.post("/api/constraints", async (req, res) => {
  try {
    const { concept, constraints } = req.body as {
      concept: unknown;
      constraints: unknown[];
    };
    if (!concept) return res.status(400).json({ error: "concept is required" });
    const c = DesignConceptSchema.parse(concept);
    const cons = z.array(ConstraintSchema).parse(constraints ?? []);
    res.json(applyConstraints(c, cons));
  } catch (e) {
    res.status(400).json({ error: (e as Error).message });
  }
});

const PORT = Number(process.env.PORT ?? 8787);
if (process.env.NODE_ENV !== "test") {
  app.listen(PORT, () => console.log(`BoothForge API on http://localhost:${PORT}`));
}

export default app;
