import type { Bom, DesignBrief, DesignConcept } from "./types.js";

const MATERIAL_UNIT_COST: Record<string, number> = {
  "matte white panel": 45,
  "brushed aluminium": 80,
  "tempered glass": 60,
  "gold-foil laminate": 220,
  "velvet acoustic panel": 130,
  "black marble": 300,
  "corrugated steel": 55,
  "raw plywood": 35,
  "cable rigging": 25,
  "recycled cardboard": 20,
  "bamboo laminate": 50,
  "cork board": 30,
  "powder-coated steel": 70,
  "fabric banner": 40,
  "LED lightbox": 150,
};

/**
 * Estimate a bill of materials from a concept.
 * Cost scales with footprint area and chosen materials.
 */
export function estimateBOM(c: DesignConcept, brief: DesignBrief): Bom {
  const area = brief.boothWidthM * brief.boothDepthM;
  const items = [];

  // Structure: panels proportional to perimeter + height.
  const panelCost = 30 + c.heightM * 20;
  items.push({ name: "Modular frame & panels", qty: Math.ceil(area * 1.5), unitCostUsd: panelCost, totalUsd: Math.ceil(area * 1.5) * panelCost });

  // Flooring
  items.push({ name: "Exhibition flooring", qty: Math.ceil(area), unitCostUsd: 18, totalUsd: Math.ceil(area) * 18 });

  // Materials
  for (const m of c.materials) {
    const unit = MATERIAL_UNIT_COST[m] ?? 50;
    items.push({ name: `Material: ${m}`, qty: 1, unitCostUsd: unit * Math.ceil(area), totalUsd: unit * Math.ceil(area) });
  }

  // Lighting + graphics from palette
  items.push({ name: "LED lighting kit", qty: 1, unitCostUsd: 350, totalUsd: 350 });
  items.push({ name: "Brand graphics print", qty: Math.ceil(area / 3), unitCostUsd: 65, totalUsd: Math.ceil(area / 3) * 65 });

  // Labour flat fee
  items.push({ name: "On-site assembly (labour)", qty: 1, unitCostUsd: 800, totalUsd: 800 });

  const totalUsd = items.reduce((s, i) => s + i.totalUsd, 0);
  return {
    items: items.map((i) => ({ ...i })),
    totalUsd,
    withinBudget: totalUsd <= brief.budgetUsd,
  };
}
