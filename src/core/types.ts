import { z } from "zod";

/** A single product reference attached to a brief. */
export const ProductRefSchema = z.object({
  name: z.string(),
  url: z.string().url().optional(),
  category: z.string().optional(),
});
export type ProductRef = z.infer<typeof ProductRefSchema>;

/** Machine-readable brief parsed from free text + references. */
export const DesignBriefSchema = z.object({
  showName: z.string().min(1),
  boothWidthM: z.number().positive(),
  boothDepthM: z.number().positive(),
  budgetUsd: z.number().nonnegative(),
  goals: z.array(z.string()).default([]),
  style: z.string().default("modern"),
  refs: z.array(ProductRefSchema).default([]),
  notes: z.string().optional(),
});
export type DesignBrief = z.infer<typeof DesignBriefSchema>;

/** A generated layout cell (zone) within the booth footprint. */
export const LayoutCellSchema = z.object({
  id: z.string(),
  label: z.string(),
  x: z.number(), // metres from left
  y: z.number(), // metres from front
  w: z.number(),
  d: z.number(),
  color: z.string().optional(),
});
export type LayoutCell = z.infer<typeof LayoutCellSchema>;

/** A design concept returned by the generator. */
export const DesignConceptSchema = z.object({
  id: z.string(),
  name: z.string(),
  mood: z.string(),
  palette: z.array(z.string()),
  materials: z.array(z.string()),
  layout: z.array(LayoutCellSchema),
  heightM: z.number().positive(),
  rationale: z.string(),
});
export type DesignConcept = z.infer<typeof DesignConceptSchema>;

/** Compliance violation against a venue rule. */
export const ViolationSchema = z.object({
  rule: z.string(),
  severity: z.enum(["error", "warning", "info"]),
  message: z.string(),
  fixHint: z.string().optional(),
});
export type Violation = z.infer<typeof ViolationSchema>;

/** A bill-of-materials line item. */
export const BomItemSchema = z.object({
  name: z.string(),
  qty: z.number().positive(),
  unitCostUsd: z.number().nonnegative(),
  totalUsd: z.number().nonnegative(),
});
export type BomItem = z.infer<typeof BomItemSchema>;

export const BomSchema = z.object({
  items: z.array(BomItemSchema),
  totalUsd: z.number().nonnegative(),
  withinBudget: z.boolean(),
});
export type Bom = z.infer<typeof BomSchema>;

/** Configurable venue rules used for validation. */
export const VenueRulesSchema = z.object({
  maxHeightM: z.number().positive().default(4),
  minEgressWidthM: z.number().positive().default(1.2),
  maxFloorLoadKgPerSqm: z.number().positive().default(500),
  allowedMaterials: z.array(z.string()).default([]), // empty = any
});
export type VenueRules = z.infer<typeof VenueRulesSchema>;

export const DEFAULT_VENUE_RULES: VenueRules = {
  maxHeightM: 4,
  minEgressWidthM: 1.2,
  maxFloorLoadKgPerSqm: 500,
  allowedMaterials: [],
};

// ───────────────────────────── CAD ─────────────────────────────

/** Options controlling DXF export. */
export const CadOptionsSchema = z.object({
  units: z.enum(["mm", "m"]).default("mm"),
  includeDimensions: z.boolean().default(true),
  includeAnnotations: z.boolean().default(true),
  titleBlock: z.boolean().default(true),
});
export type CadOptions = z.infer<typeof CadOptionsSchema>;

/** A polyline extracted from an imported DXF, in metres. */
export const ImportedPolylineSchema = z.object({
  layer: z.string(),
  points: z.array(z.object({ x: z.number(), y: z.number() })),
});
export type ImportedPolyline = z.infer<typeof ImportedPolylineSchema>;

/** Normalised result of importing a DXF file. */
export const ImportedCadSchema = z.object({
  polylines: z.array(ImportedPolylineSchema),
  bbox: z.object({ w: z.number().positive(), d: z.number().positive() }),
  entityCount: z.number().int().nonnegative(),
});
export type ImportedCad = z.infer<typeof ImportedCadSchema>;

/** A single automatic dimension annotation produced for imported geometry. */
export const AutoDimensionSchema = z.object({
  layer: z.string(),
  kind: z.enum(["width", "depth", "diagonal"]),
  x1: z.number(),
  y1: z.number(),
  x2: z.number(),
  y2: z.number(),
  lengthMm: z.number().nonnegative(),
  label: z.string(),
});
export type AutoDimension = z.infer<typeof AutoDimensionSchema>;

/** Result of auto-dimensioning an imported CAD shell. */
export const AutoDimensionedSchema = z.object({
  dimensions: z.array(AutoDimensionSchema),
  bbox: z.object({ w: z.number().positive(), d: z.number().positive() }),
  count: z.number().int().nonnegative(),
});
export type AutoDimensioned = z.infer<typeof AutoDimensionedSchema>;

/** A parametric constraint applied to edit/relayout a concept. */
export const ConstraintSchema = z.object({
  type: z.enum(["align-left", "align-front", "equal-spacing", "lock-size", "centre", "min-gap"]),
  // optional target cell id(s); empty = applies to all
  targets: z.array(z.string()).default([]),
  // numeric parameter (mm). Meaning depends on `type`:
  //  lock-size -> [w,h] via value[0],[1]; min-gap -> gap; equal-spacing/centre -> offset
  value: z.array(z.number()).default([]),
});
export type Constraint = z.infer<typeof ConstraintSchema>;

/** glTF 2.0 serialisable scene (subset we emit). */
export const GltfSchema = z.object({
  asset: z.object({ version: z.string(), generator: z.string() }),
  scenes: z.array(z.object({ nodes: z.array(z.number()) })),
  nodes: z.array(z.object({ name: z.string().optional(), mesh: z.number().optional(), translation: z.array(z.number()).optional() })),
  meshes: z.array(z.object({ primitives: z.array(z.object({ attributes: z.object({ POSITION: z.number() }), indices: z.number() })) })),
  buffers: z.array(z.object({ byteLength: z.number(), uri: z.string().optional() })),
  bufferViews: z.array(z.object({ buffer: z.number(), byteOffset: z.number(), byteLength: z.number(), target: z.number().optional() })),
  accessors: z.array(z.object({ bufferView: z.number(), componentType: z.number(), count: z.number(), type: z.string() })),
});
export type Gltf = z.infer<typeof GltfSchema>;

