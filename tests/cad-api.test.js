import { describe, it, expect, beforeAll, afterAll } from "vitest";
import app from "../src/server/api.js";
let server;
const BASE = "http://localhost:8798";
beforeAll(async () => {
    await new Promise((r) => {
        server = app.listen(8798, () => r());
    });
});
afterAll(async () => {
    await new Promise((r) => server.close(() => r()));
});
const TEXT = "3x3m booth at Canton Fair, $6000, modern, goal leads";
describe("CAD API (designer delivery)", () => {
    it("POST /api/dxf returns DXF with layers", async () => {
        const res = await fetch(`${BASE}/api/dxf`, {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: JSON.stringify({ text: TEXT }),
        });
        const dxf = await res.text();
        expect(dxf).toContain("0\nEOF");
        expect(dxf).toContain("2\nFURNITURE");
    });
    it("POST /api/import parses an exported DXF back", async () => {
        const dxfRes = await fetch(`${BASE}/api/dxf`, {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: JSON.stringify({ text: TEXT }),
        });
        const dxf = await dxfRes.text();
        const imp = await fetch(`${BASE}/api/import`, {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: JSON.stringify({ dxf }),
        });
        const cad = await imp.json();
        expect(cad.entityCount).toBeGreaterThan(0);
        expect(cad.bbox.w).toBeGreaterThan(0);
    });
    it("POST /api/glb returns glTF 2.0", async () => {
        const res = await fetch(`${BASE}/api/glb`, {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: JSON.stringify({ text: TEXT }),
        });
        const glb = await res.json();
        expect(glb.asset.version).toBe("2.0");
    });
    it("POST /api/pack bundles dxf + bom + notes", async () => {
        const res = await fetch(`${BASE}/api/pack`, {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: JSON.stringify({ text: TEXT }),
        });
        const pack = await res.json();
        expect(pack.dxf).toContain("0\nEOF");
        expect(pack.bom.totalUsd).toBeGreaterThan(0);
        expect(pack.notes).toContain("Manufacturing Pack");
    });
    it("POST /api/dwg returns a binary AC1009 DWG", async () => {
        const res = await fetch(`${BASE}/api/dwg`, {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: JSON.stringify({ text: TEXT }),
        });
        expect(res.status).toBe(200);
        const buf = Buffer.from(await res.arrayBuffer());
        expect(buf.slice(0, 6).toString("latin1")).toBe("AC1009");
    });
    it("POST /api/auto-dimension produces dimensions for an imported DXF", async () => {
        const dxfRes = await fetch(`${BASE}/api/dxf`, {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: JSON.stringify({ text: TEXT }),
        });
        const dxf = await dxfRes.text();
        const dimRes = await fetch(`${BASE}/api/auto-dimension`, {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: JSON.stringify({ dxf }),
        });
        const dim = await dimRes.json();
        expect(dim.count).toBeGreaterThan(0);
        expect(Array.isArray(dim.dimensions)).toBe(true);
    });
    it("POST /api/constraints applies align-left to a concept", async () => {
        const design = await fetch(`${BASE}/api/design`, {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: JSON.stringify({ text: TEXT }),
        });
        const r = await design.json();
        const conRes = await fetch(`${BASE}/api/constraints`, {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: JSON.stringify({ concept: r.selected, constraints: [{ type: "align-left", value: [] }] }),
        });
        const out = await conRes.json();
        expect(out.error).toBeUndefined();
        const xs = out.layout.map((c) => c.x);
        expect(new Set(xs).size).toBe(1);
    });
});
