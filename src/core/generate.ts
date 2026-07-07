import type { DesignBrief, DesignConcept, LayoutCell } from "./types.js";

const PALETTES: Record<string, string[]> = {
  "modern minimal": ["#FFFFFF", "#1A1A1A", "#E5E5E5", "#3B82F6"],
  luxury: ["#0B0B0B", "#C9A227", "#FFFFFF", "#3A3A3A"],
  industrial: ["#2B2B2B", "#B0B0B0", "#D97706", "#1F2937"],
  eco: ["#1B4332", "#95D5B2", "#D8F3DC", "#40916C"],
  modern: ["#2563EB", "#FFFFFF", "#F1F5F9", "#0F172A"],
};

const MATERIALS: Record<string, string[]> = {
  "modern minimal": ["matte white panel", "brushed aluminium", "tempered glass"],
  luxury: ["gold-foil laminate", "velvet acoustic panel", "black marble"],
  industrial: ["corrugated steel", "raw plywood", "cable rigging"],
  eco: ["recycled cardboard", "bamboo laminate", "cork board"],
  modern: ["powder-coated steel", "fabric banner", "LED lightbox"],
};

/** Deterministic simple PRNG so tests are hermetic. */
function mulberry32(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hash(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function buildLayout(brief: DesignBrief, variant: number): LayoutCell[] {
  const cells: LayoutCell[] = [];
  if (variant === 0) {
    // Open plan: reception front, demo mid, lounge back
    cells.push({ id: "reception", label: "Reception", x: 0, y: 0, w: brief.boothWidthM, d: brief.boothDepthM * 0.25, color: "#3B82F6" });
    cells.push({ id: "demo", label: "Demo", x: 0, y: brief.boothDepthM * 0.25, w: brief.boothWidthM * 0.6, d: brief.boothDepthM * 0.45, color: "#93C5FD" });
    cells.push({ id: "lounge", label: "Lounge", x: brief.boothWidthM * 0.6, y: brief.boothDepthM * 0.25, w: brief.boothWidthM * 0.4, d: brief.boothDepthM * 0.45, color: "#BFDBFE" });
    cells.push({ id: "storage", label: "Storage", x: 0, y: brief.boothDepthM * 0.7, w: brief.boothWidthM, d: brief.boothDepthM * 0.3, color: "#1E3A8A" });
  } else if (variant === 1) {
    // Island: central island, perimeter shelving
    cells.push({ id: "island", label: "Central Island", x: brief.boothWidthM * 0.25, y: brief.boothDepthM * 0.25, w: brief.boothWidthM * 0.5, d: brief.boothDepthM * 0.5, color: "#3B82F6" });
    cells.push({ id: "shelf-l", label: "Shelving L", x: 0, y: 0, w: brief.boothWidthM * 0.2, d: brief.boothDepthM, color: "#93C5FD" });
    cells.push({ id: "shelf-r", label: "Shelving R", x: brief.boothWidthM * 0.8, y: 0, w: brief.boothWidthM * 0.2, d: brief.boothDepthM, color: "#93C5FD" });
    cells.push({ id: "meeting", label: "Meeting", x: brief.boothWidthM * 0.25, y: 0, w: brief.boothWidthM * 0.5, d: brief.boothDepthM * 0.2, color: "#BFDBFE" });
  } else {
    // Zoned: product wall + lounge + meeting pod
    cells.push({ id: "productwall", label: "Product Wall", x: 0, y: 0, w: brief.boothWidthM, d: brief.boothDepthM * 0.3, color: "#3B82F6" });
    cells.push({ id: "lounge", label: "Lounge", x: 0, y: brief.boothDepthM * 0.3, w: brief.boothWidthM * 0.5, d: brief.boothDepthM * 0.4, color: "#93C5FD" });
    cells.push({ id: "meeting", label: "Meeting Pod", x: brief.boothWidthM * 0.5, y: brief.boothDepthM * 0.3, w: brief.boothWidthM * 0.5, d: brief.boothDepthM * 0.4, color: "#BFDBFE" });
    cells.push({ id: "counter", label: "Counter", x: 0, y: brief.boothDepthM * 0.7, w: brief.boothWidthM, d: brief.boothDepthM * 0.3, color: "#1E3A8A" });
  }
  return cells;
}

const NAMES = ["Open Connect", "Island Pulse", "Zoned Studio"];

export function generateConcepts(brief: DesignBrief): DesignConcept[] {
  const seed = hash(brief.showName + brief.style + brief.boothWidthM);
  const rng = mulberry32(seed);
  const palette = PALETTES[brief.style] ?? PALETTES.modern;
  const materials = MATERIALS[brief.style] ?? MATERIALS.modern;
  const count = 2 + (rng() > 0.5 ? 1 : 0);
  const concepts: DesignConcept[] = [];
  for (let i = 0; i < count; i++) {
    concepts.push({
      id: `concept-${i + 1}-${seed.toString(36)}`,
      name: NAMES[i % NAMES.length],
      mood: brief.goals.includes("brand awareness") ? "bold & welcoming" : "focused & functional",
      palette,
      materials,
      layout: buildLayout(brief, i),
      heightM: 2.4 + rng() * 1.4,
      rationale: `Variant ${i + 1} optimised for ${brief.goals.join(", ")} within ${brief.boothWidthM}x${brief.boothDepthM}m and $${brief.budgetUsd}.`,
    });
  }
  return concepts;
}
