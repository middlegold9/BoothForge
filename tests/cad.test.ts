import { describe, it, expect } from "vitest";
import { exportDxf, importDxf, exportGltf, buildManufacturingNotes } from "../src/core/cad.js";
import { generateConcepts } from "../src/core/generate.js";
import { estimateBOM } from "../src/core/bom.js";
import { layoutToSceneSpec } from "../src/core/geometry.js";
import { DEFAULT_VENUE_RULES, type DesignBrief } from "../src/core/types.js";

const brief: DesignBrief = {
  showName: "Canton Fair",
  boothWidthM: 3,
  boothDepthM: 3,
  budgetUsd: 6000,
  goals: ["leads"],
  style: "modern",
  refs: [],
};

function getConcept() {
  return generateConcepts(brief)[0];
}

describe("exportDxf", () => {
  it("produces a DXF R12 with the 5 layers and mm units", () => {
    const dxf = exportDxf(getConcept(), brief);
    expect(dxf).toContain("0\nSECTION\n2\nHEADER");
    expect(dxf).toContain("9\n$INSUNITS\n70\n4"); // millimetres
    for (const layer of ["WALLS", "FURNITURE", "DIMENSIONS", "ANNOTATIONS", "SHELL"]) {
      expect(dxf).toContain(`2\n${layer}`); // layer table entry
    }
    expect(dxf).toContain("0\nEOF");
  });

  it("emits LWPOLYLINE entities on FURNITURE for each cell", () => {
    const dxf = exportDxf(getConcept(), brief);
    const furniturePolys = (dxf.match(/8\nFURNITURE/g) || []).length;
    expect(furniturePolys).toBeGreaterThanOrEqual(getConcept().layout.length);
  });

  it("includes dimension lines when enabled", () => {
    const dxf = exportDxf(getConcept(), brief, { includeDimensions: true });
    expect(dxf).toContain("8\nDIMENSIONS");
  });
});

describe("importDxf (round-trip)", () => {
  it("parses an exported DXF back into a finite bbox", () => {
    const dxf = exportDxf(getConcept(), brief);
    const imported = importDxf(dxf);
    expect(imported.entityCount).toBeGreaterThan(0);
    // bbox is in metres; 3m booth -> ~3.0
    expect(Math.abs(imported.bbox.w - 3)).toBeLessThan(0.05);
    expect(Math.abs(imported.bbox.d - 3)).toBeLessThan(0.05);
  });

  it("rejects malformed DXF gracefully", () => {
    expect(() => importDxf("not a dxf at all")).toThrow();
  });
});

describe("exportGltf", () => {
  it("returns a parseable glTF 2.0 object with meshes per cell", () => {
    const spec = layoutToSceneSpec(getConcept(), brief);
    const gltf = exportGltf(spec);
    expect(gltf.asset.version).toBe("2.0");
    expect(gltf.nodes.length).toBe(spec.meshes.length);
    expect(gltf.meshes.length).toBe(spec.meshes.length);
  });
});

describe("buildManufacturingNotes", () => {
  it("summarises dimensions, materials and budget", () => {
    const c = getConcept();
    const bom = estimateBOM(c, brief);
    const notes = buildManufacturingNotes(c, brief, bom, DEFAULT_VENUE_RULES);
    expect(notes).toContain("3000mm");
    expect(notes).toContain("BOM");
  });
});
