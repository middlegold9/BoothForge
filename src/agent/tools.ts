import { z } from "zod";
import { generateConcepts } from "../core/generate.js";
import { validateDesign } from "../core/validate.js";
import { estimateBOM } from "../core/bom.js";
import { DEFAULT_VENUE_RULES, DesignBriefSchema, DesignConceptSchema, VenueRulesSchema } from "../core/types.js";
import type { DesignBrief, DesignConcept, Violation, Bom, VenueRules } from "../core/types.js";

type BriefInput = z.output<typeof DesignBriefSchema>;
type ConceptInput = z.output<typeof DesignConceptSchema>;

/**
 * Bounded agent tool registry. Each tool: pure core fn + zod input schema.
 * The orchestrator and any LLM agent call ONLY through these tools — never
 * free-form code or shell. Inputs are validated before execution.
 */
export interface AgentTool<TIn, TOut> {
  name: string;
  description: string;
  inputSchema: z.ZodType<TIn>;
  run(input: TIn): Promise<TOut> | TOut;
}

const generateConceptsTool: AgentTool<BriefInput, DesignConcept[]> = {
  name: "generate_concepts",
  description: "Generate 2-3 booth/storefront design concepts from a structured brief.",
  inputSchema: DesignBriefSchema,
  run: (b) => generateConcepts(b),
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
  run: ({ concept, brief }) => estimateBOM(concept, brief),
};

const reviseDesignTool: AgentTool<{ concept: DesignConcept; instruction: string }, DesignConcept> = {
  name: "revise_design",
  description: "Apply a natural-language revision to a concept (e.g. 'make it more open', 'use blue').",
  inputSchema: z.object({ concept: DesignConceptSchema, instruction: z.string().min(1) }),
  run: ({ concept, instruction }) => reviseDesign(concept, instruction),
};

const TOOLS: Record<string, AgentTool<any, any>> = {
  generate_concepts: generateConceptsTool,
  validate_design: validateDesignTool,
  estimate_bom: estimateBomTool,
  revise_design: reviseDesignTool,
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
