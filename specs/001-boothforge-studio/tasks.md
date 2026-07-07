# Tasks: BoothForge Studio

**For plan:** `001-boothforge-studio/plan.md`
**Convention:** `[P]` = parallelizable, `(TDD)` = write test before code.

## Phase 0 — Project scaffold
- [ ] T0.1 Create `package.json`, tsconfig, vite config, vitest config. `[P]`
- [ ] T0.2 Create `.gitignore`, `README.md`, `LICENSE`. `[P]`

## Phase 1 — Core domain (TDD-first)
- [ ] T1.1 `(TDD)` `core/types.ts` — domain types + JSON schemas.
- [ ] T1.2 `(TDD)` `core/brief.ts` — `parseBrief`. Covers US-1, FR-1.
- [ ] T1.3 `(TDD)` `core/generate.ts` — `generateConcepts` (deterministic + LLM path). FR-2.
- [ ] T1.4 `(TDD)` `core/validate.ts` — `validateDesign` venue rules. FR-4.
- [ ] T1.5 `(TDD)` `core/bom.ts` — `estimateBOM`. FR-5.1.
- [ ] T1.6 `(TDD)` `core/geometry.ts` — layout → SVG + three scene spec. FR-3.

## Phase 2 — Agent layer (TDD-first)
- [ ] T2.1 `(TDD)` `agent/llm.ts` — LLM client + deterministic mock. FR-6.
- [ ] T2.2 `(TDD)` `agent/tools.ts` — bounded tool registry w/ schemas. FR-6.1.
- [ ] T2.3 `(TDD)` `agent/orchestrator.ts` — end-to-end request fulfillment. FR-6.2, US-6.

## Phase 3 — Server
- [ ] T3.1 `(TDD)` `server/api.ts` — REST endpoints over core+agent. FR-1..5.
- [ ] T3.2 `(TDD)` `server/share.ts` — share-link store + render snapshot. FR-5.2.

## Phase 4 — UI (superpowers: build after engine green)
- [ ] T4.1 `ui/App.tsx` + routing/layout shell.
- [ ] T4.2 `ui/BriefForm.tsx` — FR-1 intake.
- [ ] T4.3 `ui/ConceptGallery.tsx` — FR-2 display + select.
- [ ] T4.4 `ui/Preview3D.tsx` — three.js preview. FR-3.2.
- [ ] T4.5 `ui/CompliancePanel.tsx` — FR-4 display.
- [ ] T4.6 `ui/BomTable.tsx` + share link UI. FR-5.

## Phase 5 — Integration & completion
- [ ] T5.1 `(TDD)` e2e test: empty → brief → concepts → preview → compliance → BOM → share.
- [ ] T5.2 `requesting-code-review`: self-review pass; fix findings.
- [ ] T5.3 README quickstart + spec-kit/superpowers notes.
- [ ] T5.4 Commit & push to `middlegold9/BoothForge` (user runs `git push`).
