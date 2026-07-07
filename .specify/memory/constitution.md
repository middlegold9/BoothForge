# Constitution — BoothForge

> Governing principles for the BoothForge project. Generated per Spec Kit `/speckit.constitution`.
> These principles are referenced by every subsequent spec, plan, and implementation task.

## 1. Product Vision

BoothForge is an **AI-native, end-to-end** tool that helps foreign-trade / cross-border
e-commerce companies design **exhibition booths, trade-show stands, and overseas
retail storefronts**. The full chain — from a natural-language brief to a printable
3D/CAD-ready deliverable — must live inside one product.

## 2. Core Principles

### 2.1 AI-Native First
- Every primary user action is powered by an LLM agent (brief → design, critique → revise,
  estimate → BOM). AI is the default path, not an add-on.
- Agents must be **spec-compliant and bounded**: they call well-defined tools, never free-form
  shell out to arbitrary commands.

### 2.2 Full-Chain Completeness
The product must cover the entire lifecycle, not a single slice:
1. **Brief intake** (multimodal: text + reference images + product catalog)
2. **Concept generation** (layout + style + material suggestions)
3. **2D/3D visualisation** (interactive canvas / WebGL)
4. **Engineering validation** (booth regulations, fire egress, weight, budget)
5. **Deliverables** (BOM, render, shareable link, export)

A feature is "done" only when it is reachable end-to-end by a real user flow.

### 2.3 Spec-Driven Development (this repo)
- No code before `spec.md` → `plan.md` → `tasks.md` exist and are approved.
- Changes to behavior require updating the spec first.

### 2.4 Test-Driven Development (superpowers)
- RED-GREEN-REFACTOR for all business logic and agent tools.
- Tests are the contract; code without passing tests is not merged.

### 2.5 Security & Safety
- No secrets in source; env-only configuration.
- All agent tool calls are sandboxed and validated (input schema enforced).
- User-uploaded images are scanned/validated before processing.

### 2.6 Performance & UX Consistency
- First meaningful design render < 3s (cached/predictive where possible).
- Consistent design language across all surfaces (token-based theming).

## 3. Tech Decision Governance
- Default stack chosen in `plan.md`; deviation from plan requires a plan update.
- Prefer managed services and typed interfaces; prefer open standards (glTF, SVG, PDF).

## 4. Definition of Done
- Feature passes its `tasks.md` checkpoints.
- Unit + integration tests green.
- End-to-end user flow demonstrable in the running app.
- Code-review (requesting-code-review) cleared.
