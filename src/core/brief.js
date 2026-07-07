import { DesignBriefSchema } from "./types.js";
/**
 * Parse a free-text brief into a structured, validated DesignBrief.
 * Heuristic extraction keeps the app runnable without an LLM;
 * the agent layer can override with an LLM-extracted brief.
 */
export function parseBrief(text, refs) {
    const t = text.toLowerCase();
    const dimMatch = t.match(/(\d+(?:\.\d+)?)\s*x\s*(\d+(?:\.\d+)?)\s*m/);
    const w = dimMatch ? parseFloat(dimMatch[1]) : 3;
    const d = dimMatch ? parseFloat(dimMatch[2]) : 3;
    if (w <= 0 || d <= 0)
        throw new Error("Booth dimensions must be positive");
    const budgetMatch = t.match(/\$\s*([\d,]+)/);
    const budget = budgetMatch ? parseInt(budgetMatch[1].replace(/,/g, ""), 10) : 5000;
    const showMatch = text.match(/(?:at|for)\s+([A-Za-z0-9 ]+?)(?:,|\.|$)/i);
    const showName = showMatch ? showMatch[1].trim() : "Untitled Show";
    const goals = [];
    if (t.includes("lead"))
        goals.push("leads");
    if (t.includes("brand"))
        goals.push("brand awareness");
    if (t.includes("demo") || t.includes("product"))
        goals.push("product demo");
    if (goals.length === 0)
        goals.push("general");
    let style = "modern";
    if (t.includes("minimal"))
        style = "modern minimal";
    if (t.includes("luxury") || t.includes("premium"))
        style = "luxury";
    if (t.includes("industrial"))
        style = "industrial";
    if (t.includes("eco") || t.includes("green"))
        style = "eco";
    const brief = DesignBriefSchema.parse({
        showName,
        boothWidthM: w,
        boothDepthM: d,
        budgetUsd: budget,
        goals,
        style,
        refs,
    });
    return brief;
}
