import { describe, it, expect, beforeAll, afterAll } from "vitest";
import app from "../src/server/api.js";
let server;
const BASE = "http://localhost:8799";
beforeAll(async () => {
    await new Promise((r) => {
        server = app.listen(8799, () => r());
    });
});
afterAll(async () => {
    await new Promise((r) => server.close(() => r()));
});
describe("server API (end-to-end full chain)", () => {
    it("GET /api/health lists bounded tools", async () => {
        const res = await fetch(`${BASE}/api/health`);
        const body = (await res.json());
        expect(body.tools.map((t) => t.name)).toContain("generate_concepts");
    });
    it("POST /api/design returns a full result", async () => {
        const res = await fetch(`${BASE}/api/design`, {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: JSON.stringify({ text: "3x3m booth at Canton Fair, $6000, modern, goal leads" }),
        });
        const body = await res.json();
        expect(body.brief.showName).toBe("Canton Fair");
        expect(body.concepts.length).toBeGreaterThan(0);
        expect(body.compliance.length).toBeGreaterThan(0);
        expect(body.bom.totalUsd).toBeGreaterThan(0);
        expect(body.svg).toContain("<svg");
        expect(body.steps.length).toBeGreaterThan(2);
    });
    it("POST /api/share then GET returns the stored design", async () => {
        const post = await fetch(`${BASE}/api/share`, {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: JSON.stringify({ text: "6x3m booth, $9000, luxury" }),
        });
        const { shareId } = (await post.json());
        const get = await fetch(`${BASE}/api/share/${shareId}`);
        expect(get.status).toBe(200);
        const payload = await get.json();
        expect(payload.bom.totalUsd).toBeGreaterThan(0);
    });
});
