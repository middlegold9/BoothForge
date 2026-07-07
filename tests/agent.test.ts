import { describe, it, expect } from "vitest";
import { createLLM } from "../src/agent/llm.js";
import { getTool, callTool } from "../src/agent/tools.js";
import { orchestrate } from "../src/agent/orchestrator.js";
import type { DesignBrief, DesignConcept } from "../src/core/types.js";

const brief: DesignBrief = {
  showName: "Canton Fair",
  boothWidthM: 3,
  boothDepthM: 3,
  budgetUsd: 6000,
  goals: ["leads"],
  style: "modern",
  refs: [],
};

describe("agent/llm", () => {
  it("uses deterministic mock when no key is set", async () => {
    const llm = createLLM(); // no env key
    const r = await llm.complete("generate a concept for a 3x3 booth");
    expect(typeof r).toBe("string");
    expect(r.length).toBeGreaterThan(0);
  });
});

describe("agent/tools", () => {
  it("exposes schema-validated bounded tools", () => {
    const t = getTool("generate_concepts");
    expect(t).toBeDefined();
    expect(t!.inputSchema).toBeDefined();
  });

  it("rejects invalid tool input", async () => {
    await expect(callTool("generate_concepts", { boothWidthM: -1 })).rejects.toThrow();
  });

  it("generate_concepts returns concepts via tool", async () => {
    const out = (await callTool("generate_concepts", brief)) as DesignConcept[];
    expect(Array.isArray(out)).toBe(true);
    expect(out.length).toBeGreaterThan(0);
  });
});

describe("agent/orchestrator", () => {
  it("fulfills an end-to-end brief into a full result", async () => {
    const result = await orchestrate({ text: "3x3m booth at Canton Fair, $6000, modern, goal leads", refs: [] });
    expect(result.brief.showName).toBe("Canton Fair");
    expect(result.concepts.length).toBeGreaterThan(0);
    expect(result.selected!.layout.length).toBeGreaterThan(0);
    expect(result.compliance.length).toBeGreaterThan(0);
    expect(result.bom.totalUsd).toBeGreaterThan(0);
    expect(result.svg).toContain("<svg");
  });
});
