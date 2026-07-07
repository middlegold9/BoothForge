import type { DesignBrief, DesignConcept } from "./types.js";

const SCALE = 100; // px per metre in SVG

/** Render the layout as an SVG floor plan string. */
export function layoutToSvg(c: DesignConcept, brief: DesignBrief): string {
  const W = brief.boothWidthM * SCALE;
  const D = brief.boothDepthM * SCALE;
  const cells = c.layout
    .map((cell) => {
      const x = cell.x * SCALE;
      const y = cell.y * SCALE;
      const w = cell.w * SCALE;
      const h = cell.d * SCALE;
      const fill = cell.color ?? "#3B82F6";
      return `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}" fill-opacity="0.65" stroke="#0F172A" stroke-width="1.5" rx="4"/>` +
        `<text x="${x + 6}" y="${y + 18}" font-size="12" fill="#0F172A" font-family="sans-serif">${cell.label}</text>`;
    })
    .join("\n  ");
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${D}" width="${W}" height="${D}">
  <rect x="0" y="0" width="${W}" height="${D}" fill="#F8FAFC" stroke="#94A3B8" stroke-width="2"/>
  ${cells}
</svg>`;
}

export interface SceneMesh {
  id: string;
  label: string;
  position: [number, number, number];
  size: [number, number, number];
  color: string;
}

export interface SceneSpec {
  units: "metres";
  booth: { width: number; depth: number };
  meshes: SceneMesh[];
}

/** Produce a three.js-ready scene spec (one box per layout cell). */
export function layoutToSceneSpec(c: DesignConcept, brief: DesignBrief): SceneSpec {
  const meshes: SceneMesh[] = c.layout.map((cell) => ({
    id: cell.id,
    label: cell.label,
    position: [cell.x + cell.w / 2 - brief.boothWidthM / 2, c.heightM / 2, cell.y + cell.d / 2 - brief.boothDepthM / 2],
    size: [cell.w, c.heightM, cell.d],
    color: cell.color ?? "#3B82F6",
  }));
  return {
    units: "metres",
    booth: { width: brief.boothWidthM, depth: brief.boothDepthM },
    meshes,
  };
}
