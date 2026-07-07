# Tasks: BoothForge CAD Workflow

**For plan:** `002-cad-workflow/plan.md`
**Convention:** `(TDD)` = test before code. `[P]` = parallelizable.

## Phase 1 — Core CAD engine (TDD)
- [ ] T1.1 `(TDD)` `core/cad.ts` — `exportDxf(concept, brief, opts?)`:
      layers WALLS/FURNITURE/DIMENSIONS/ANNOTATIONS/SHELL, mm units, polylines, dims, text.
- [ ] T1.2 `(TDD)` `core/cad.ts` — `importDxf(text)` -> `ImportedCad` (parse LWPOLYLINE/POLYLINE, mm→m, bbox, guard).
- [ ] T1.3 `(TDD)` `core/cad.ts` — `exportGltf(sceneSpec)` -> glTF 2.0 JSON object.
- [ ] T1.4 `(TDD)` `core/cad.ts` — `buildManufacturingNotes(concept, brief, bom)` -> string.

## Phase 2 — Types & Agent tools (TDD)
- [ ] T2.1 `(TDD)` extend `core/types.ts` with `ImportedCad`, `CadOptions`.
- [ ] T2.2 `(TDD)` add `export_dxf`, `import_dxf`, `export_gltf` to `agent/tools.ts`.

## Phase 3 — Server (TDD)
- [ ] T3.1 `(TDD)` `server/api.ts` — `/api/dxf`, `/api/import`, `/api/glb`, `/api/pack`.

## Phase 4 — UI
- [ ] T4.1 `ui/App.tsx` — add CAD toolbar: Download DXF / GLB / Manufacturing Pack; Import DXF.
- [ ] T4.2 `ui/CadPanel.tsx` — show import status + unit/scale info.

## Phase 5 — Verify & Ship
- [ ] T5.1 `(TDD)` round-trip test: exportDxf -> importDxf -> bbox matches.
- [ ] T5.2 `requesting-code-review` self-pass; fix.
- [ ] T5.3 update README CAD section; commit & push to middlegold9/BoothForge (branch 002-cad-workflow).
