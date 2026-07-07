import { describe, it, expect } from "vitest";
import { parseBrief } from "../src/core/brief.js";
import { generateConcepts } from "../src/core/generate.js";
import { validateDesign } from "../src/core/validate.js";
import { estimateBOM } from "../src/core/bom.js";
import { layoutToSvg, layoutToSceneSpec } from "../src/core/geometry.js";
import { DEFAULT_VENUE_RULES } from "../src/core/types.js";
const sampleBrief = {
    showName: "Canton Fair",
    boothWidthM: 3,
    boothDepthM: 3,
    budgetUsd: 5000,
    goals: ["lead generation", "brand awareness"],
    style: "modern minimal",
    refs: [{ name: "Smart Lamp", category: "lighting" }],
};
describe("parseBrief", () => {
    it("parses a structured brief from free text", () => {
        const b = parseBrief("We need a 3x3m booth at Canton Fair, budget $5000, modern style, goal: leads", []);
        expect(b.showName).toBe("Canton Fair");
        expect(b.boothWidthM).toBe(3);
        expect(b.boothDepthM).toBe(3);
        expect(b.budgetUsd).toBe(5000);
        expect(b.goals).toContain("leads");
    });
    it("throws on impossible dimensions", () => {
        expect(() => parseBrief("booth 0x5m", [])).toThrow();
    });
});
describe("generateConcepts", () => {
    it("returns 2-3 concepts covering the footprint", () => {
        const concepts = generateConcepts(sampleBrief);
        expect(concepts.length).toBeGreaterThanOrEqual(2);
        expect(concepts.length).toBeLessThanOrEqual(3);
        for (const c of concepts) {
            const area = c.layout.reduce((s, cell) => s + cell.w * cell.d, 0);
            expect(area).toBeLessThanOrEqual(sampleBrief.boothWidthM * sampleBrief.boothDepthM + 1e-6);
            expect(c.heightM).toBeGreaterThan(0);
        }
    });
});
describe("validateDesign", () => {
    it("flags a booth exceeding max height", () => {
        const [c] = generateConcepts(sampleBrief);
        const tall = { ...c, heightM: 99 };
        const v = validateDesign(tall, { ...DEFAULT_VENUE_RULES, maxHeightM: 4 });
        expect(v.some((x) => x.rule === "maxHeight" && x.severity === "error")).toBe(true);
    });
    it("passes a compliant booth", () => {
        const [c] = generateConcepts(sampleBrief);
        const v = validateDesign(c, DEFAULT_VENUE_RULES);
        expect(v.filter((x) => x.severity === "error").length).toBe(0);
    });
});
describe("estimateBOM", () => {
    it("produces items and a total within/over budget flag", () => {
        const [c] = generateConcepts(sampleBrief);
        const bom = estimateBOM(c, sampleBrief);
        expect(bom.items.length).toBeGreaterThan(0);
        expect(bom.totalUsd).toBeGreaterThan(0);
        expect(bom.withinBudget).toBe(bom.totalUsd <= sampleBrief.budgetUsd);
    });
});
describe("geometry", () => {
    it("renders an SVG floor plan with the correct viewbox", () => {
        const [c] = generateConcepts(sampleBrief);
        const svg = layoutToSvg(c, sampleBrief);
        expect(svg).toContain("<svg");
        expect(svg).toContain(`viewBox="0 0 ${sampleBrief.boothWidthM * 100} ${sampleBrief.boothDepthM * 100}"`);
    });
    it("produces a three.js scene spec with meshes per cell", () => {
        const [c] = generateConcepts(sampleBrief);
        const spec = layoutToSceneSpec(c, sampleBrief);
        expect(spec.meshes.length).toBe(c.layout.length);
        expect(spec.units).toBe("metres");
    });
});
