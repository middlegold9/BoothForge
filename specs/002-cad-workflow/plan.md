# Plan: BoothForge CAD Workflow

**For spec:** `002-cad-workflow/spec.md`

## 1. Technical Overview
Add a `core/cad.ts` module (pure, TDD) that handles DXF export/import and glTF
serialisation. Pure string/object manipulation — no native deps, no network, fully
unit-testable. Wire it into the agent tool registry and the Express API, then add
download buttons in the UI.

## 2. DXF R12 Format (why R12 ASCII)
DXF R12 ASCII is the lowest-common-denominator format readable by AutoCAD, 中望,
浩辰, QCAD, LibreCAD, and every CNC/嵌套 software. Structure:
- HEADER section: `INSUNITS` group code 70 = 4 (millimetres).
- TABLES: required minimal `LTYPE`/`LAYER` tables declaring our 5 layers.
- ENTITIES: POLYLINE/LWPOLYLINE, LINE (dims), TEXT.
- EOF.

We generate LWPOLYLINE (group codes 0/8/90/10/20...) for compactness.

## 3. Coordinate System
- Internal layout is metres, origin front-left, +x right, +y back.
- DXF uses mm; multiply by 1000. Keep Y-up convention (no flip needed for plan view).

## 4. Data Additions (types.ts)
```
ImportedCad { polylines: {layer, points:[{x,y}] in metres}[], bbox:{w,d} }
```

## 5. Agent Tools (bounded)
- `export_dxf` (concept, brief, opts) -> string
- `import_dxf` (dxfText) -> ImportedCad
- `export_gltf` (sceneSpec) -> object
These reuse `callTool` validation; no new auth.

## 6. API
- POST `/api/dxf` {conceptId?/text} -> text/plain DXF (download)
- POST `/api/import` {dxf} -> ImportedCad json
- POST `/api/glb` -> glTF json
- POST `/api/pack` -> {dxf, glb, bom, notes}

## 7. Security
- DXF import parser is hand-rolled and bounded (no eval/entity eval); rejects
  non-numeric coordinates. Max entity count guard to prevent abuse.
- All still env-only for LLM; CAD path has no secrets.
