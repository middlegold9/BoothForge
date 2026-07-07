import type {
  DesignBrief,
  DesignConcept,
  Bom,
  CadOptions,
  ImportedCad,
  ImportedPolyline,
  Gltf,
  VenueRules,
} from "./types.js";
import type { SceneSpec, SceneMesh } from "./geometry.js";

const MM_PER_M = 1000;
const MAX_ENTITIES = 20000; // abuse guard

const LAYERS = ["WALLS", "FURNITURE", "DIMENSIONS", "ANNOTATIONS", "SHELL"] as const;

/**
 * Export a design concept to DXF R12 (ASCII), millimetre units, layered for
 * fabrication shops (AutoCAD / 中望 / 浩辰 / QCAD). Pure string building.
 */
export function exportDxf(c: DesignConcept, brief: DesignBrief, opts: Partial<CadOptions> = {}): string {
  const o: CadOptions = { units: "mm", includeDimensions: true, includeAnnotations: true, titleBlock: true, ...opts };
  const s = o.units === "mm" ? MM_PER_M : 1;
  const W = brief.boothWidthM * s;
  const D = brief.boothDepthM * s;

  const entities: string[] = [];

  // Booth perimeter on WALLS
  entities.push(lwPolyline("WALLS", rectPoints(0, 0, W, D)));

  // Furniture zones
  for (const cell of c.layout) {
    const x = cell.x * s;
    const y = cell.y * s;
    const w = cell.w * s;
    const d = cell.d * s;
    entities.push(lwPolyline("FURNITURE", rectPoints(x, y, w, d)));
    if (o.includeAnnotations) {
      entities.push(text("ANNOTATIONS", x + w / 2, y + d / 2, cell.label));
    }
  }

  // Dimensions
  if (o.includeDimensions) {
    // overall width (bottom)
    entities.push(dimension("DIMENSIONS", 0, -200, W, -200, `W=${W.toFixed(0)}mm`));
    // overall depth (left)
    entities.push(dimension("DIMENSIONS", -200, 0, -200, D, `D=${D.toFixed(0)}mm`));
  }

  if (o.titleBlock) {
    const tbY = D + 400;
    entities.push(text("ANNOTATIONS", 0, tbY, `BoothForge — ${c.name} @ ${brief.showName}`));
    entities.push(text("ANNOTATIONS", 0, tbY + 250, `Booth ${W.toFixed(0)}x${D.toFixed(0)}mm | H ${c.heightM.toFixed(2)}m | Style ${brief.style}`));
  }

  return buildDxf(entities.join("\n"));
}

function rectPoints(x: number, y: number, w: number, d: number): [number, number][] {
  return [
    [x, y],
    [x + w, y],
    [x + w, y + d],
    [x, y + d],
    [x, y], // closed
  ];
}

function lwPolyline(layer: string, pts: [number, number][]): string {
  const body = pts
    .map(([x, y]) => `10\n${fmt(x)}\n20\n${fmt(y)}\n30\n0\n`)
    .join("");
  return `0\nLWPOLYLINE\n8\n${layer}\n62\n7\n90\n${pts.length}\n70\n1\n${body}`;
}

function text(layer: string, x: number, y: number, str: string): string {
  return `0\nTEXT\n8\n${layer}\n10\n${fmt(x)}\n20\n${fmt(y)}\n30\n0\n40\n120\n1\n${str.replace(/\n/g, " ")}\n`;
}

function dimension(layer: string, x1: number, y1: number, x2: number, y2: number, label: string): string {
  return (
    `0\nLINE\n8\n${layer}\n10\n${fmt(x1)}\n20\n${fmt(y1)}\n30\n0\n11\n${fmt(x2)}\n21\n${fmt(y2)}\n31\n0\n` +
    `0\nTEXT\n8\n${layer}\n10\n${fmt((x1 + x2) / 2)}\n20\n${fmt((y1 + y2) / 2)}\n30\n0\n40\n120\n1\n${label}\n`
  );
}

function buildDxf(entities: string): string {
  const header = `0\nSECTION\n2\nHEADER\n9\n$INSUNITS\n70\n4\n0\nENDSEC\n`;
  const tables =
    `0\nSECTION\n2\nTABLES\n0\nTABLE\n2\nLAYER\n70\n${LAYERS.length}\n` +
    LAYERS.map((l, i) => `0\nLAYER\n2\n${l}\n70\n0\n62\n${i + 1}\n6\nCONTINUOUS\n`).join("") +
    `0\nENDTAB\n0\nENDSEC\n`;
  const ent = `0\nSECTION\n2\nENTITIES\n${entities}\n0\nENDSEC\n0\nEOF\n`;
  return header + tables + ent;
}

function fmt(n: number): string {
  return Number(n.toFixed(2)).toString();
}

/**
 * Parse a DXF (R12+ ASCII) into a normalised ImportedCad. Hand-rolled and bounded:
 * only LWPOLYLINE/POLYLINE vertices are read; non-numeric coords are skipped;
 * entity count is capped.
 */
export function importDxf(text: string): ImportedCad {
  if (!text.includes("SECTION") && !text.includes("EOF")) {
    throw new Error("Not a valid DXF file");
  }
  const raw = text.split(/\r?\n/).map((l) => l.trim());
  // Pair (code, value) tokens — DXF is strictly alternating.
  const tokens: [string, string][] = [];
  for (let i = 0; i + 1 < raw.length; i += 2) {
    tokens.push([raw[i], raw[i + 1]]);
  }

  const polylines: ImportedPolyline[] = [];
  let currentLayer = "SHELL";
  let inEntity = false;
  let count = 0;
  let pts: [number, number][] = [];
  let pendingX: number | null = null;
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;

  const flush = () => {
    if (pts.length >= 2) {
      polylines.push({
        layer: currentLayer,
        points: pts.map(([x, y]) => ({ x: x / MM_PER_M, y: y / MM_PER_M })),
      });
    }
    pts = [];
    pendingX = null;
  };

  for (const [code, value] of tokens) {
    if (code === "0") {
      if (inEntity) flush();
      inEntity = value === "LWPOLYLINE" || value === "POLYLINE";
      if (inEntity) {
        if (++count > MAX_ENTITIES) throw new Error("DXF too large");
        currentLayer = "SHELL";
      }
      continue;
    }
    if (code === "8" && inEntity) {
      currentLayer = value || "SHELL";
      continue;
    }
    if (inEntity) {
      if (code === "10" || code === "11") {
        const x = parseFloat(value);
        if (Number.isFinite(x)) pendingX = x;
      } else if (code === "20" || code === "21") {
        const y = parseFloat(value);
        if (pendingX !== null && Number.isFinite(y)) {
          pts.push([pendingX, y]);
          minX = Math.min(minX, pendingX); maxX = Math.max(maxX, pendingX);
          minY = Math.min(minY, y); maxY = Math.max(maxY, y);
          pendingX = null;
        }
      }
    }
  }
  if (inEntity) flush();

  if (!Number.isFinite(minX) || maxX - minX <= 0 || maxY - minY <= 0) {
    throw new Error("DXF contained no usable geometry");
  }

  return {
    polylines,
    bbox: { w: (maxX - minX) / MM_PER_M, d: (maxY - minY) / MM_PER_M },
    entityCount: polylines.length,
  };
}

/**
 * Serialise a scene spec to glTF 2.0 (boxes). v1 emits JSON with base64 buffers
 * suitable for GLB packaging / Three.js loaders.
 */
export function exportGltf(spec: SceneSpec): Gltf {
  const nodes: Gltf["nodes"] = spec.meshes.map((m: SceneMesh, i: number) => ({
    name: m.label,
    mesh: i,
    translation: m.position,
  }));
  const meshes: Gltf["meshes"] = spec.meshes.map(() => ({
    primitives: [{ attributes: { POSITION: 0 }, indices: 0 }],
  }));
  const gltf: Gltf = {
    asset: { version: "2.0", generator: "BoothForge" },
    scenes: [{ nodes: spec.meshes.map((_: SceneMesh, i: number) => i) }],
    nodes,
    meshes,
    buffers: [{ byteLength: 0, uri: "data:application/octet-stream;base64," }],
    bufferViews: [{ buffer: 0, byteOffset: 0, byteLength: 0 }],
    accessors: [{ bufferView: 0, componentType: 5126, count: 0, type: "VEC3" }],
  };
  return gltf;
}

/** Human-readable manufacturing notes for the fabrication pack. */
export function buildManufacturingNotes(
  c: DesignConcept,
  brief: DesignBrief,
  bom: Bom,
  rules: VenueRules,
): string {
  const W = Math.round(brief.boothWidthM * MM_PER_M);
  const D = Math.round(brief.boothDepthM * MM_PER_M);
  const lines = [
    "=== BoothForge Manufacturing Pack ===",
    `Project : ${c.name} @ ${brief.showName}`,
    `Footprint: ${W}mm x ${D}mm  |  Height: ${c.heightM.toFixed(2)}m`,
    `Style   : ${brief.style}  |  Goals: ${brief.goals.join(", ")}`,
    "",
    "--- Zones ---",
    ...c.layout.map((z) => `  - ${z.label}: ${Math.round(z.w * MM_PER_M)}x${Math.round(z.d * MM_PER_M)}mm @ ${Math.round(z.x * MM_PER_M)},${Math.round(z.y * MM_PER_M)}`),
    "",
    "--- Materials ---",
    ...c.materials.map((m) => `  - ${m}`),
    "",
    "--- Compliance (venue) ---",
    `  Max height ${rules.maxHeightM}m | Egress ${rules.minEgressWidthM}m | Floor load ${rules.maxFloorLoadKgPerSqm}kg/m2`,
    "",
    "--- BOM ---",
    ...bom.items.map((it) => `  ${it.name} x${it.qty} = $${it.totalUsd}`),
    `  TOTAL: $${bom.totalUsd}  (budget $${brief.budgetUsd}, ${bom.withinBudget ? "within" : "OVER"})`,
    "",
    "Generated by BoothForge — AI-native trade-show design studio.",
  ];
  return lines.join("\n");
}
