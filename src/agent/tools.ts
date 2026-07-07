import { z } from "zod";
import { generateConcepts } from "../core/generate.js";
import { validateDesign } from "../core/validate.js";
import { estimateBOM } from "../core/bom.js";
import { exportDxf, importDxf, exportGltf, writeDwg, autoDimension, applyConstraints } from "../core/cad.js";
import type { SceneSpec } from "../core/geometry.js";
import { DEFAULT_VENUE_RULES, DesignBriefSchema, DesignConceptSchema, VenueRulesSchema, CadOptionsSchema, ConstraintSchema } from "../core/types.js";
import type { DesignBrief, DesignConcept, Violation, Bom, VenueRules, AutoDimensioned, Constraint } from "../core/types.js";

type BriefInput = z.input<typeof DesignBriefSchema>;
type ConceptInput = z.input<typeof DesignConceptSchema>;

/**
 * Bounded agent tool registry. Each tool: pure core fn + zod input schema.
 * The orchestrator and any LLM agent call ONLY through these tools — never
 * free-form code or shell. Inputs are validated before execution.
 */
export interface AgentTool<TIn, TOut> {
  name: string;
  description: string;
  inputSchema: z.ZodType<TIn, any, any>;
  run(input: TIn): Promise<TOut> | TOut;
}

const generateConceptsTool: AgentTool<BriefInput, DesignConcept[]> = {
  name: "generate_concepts",
  description: "Generate 2-3 booth/storefront design concepts from a structured brief.",
  inputSchema: DesignBriefSchema,
  run: (b) => generateConcepts(b as DesignBrief),
};

const validateDesignTool: AgentTool<{ concept: ConceptInput; rules?: Partial<VenueRules> }, Violation[]> = {
  name: "validate_design",
  description: "Validate a design concept against venue rules.",
  inputSchema: z.object({
    concept: DesignConceptSchema,
    rules: VenueRulesSchema.partial().optional(),
  }),
  run: ({ concept, rules }) => validateDesign(concept, { ...DEFAULT_VENUE_RULES, ...rules }),
};

const estimateBomTool: AgentTool<{ concept: ConceptInput; brief: BriefInput }, Bom> = {
  name: "estimate_bom",
  description: "Estimate a bill of materials and budget for a concept.",
  inputSchema: z.object({ concept: DesignConceptSchema, brief: DesignBriefSchema }),
  run: ({ concept, brief }) => estimateBOM(concept as DesignConcept, brief as DesignBrief),
};

const reviseDesignTool: AgentTool<{ concept: DesignConcept; instruction: string }, DesignConcept> = {
  name: "revise_design",
  description: "Apply a natural-language revision to a concept (e.g. 'make it more open', 'use blue').",
  inputSchema: z.object({ concept: DesignConceptSchema, instruction: z.string().min(1) }),
  run: ({ concept, instruction }) => reviseDesign(concept, instruction),
};

const exportDxfTool: AgentTool<{ concept: ConceptInput; brief: BriefInput; options?: Partial<z.input<typeof CadOptionsSchema>> }, string> = {
  name: "export_dxf",
  description: "Export a concept to a fabrication-ready DXF (R12, mm, layered: WALLS/FURNITURE/DIMENSIONS/ANNOTATIONS/SHELL).",
  inputSchema: z.object({ concept: DesignConceptSchema, brief: DesignBriefSchema, options: CadOptionsSchema.partial().optional() }),
  run: ({ concept, brief, options }) => exportDxf(concept as DesignConcept, brief as DesignBrief, options),
};

const importDxfTool: AgentTool<{ dxf: string }, ReturnType<typeof importDxf>> = {
  name: "import_dxf",
  description: "Parse an uploaded DXF file into normalised geometry (metres) for round-trip editing.",
  inputSchema: z.object({ dxf: z.string().min(1) }),
  run: ({ dxf }) => importDxf(dxf),
};

const exportGltfTool: AgentTool<{ sceneSpec?: any }, ReturnType<typeof exportGltf>> = {
  name: "export_gltf",
  description: "Serialise a 3D scene spec to glTF 2.0 (for client preview / AR / CNC).",
  inputSchema: z.object({ sceneSpec: z.any() }),
  run: ({ sceneSpec }) => exportGltf(sceneSpec as SceneSpec),
};

const writeDwgTool: AgentTool<{ concept: ConceptInput; brief: BriefInput; options?: Partial<z.input<typeof CadOptionsSchema>> }, string> = {
  name: "export_dwg",
  description: "Export a concept to a binary DWG R12 (AC1009) file — opens in AutoCAD/BricsCAD/中望/浩辰. Returns base64.",
  inputSchema: z.object({ concept: DesignConceptSchema, brief: DesignBriefSchema, options: CadOptionsSchema.partial().optional() }),
  run: ({ concept, brief, options }) => {
    const dxf = exportDxf(concept as DesignConcept, brief as DesignBrief, options);
    const buf = writeDwg(dxf);
    return Buffer.from(buf).toString("base64");
  },
};

const autoDimensionTool: AgentTool<{ dxf: string }, AutoDimensioned> = {
  name: "auto_dimension",
  description: "Automatically compute dimension annotations for imported DXF geometry (per-polyline W/D + shell diagonal).",
  inputSchema: z.object({ dxf: z.string().min(1) }),
  run: ({ dxf }) => autoDimension(importDxf(dxf)),
};

const applyConstraintsTool: AgentTool<{ concept: ConceptInput; constraints: z.input<typeof ConstraintSchema>[] }, DesignConcept> = {
  name: "apply_constraints",
  description: "Apply parametric constraints to a concept layout (align-left/align-front/equal-spacing/lock-size/centre/min-gap).",
  inputSchema: z.object({ concept: DesignConceptSchema, constraints: z.array(ConstraintSchema) }),
  run: ({ concept, constraints }) => applyConstraints(concept as DesignConcept, constraints as Constraint[]),
};

const TOOLS: Record<string, AgentTool<any, any>> = {
  generate_concepts: generateConceptsTool,
  validate_design: validateDesignTool,
  estimate_bom: estimateBomTool,
  revise_design: reviseDesignTool,
  export_dxf: exportDxfTool,
  import_dxf: importDxfTool,
  export_gltf: exportGltfTool,
  export_dwg: writeDwgTool,
  auto_dimension: autoDimensionTool,
  apply_constraints: applyConstraintsTool,
};

export function getTool(name: string) {
  return TOOLS[name];
}

export function listTools() {
  return Object.values(TOOLS).map((t) => ({ name: t.name, description: t.description }));
}

/** Call a tool by name with validated input. Throws on schema failure. */
export async function callTool(name: string, input: unknown): Promise<unknown> {
  const tool = TOOLS[name];
  if (!tool) throw new Error(`Unknown tool: ${name}`);
  const validated = tool.inputSchema.parse(input);
  return tool.run(validated);
}

/** Apply simple, deterministic revisions for the v1 mock agent. */
function reviseDesign(c: DesignConcept, instruction: string): DesignConcept {
  const i = instruction.toLowerCase();
  let next: DesignConcept = { ...c, layout: c.layout.map((x) => ({ ...x })) };
  if (i.includes("open")) {
    // Remove interior partitions: shrink lounge/storage height feel by widening.
    next.layout = next.layout.map((cell) =>
      /lounge|storage|meeting/i.test(cell.label) ? { ...cell, w: cell.w * 1.1 } : cell,
    );
  }
  if (i.includes("blue") || i.includes("brand")) {
    next.palette = ["#2563EB", "#1E40AF", "#DBEAFE", "#0F172A"];
  }
  if (i.includes("taller") || i.includes("high")) {
    next.heightM = Math.min(c.heightM + 0.6, 5);
  }
  if (i.includes("luxury") || i.includes("premium")) {
    next.materials = ["gold-foil laminate", "velvet acoustic panel", "black marble"];
  }
  next.rationale = `Revised per: "${instruction}".`;
  return next;
}
