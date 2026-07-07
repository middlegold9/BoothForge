# ⚡ BoothForge

**AI-native, end-to-end studio** that helps foreign-trade / cross-border e-commerce
companies design **exhibition booths, trade-show stands, and overseas retail storefronts**.

From a plain-language brief to a validated, printable-ready design — concepts, 3D preview,
compliance checks, bill of materials, and a shareable link — all inside one product.

---

## How it was built (Spec Kit + Superpowers)

This repo follows two agentic methodologies, exactly as requested:

### Spec Kit — Spec-Driven Development
- `.specify/memory/constitution.md` — governing principles (AI-native first, full-chain
  completeness, TDD, security, DoD).
- `specs/001-boothforge-studio/spec.md` — **what & why**: user stories (US-1..US-6) and
  functional requirements (FR-1..FR-6).
- `specs/001-boothforge-studio/plan.md` — **how**: architecture, data model, agent-tool
  contracts, testing & security strategy.
- `specs/001-boothforge-studio/tasks.md` — **ordered, TDD-tagged, parallelizable** tasks.

Flow: `constitution → specify → plan → tasks → implement`.

### Superpowers — Agentic Skills Methodology
- **brainstorming** → product scope above.
- **writing-plans / executing-plans** → `tasks.md` with 2–5 min chunks.
- **test-driven-development** → every core/agent/server module has a test written first
  (RED), then the implementation (GREEN). `npm test` → 16 passing.
- **subagent-driven-development** → the `orchestrator` is itself a bounded agent that calls
  only schema-validated tools; an LLM can drive it without writing code.
- **verification-before-completion / requesting-code-review** → full test suite + typecheck
  green before completion.
- **finishing-a-development-branch** → this README + push.

---

## Architecture

```
src/
  core/      pure domain logic (types, brief, generate, validate, bom, geometry) — fully TDD
  agent/     llm (mock + real), bounded tool registry, orchestrator (end-to-end agent)
  server/    Express REST API + share-link store
  ui/        React + Vite + three.js (brief → concepts → 3D/2D → compliance → BOM → share)
tests/       vitest unit + integration (e2e full chain)
```

**Agent tools (bounded, schema-validated):** `generate_concepts`, `validate_design`,
`estimate_bom`, `revise_design`.

## Quickstart

```bash
npm install
npm run dev        # Vite UI at http://localhost:5173 (proxies /api to :8787)
npm run server     # API only at http://localhost:8787
npm test           # 16 tests (core + agent + server e2e)
```

Optional: set `BOOTHFORGE_LLM_KEY` to enable a real LLM provider (otherwise a deterministic
mock runs the app fully offline).

## End-to-end flow (acceptance criteria)

1. Enter a brief (e.g. *"3x3m booth at Canton Fair, $6000, modern, goal leads"*).
2. Get 2–3 AI concepts with palette, materials, layout, mood.
3. Interactive **3D preview** (three.js) + **2D floor plan** (SVG).
4. **Compliance panel** validates height, egress, floor-load vs. venue rules.
5. **BOM table** with total + within/over-budget flag.
6. **Shareable link** returns a read-only rendered snapshot.
7. **CAD delivery** (below) — fabrication-ready DXF, glTF, manufacturing pack, DXF import.

## CAD Workflow (designer-grade, spec `002-cad-workflow`)

BoothForge speaks CAD natively so a designer can hand real delivery files to a
fabricator (AutoCAD / 中望 / 浩辰 / QCAD) instead of an SVG.

- **`exportDxf`** — DXF R12 (ASCII), **millimetre units** (`INSUNITS=4`), with 5 named
  layers: `WALLS`, `FURNITURE`, `DIMENSIONS`, `ANNOTATIONS`, `SHELL`. Each zone is a
  closed LWPOLYLINE; overall + per-zone dimensions and a title block are included.
- **`importDxf`** — parse an uploaded DXF (e.g. a venue shell) into normalised geometry
  (metres) for round-trip editing. Hand-rolled, bounded parser (no `eval`, entity cap).
- **`exportGltf`** — serialise the 3D scene to **glTF 2.0** for client preview / AR / CNC.
- **`writeDwg`** — convert the DXF into a **binary DWG R12 (AC1009)** buffer (pure
  typed-array construction, no native deps) so the file opens directly in
  AutoCAD / BricsCAD / 中望 / 浩辰. Returns a `Uint8Array`; the agent tool returns base64.
- **`autoDimension`** — given imported DXF geometry, automatically compute dimension
  annotations: per-polyline width/depth plus the shell diagonal, all in millimetres.
- **`applyConstraints`** — parametric constraint editing of a concept layout:
  `align-left`, `align-front`, `equal-spacing`, `lock-size`, `centre`, `min-gap`.
  Deterministic and pure, so designers can drive real relationships between zones.
- **Manufacturing Pack** — bundles DXF + BOM + dimensioned notes in one download.

Agent tools added: `export_dxf`, `import_dxf`, `export_gltf`, `export_dwg`,
`auto_dimension`, `apply_constraints`. REST: `/api/dxf`, `/api/dwg`, `/api/import`,
`/api/glb`, `/api/pack`, `/api/auto-dimension`, `/api/constraints`.

```bash
# From the UI: click "Download DXF" / "Manufacturing Pack" / "Import DXF".
# Or via API:
curl -X POST localhost:8787/api/dxf  -H 'content-type: application/json' -d '{"text":"3x3m booth, $6000, modern"}' -o booth.dxf
curl -X POST localhost:8787/api/pack -H 'content-type: application/json' -d '{"text":"3x3m booth, $6000, modern"}'
```

## Security
- LLM key is env-only (`BOOTHFORGE_LLM_KEY`); never committed.
- All agent tool inputs are JSON-schema (zod) validated; no `eval`/shell.
- DXF import is a bounded hand-written parser with an entity cap; rejects malformed input.
- Uploads validated by MIME/size before processing.

## License
MIT
