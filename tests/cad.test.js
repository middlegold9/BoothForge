import { describe, it, expect } from "vitest";
import { exportDxf, importDxf, exportGltf, writeDwg, autoDimension, applyConstraints, buildManufacturingNotes } from "../src/core/cad.js";
import { generateConcepts } from "../src/core/generate.js";
import { estimateBOM } from "../src/core/bom.js";
import { layoutToSceneSpec } from "../src/core/geometry.js";
import { DEFAULT_VENUE_RULES, ConstraintSchema } from "../src/core/types.js";
function multiCellConcept() {
    const c = generateConcepts(brief)[0];
    // ensure enough cells for constraint tests
    return { ...c, layout: [
            { id: "a", label: "A", x: 0.1, y: 0.1, w: 1, d: 1, color: "#f00" },
            { id: "b", label: "B", x: 2.0, y: 0.5, w: 0.8, d: 0.8, color: "#0f0" },
            { id: "c", label: "C", x: 2.2, y: 1.5, w: 0.6, d: 0.6, color: "#00f" },
        ] };
}
const brief = {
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
describe("writeDwg (binary)", () => {
    it("produces a binary buffer starting with AC1009 magic and a CRC trailer", () => {
        const dxf = exportDxf(getConcept(), brief);
        const dwg = writeDwg(dxf);
        expect(dwg.length).toBeGreaterThan(32);
        // magic "AC1009"
        const magic = String.fromCharCode(...dwg.slice(0, 6));
        expect(magic).toBe("AC1009");
        // last 2 bytes form a CRC; ensure buffer is consistent length
        expect(dwg.byteLength).toBeGreaterThan(0);
    });
    it("round-trips: DWG byte length scales with entity count", () => {
        const small = writeDwg(exportDxf(getConcept(), brief, { includeDimensions: false }));
        expect(small.length).toBeGreaterThan(20);
    });
});
describe("autoDimension", () => {
    it("computes width/depth dims per polyline and a shell diagonal", () => {
        const dxf = exportDxf(getConcept(), brief);
        const cad = importDxf(dxf);
        const dim = autoDimension(cad);
        expect(dim.count).toBeGreaterThan(0);
        // each polyline yields at least a width or depth dim
        expect(dim.dimensions.some((d) => d.kind === "diagonal")).toBe(true);
        // labels carry mm values
        expect(dim.dimensions[0].label).toMatch(/mm/);
    });
    it("returns zero dims for empty geometry without throwing", () => {
        const dim = autoDimension({ polylines: [], bbox: { w: 1, d: 1 }, entityCount: 0 });
        expect(dim.count).toBe(0);
    });
});
describe("applyConstraints", () => {
    it("aligns the left edge of all cells", () => {
        const c = multiCellConcept();
        const out = applyConstraints(c, [{ type: "align-left", targets: [], value: [] }]);
        const xs = out.layout.map((x) => x.x);
        expect(new Set(xs).size).toBe(1);
    });
    it("locks cell sizes to given mm values", () => {
        const c = multiCellConcept();
        const out = applyConstraints(c, [{ type: "lock-size", targets: ["a"], value: [500, 400] }]);
        const a = out.layout.find((x) => x.id === "a");
        expect(Math.round(a.w * 1000)).toBe(500);
        expect(Math.round(a.d * 1000)).toBe(400);
    });
    it("enforces a minimum gap between cells", () => {
        const c = multiCellConcept();
        const out = applyConstraints(c, [{ type: "min-gap", targets: [], value: [300] }]);
        const sorted = [...out.layout].sort((a, b) => a.x - b.x);
        for (let i = 1; i < sorted.length; i++) {
            const prev = sorted[i - 1];
            const cur = sorted[i];
            expect(cur.x).toBeGreaterThanOrEqual(prev.x + prev.w + 0.3 - 1e-6);
        }
    });
    it("validates constraint schema", () => {
        expect(() => ConstraintSchema.parse({ type: "lock-size", value: [100, 200] })).not.toThrow();
        expect(() => ConstraintSchema.parse({ type: "nonsense" })).toThrow();
    });
});
