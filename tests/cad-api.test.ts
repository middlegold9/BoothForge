import { describe, it, expect, beforeAll, afterAll } from "vitest";
import app from "../src/server/api.js";
import type { Server } from "http";

let server: Server;
const BASE = "http://localhost:8798";

beforeAll(async () => {
  await new Promise<void>((r) => {
    server = app.listen(8798, () => r());
  });
});
afterAll(async () => {
  await new Promise<void>((r) => server.close(() => r()));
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
});
