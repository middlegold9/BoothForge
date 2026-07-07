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
