# Plan: BoothForge Studio

**For spec:** `001-boothforge-studio/spec.md`
**Status:** Approved

## 1. Technical Overview

A **local-first, single-process web app** (Node + TypeScript) with a clear split:

- **Core engine** (pure TS, fully unit-tested, no UI deps): design domain models,
  AI orchestration, validation rules, BOM estimation, agent tool registry.
- **Agent layer** (LLM-backed, sandboxable): wraps the core engine behind
  schema-validated tools. Falls back to a deterministic mock when no API key is set,
  so the app runs offline and tests are hermetic.
- **Web UI** (React + Vite + three.js): brief intake, concept gallery, 2D/3D preview,
  compliance panel, BOM table, share link.

**Why this stack:** TypeScript everywhere removes a boundary; Vite gives instant dev;
three.js is the open-standard WebGL lib; the core/agent/UI split lets us TDD the engine
without a browser and keeps agent tools pure + testable.

## 2. Architecture

```
BoothForge/
├── src/
│   ├── core/                 # pure domain logic (no IO)
│   │   ├── types.ts          # DesignBrief, DesignConcept, BOM, Violation...
│   │   ├── brief.ts          # parseBrief(text, refs) -> DesignBrief
│   │   ├── generate.ts       # generateConcepts(brief) -> DesignConcept[]
│   │   ├── validate.ts       # validateDesign(concept, rules) -> Violation[]
│   │   ├── bom.ts            # estimateBOM(concept) -> BOM
│   │   └── geometry.ts       # floorplan -> SVG / three scene spec
│   ├── agent/
│   │   ├── tools.ts          # registry of bounded tools (schemas)
│   │   ├── orchestrator.ts   # fulfillRequest(brief/msg) -> steps
│   │   └── llm.ts            # LLM client + deterministic mock
│   ├── server/
│   │   ├── api.ts            # REST: /api/brief /api/concepts /api/validate ...
│   │   └── share.ts          # share-link store (in-memory + file)
│   └── ui/                   # React app
│       ├── App.tsx
│       ├── BriefForm.tsx
│       ├── ConceptGallery.tsx
│       ├── Preview3D.tsx     # three.js
│       ├── CompliancePanel.tsx
│       └── BomTable.tsx
├── tests/                    # unit + integration (vitest)
├── .specify/ , specs/        # spec-kit artifacts
└── package.json
```

## 3. Data Model (summary)

- `DesignBrief`: `{ showName, boothWidthM, boothDepthM, budgetUsd, goals[], style, refs[] }`
- `DesignConcept`: `{ id, name, palette[], materials[], layout(cells), mood, rationale }`
- `Violation`: `{ rule, severity, message, fixHint }`
- `BOMItem`: `{ name, qty, unitCostUsd, totalUsd }`

## 4. Agent Tools (bounded, schema-validated)

| Tool | Input | Output |
|------|-------|--------|
| `generate_concepts` | DesignBrief | DesignConcept[] |
| `validate_design` | DesignConcept + rules | Violation[] |
| `estimate_bom` | DesignConcept | BOM |
| `revise_design` | DesignConcept + instruction | DesignConcept |

Each tool is a pure function in `core/` wrapped by a schema validator in `agent/tools.ts`.

## 5. Testing Strategy (TDD)

- Core logic: vitest unit tests, written **before** implementation (RED first).
- Agent: test against the deterministic mock LLM (no network in CI).
- UI: at least one happy-path integration test (Playwright optional; v1 uses a
  programmatic e2e through the API + a DOM smoke test).

## 6. Security

- LLM key via `process.env.BOOTHFORGE_LLM_KEY` only; never in source.
- Uploaded images validated by MIME/size before any processing.
- Agent tools enforce JSON-schema input; no `eval`/shell.

## 7. Deliverables to GitHub (middlegold9)

- This repo, runnable via `npm install && npm run dev`.
- README with quickstart, architecture, and how the spec-kit/superpowers flow was used.
