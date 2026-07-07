# Spec: BoothForge — AI-Native Trade-Show & Storefront Design Studio

**Branch:** `001-boothforge-studio`
**Status:** Draft (approved)
**Author:** middlegold9
**Created:** 2026-07-07

## 1. Background & Why

Foreign-trade and cross-border e-commerce companies spend weeks and thousands of dollars
briefing design agencies for trade-show booths and overseas storefronts. The process is slow,
opaque, and disconnected from the company's own product catalog and brand guidelines.

**BoothForge** collapses that pipeline into a single AI-native studio: a merchant describes
their goals in natural language (optionally with reference images and product links), and the
system produces a validated, printable-ready booth/storefront design — complete with 3D
preview, compliance checks, and a bill of materials.

## 2. User Stories

- **US-1 (Merchant):** As a foreign-trade merchant, I want to describe my booth needs in plain
  language so that I get a first design concept without hiring a designer.
- **US-2 (Designer):** As an in-house designer, I want to upload brand assets and product
  catalog so that the AI respects our visual identity.
- **US-3 (Ops/Compliance):** As an ops lead, I want automated compliance checks (fire egress,
  height limits, weight) so that my booth passes venue rules.
- **US-4 (Procurement):** As a procurement manager, I want an auto-generated BOM and budget
  estimate so that I can source materials quickly.
- **US-5 (Sales):** As a sales rep, I want a shareable link + render so that I can show
  prospects before the show.
- **US-6 (Reviewer):** As a reviewer, I want to iterate ("make it more open", "use blue") via
  chat so that the design converges fast.

## 3. Functional Requirements

### FR-1 Brief Intake
- FR-1.1 Accept a free-text brief (show name, booth size, budget, goals, style).
- FR-1.2 Accept reference images (upload) and product-catalog URLs.
- FR-1.3 Parse and structure the brief into a machine-readable `DesignBrief` object.

### FR-2 Concept Generation (AI)
- FR-2.1 Generate 2–3 concept variants (layout, palette, materials, mood) from the brief.
- FR-2.2 Each concept returns a structured `DesignConcept` (not just prose).

### FR-3 Visualisation
- FR-3.1 Render an interactive 2D floor-plan (canvas/SVG).
- FR-3.2 Render an interactive 3D preview (WebGL / three.js) from the concept.

### FR-4 Engineering Validation
- FR-4.1 Validate booth against configurable venue rules (max height, egress width, weight/floor-load).
- FR-4.2 Surface violations with remediation hints.

### FR-5 Deliverables
- FR-5.1 Generate a Bill of Materials (item, qty, est. cost).
- FR-5.2 Generate a shareable read-only link with a rendered snapshot.
- FR-5.3 Export concept as structured JSON / glTF.

### FR-6 Agent Tooling
- FR-6.1 Expose design operations as bounded, schema-validated agent tools (`generate_concepts`,
  `validate_design`, `estimate_bom`, `revise_design`).
- FR-6.2 An orchestrator agent coordinates tools to fulfill a user request end-to-end.

## 4. Out of Scope (v1)
- Real manufacturing / fulfillment integration.
- Multi-tenant SSO (single-user local-first for v1).
- AR on-device preview.

## 5. Acceptance Criteria
- [ ] A user can go from empty state → brief → 3 concepts → 3D preview → compliance report →
      BOM → shareable link, entirely within the app.
- [ ] All agent tools have input schemas and unit tests.
- [ ] At least one full happy-path e2e test passes.
- [ ] No secret is committed; LLM key is env-only.
