import { parseBrief } from "../core/brief.js";
import { layoutToSvg, layoutToSceneSpec } from "../core/geometry.js";
import { callTool } from "./tools.js";
/**
 * End-to-end orchestration: brief -> concepts -> select -> validate -> BOM -> visuals.
 * This is the single entrypoint an LLM agent (or the UI) uses to fulfill a request.
 */
export async function orchestrate(req) {
    const steps = [];
    const brief = parseBrief(req.text, req.refs ?? []);
    steps.push("parseBrief");
    let concepts = [];
    let selected;
    if (req.conceptId) {
        concepts = (await callTool("generate_concepts", brief));
        selected = concepts.find((c) => c.id === req.conceptId) ?? concepts[0];
        steps.push("reuse concepts (conceptId)");
    }
    else {
        concepts = (await callTool("generate_concepts", brief));
        selected = concepts[0];
        steps.push("generate_concepts");
    }
    if (req.revision) {
        selected = (await callTool("revise_design", { concept: selected, instruction: req.revision }));
        // keep concepts list in sync
        concepts = concepts.map((c) => (c.id === selected.id ? selected : c));
        steps.push(`revise_design: "${req.revision}"`);
    }
    const compliance = (await callTsafe("validate_design", { concept: selected }));
    steps.push("validate_design");
    const bom = (await callTsafe("estimate_bom", { concept: selected, brief }));
    steps.push("estimate_bom");
    const svg = layoutToSvg(selected, brief);
    const sceneSpec = layoutToSceneSpec(selected, brief);
    steps.push("geometry: svg + sceneSpec");
    return { brief, concepts, selected, compliance, bom, svg, sceneSpec, steps };
}
/** Wrapper that surfaces tool errors clearly without leaking internals. */
async function callTsafe(name, input) {
    try {
        return await callTool(name, input);
    }
    catch (e) {
        throw new Error(`Tool ${name} failed: ${e.message}`);
    }
}
