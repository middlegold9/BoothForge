# Spec: BoothForge CAD Workflow — Designer-Grade Delivery

**Branch:** `002-cad-workflow`
**Depends on:** `001-boothforge-studio`
**Status:** Draft (approved)
**Created:** 2026-07-07

## 1. Background & Why (designer reality)

v1 produces an on-screen SVG floor plan and an in-memory 3D scene, but a **real
exhibition designer** cannot hand an SVG to a booth fabricator. The fabrication
shop runs **AutoCAD / 中望 / 浩辰**, expects **DXF/DWG** with proper layers,
dimension annotations, real-world millimetre units, and a bill of materials. They
also often start from an **existing CAD drawing** that must be imported and edited.

This spec closes the gap: BoothForge must speak **CAD natively** — export
manufacturable DXF + GLB, and import DXF for round-trip editing.

## 2. User Stories

- **US-D1 (Designer):** As a designer, I want to export a **DXF** floor plan with
  layered walls / furniture / dimensions / annotations so the fabricator can open
  it directly in AutoCAD or 中望.
- **US-D2 (Designer):** As a designer, I want **dimension lines** (width/depth per
  zone, overall booth size) and a **scale bar / title block** on the DXF.
- **US-D3 (Designer):** As a designer, I want to **import an existing DXF** (e.g. a
  venue's shell layout) so BoothForge can place the concept on top of it.
- **US-D4 (Designer):** As a designer, I want to export a **GLB/glTF** model for
  client 3D preview, AR, or CNC/3D-print quoting.
- **US-D5 (PM/Fabricator):** As a PM, I want a **manufacturing pack**: DXF + BOM +
  dimensioned PDF-like summary so procurement can quote without a designer present.

## 3. Functional Requirements

### FR-C1 DXF Export (US-D1, US-D2)
- FR-C1.1 Export layout as **DXF R12 (ASCII)** — universally compatible.
- FR-C1.2 Use named layers: `WALLS`, `FURNITURE`, `DIMENSIONS`, `ANNOTATIONS`, `SHELL`.
- FR-C1.3 Units in **millimetres**; insert `INSUNITS=4` (mm).
- FR-C1.4 Draw each layout cell as a closed `POLYLINE`/`LWPOLYLINE` on `FURNITURE`.
- FR-C1.5 Draw booth perimeter on `WALLS`; optional imported shell on `SHELL`.
- FR-C1.6 Add `LINE` dimension entities (overall W/D + per-zone) on `DIMENSIONS`.
- FR-C1.7 Add `TEXT` labels per zone on `ANNOTATIONS`.

### FR-C2 DXF Import (US-D3)
- FR-C2.1 Parse a DXF file; extract `LWPOLYLINE`/`POLYLINE` entities (mm).
- FR-C2.2 Return a normalised `ImportedCad` (bounding box + polylines in metres).
- FR-C2.3 Validate geometry (non-empty, finite). Reject malformed input safely.

### FR-C3 glTF / GLB Export (US-D4)
- FR-C3.1 Serialise the scene spec to a **glTF 2.0 JSON** document (boxes + transform).
- FR-C3.2 Provide a `.glb` binary bundling (base64/data-URI for v1 transport).

### FR-C4 Manufacturing Pack (US-D5)
- FR-C4.1 Bundle DXF + BOM + dimension summary into a single downloadable payload.
- FR-C4.2 Generate a human-readable `MANUFACTURING_NOTES` text block.

## 4. Out of Scope (v1 of CAD)
- True DWG binary write (DXF covers the need; DWG libs are heavy).
- Full CAD constraint solver / parametric editing.
- Auto-dimensioning of arbitrary imported geometry (only BoothForge-generated zones).

## 5. Acceptance Criteria
- [ ] `exportDxf(concept, brief)` returns a valid DXF R12 string with the 5 layers.
- [ ] Imported DXF yields a usable `ImportedCad` with finite bounding box.
- [ ] `exportGltf(sceneSpec)` returns parseable glTF 2.0 JSON.
- [ ] API exposes `/api/dx f`, `/api/import`, `/api/glb`, `/api/pack`.
- [ ] Unit tests cover export + import round-trip (no network).
- [ ] No secret / no shell in CAD path; inputs schema-validated.
