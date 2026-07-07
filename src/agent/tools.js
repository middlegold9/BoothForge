import { z } from "zod";
import { generateConcepts } from "../core/generate.js";
import { validateDesign } from "../core/validate.js";
import { estimateBOM } from "../core/bom.js";
import { exportDxf, importDxf, exportGltf, writeDwg, autoDimension, applyConstraints } from "../core/cad.js";
import { DEFAULT_VENUE_RULES, DesignBriefSchema, DesignConceptSchema, VenueRulesSchema, CadOptionsSchema, ConstraintSchema } from "../core/types.js";
const generateConceptsTool = {
    name: "generate_concepts",
    description: "Generate 2-3 booth/storefront design concepts from a structured brief.",
    inputSchema: DesignBriefSchema,
    run: (b) => generateConcepts(b),
};
const validateDesignTool = {
    name: "validate_design",
    description: "Validate a design concept against venue rules.",
    inputSchema: z.object({
        concept: DesignConceptSchema,
        rules: VenueRulesSchema.partial().optional(),
    }),
    run: ({ concept, rules }) => validateDesign(concept, { ...DEFAULT_VENUE_RULES, ...rules }),
};
const estimateBomTool = {
    name: "estimate_bom",
    description: "Estimate a bill of materials and budget for a concept.",
    inputSchema: z.object({ concept: DesignConceptSchema, brief: DesignBriefSchema }),
    run: ({ concept, brief }) => estimateBOM(concept, brief),
};
const reviseDesignTool = {
    name: "revise_design",
    description: "Apply a natural-language revision to a concept (e.g. 'make it more open', 'use blue').",
    inputSchema: z.object({ concept: DesignConceptSchema, instruction: z.string().min(1) }),
    run: ({ concept, instruction }) => reviseDesign(concept, instruction),
};
const exportDxfTool = {
    name: "export_dxf",
    description: "Export a concept to a fabrication-ready DXF (R12, mm, layered: WALLS/FURNITURE/DIMENSIONS/ANNOTATIONS/SHELL).",
    inputSchema: z.object({ concept: DesignConceptSchema, brief: DesignBriefSchema, options: CadOptionsSchema.partial().optional() }),
    run: ({ concept, brief, options }) => exportDxf(concept, brief, options),
};
const importDxfTool = {
    name: "import_dxf",
    description: "Parse an uploaded DXF file into normalised geometry (metres) for round-trip editing.",
    inputSchema: z.object({ dxf: z.string().min(1) }),
    run: ({ dxf }) => importDxf(dxf),
};
const exportGltfTool = {
    name: "export_gltf",
    description: "Serialise a 3D scene spec to glTF 2.0 (for client preview / AR / CNC).",
    inputSchema: z.object({ sceneSpec: z.any() }),
    run: ({ sceneSpec }) => exportGltf(sceneSpec),
};
const writeDwgTool = {
    name: "export_dwg",
    description: "Export a concept to a binary DWG R12 (AC1009) file — opens in AutoCAD/BricsCAD/中望/浩辰. Returns base64.",
    inputSchema: z.object({ concept: DesignConceptSchema, brief: DesignBriefSchema, options: CadOptionsSchema.partial().optional() }),
    run: ({ concept, brief, options }) => {
        const dxf = exportDxf(concept, brief, options);
        const buf = writeDwg(dxf);
        return Buffer.from(buf).toString("base64");
    },
};
const autoDimensionTool = {
    name: "auto_dimension",
    description: "Automatically compute dimension annotations for imported DXF geometry (per-polyline W/D + shell diagonal).",
    inputSchema: z.object({ dxf: z.string().min(1) }),
    run: ({ dxf }) => autoDimension(importDxf(dxf)),
};
const applyConstraintsTool = {
    name: "apply_constraints",
    description: "Apply parametric constraints to a concept layout (align-left/align-front/equal-spacing/lock-size/centre/min-gap).",
    inputSchema: z.object({ concept: DesignConceptSchema, constraints: z.array(ConstraintSchema) }),
    run: ({ concept, constraints }) => applyConstraints(concept, constraints),
};
const TOOLS = {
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
export function getTool(name) {
    return TOOLS[name];
}
export function listTools() {
    return Object.values(TOOLS).map((t) => ({ name: t.name, description: t.description }));
}
/** Call a tool by name with validated input. Throws on schema failure. */
export async function callTool(name, input) {
    const tool = TOOLS[name];
    if (!tool)
        throw new Error(`Unknown tool: ${name}`);
    const validated = tool.inputSchema.parse(input);
    return tool.run(validated);
}
/** Apply simple, deterministic revisions for the v1 mock agent. */
function reviseDesign(c, instruction) {
    const i = instruction.toLowerCase();
    let next = { ...c, layout: c.layout.map((x) => ({ ...x })) };
    if (i.includes("open")) {
        // Remove interior partitions: shrink lounge/storage height feel by widening.
        next.layout = next.layout.map((cell) => /lounge|storage|meeting/i.test(cell.label) ? { ...cell, w: cell.w * 1.1 } : cell);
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
