# Craft study · private replay

`npm run craft` from the Memory checkout starts two loopback-only views of the already recorded study. It does not run an agent, compile generated JS or publish data. The matching private results and WNE viewer bundles in `.local/craft/` are required. Never serve the whole data folder or include it in Git.

- Reviewer: `http://127.0.0.1:4335/`. Pseudonyms are randomized per pair and fixed locally. Compare the three shots, motion and live exploration. Both worlds are scored together; review submissions append to the local ratings file. Use reviewers who have not seen the operator view. Scores are subjective. This is UI blinding, not an adversarial security boundary.
- Operator: `http://127.0.0.1:4336/`. Inspect shots, revisions, source IDs, actual render controls and claims; the graph reflects reported dispositions, not independent proof. Results reads the current reviews at load. No scores are filled in automatically. The earlier live study retains its own database, keys, URLs and report.

## Creation contract

Append the exported `extension` text from `../realism.mjs` to the common WNE authoring contract for v2. Call `checkEnvelope(body, 2)` after separating `route` and `decisions`, then **always** run WNE validation, bounded geometry reconstruction, placement and triangle budgets, collision navigation, mesh samples and real rendering. The envelope check alone is not a safe loader. Use `featureUsage(recipe)` to inventory referenced material definitions, fixtures and custom geometry. Never evaluate arbitrary generator code in the host. The study used isolated offline browser contexts and a data-only transfer into WNE. Controls are optional; no automatic appearance upgrade is applied. The first two pairs retain their original v1 inputs. Do not compare early and late outcomes as if only memory changed.

The private run manifest, frozen snapshots, operator report, audit, revision histories, routing proof and cost ledger remain outside this source tree. Only the local host may ingest contributions. A passing scene establishes the recorded checks, not the truth of every assertion or universal applicability of a technique.

## Cross-model / X01

Open [the private source review](http://127.0.0.1:4336/?view=Cross-model). This tab is for the operator only. It reads the staged X01 packet, private Atlas snapshot, original local landmark frames and archived 5C revision. It verifies the proposal and recipient hashes, checks each image against its saved SHA-256 and measures the glass and iron front faces relative to solid walls on both sides of the street. These measurements are specific to the unrotated 5C box assemblies, not a generic detector or proof of transfer. The source model is a citation, not independent telemetry. No authority to use a world follows from viewing it. For a separately authorized experiment follow `EXTERNAL.md`, `BASELINE.md` and the private X01 protocol. Never send this dashboard to either creator or blind reviewer.

When the private `.local/x01/results.json` exists the operator tab also presents the completed review, including matched original/control/memory renders. It checks pinned recipe digests and frame hashes. The findings are specific to X01; this is not a general scoring function. The separate anonymous player runs with `node .local/x01/blind.mjs` on loopback 4361. See `.local/x01/REPORT.md` for the actual outcomes. Neither viewer starts a creator session.
