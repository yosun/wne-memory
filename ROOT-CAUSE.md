# Root cause · zero custom mesh programs in ten Nexus worlds

20 December 2026 · actual serialized records inspected · no new generation, engine, or recipe change. The evidence is the private experiment inputs and outputs; it cannot tell what the model would have done in a different harness.

## 1. The capability was absent from the creator contract

This is not “agents refused a working feature.” The host supplied no recipe field for custom geometry before pair 3.

- Common draft (`craft/create.py`) listed the required return object, with no `programs` or `slots` field, and explicitly said “No other fields.” The object grammar named only 14 built-in forms.
- The study’s own validator (`craft/evaluate.mjs`) enforced exactly that: `checkEnvelope(body, i>=3?2:1)` allowed `fixtures, programs, slots` only for generations 3–5. Earlier attempts with those fields would have failed validation.
- Paired budgets and guidance reinforced stock construction: the standalone concept prompt said “Host: WNE metre-scale primitive forms,” and the initial brief said “No borrowed … external assets,” with no mention of custom mesh programs.
- Conclusion: **availability failure**. Pairs 1–2 had no legitimate path to use it.

## 2. When offered, it remained undiscoverable

- G3–5 realism notes did contain `programs` and `slots`, but only as one long bullet with syntax, indices, limits, and token caps, no schema example, and no file path or tool name. The agents did not receive the app’s `public/guide.json`, `MESH.md` documentation or `creator_guide` tool, even though those sections provide `creator_guide.mesh.programs`, an executable `rosette` example and material-slot usage.
- Every concept phase was independently generated with the same missing information, so memory could not correct it. The memory-enabled arm did not use or contribute this capability either.
- Per-rollout session metadata showed zero dynamic tools (`thread_dynamic_tools` empty) and read-only filesystems (`sandbox_policy: read-only`). No `creator_guide`, `read_draft`, `tools/refine.mjs` or shell access existed. This was intentional isolation, not engine policy.
- All 17 review messages across pairs 3–5 were examined for words like `programs`, `mesh`, `vertex`, `tri`, `quad`, `slots`, `pipe`, `custom`, and `stock`. Concepts and decisions repeatedly said “host primitive forms” or explicitly “Rejected custom mesh programs.” No prompt or log showed a mesh attempt, failure, renderer rejection or retry.
- Conclusion: **discoverability failure, not a validator rejection or runtime error**. Nothing in the trials showed an attempt that failed at build, budget, or engine level.

## 3. Structural incentives made avoiding it rational

- Selection measured geometry, reconstruction, walk and sampled obstruction only. A structural edge would have helped, but there was no aesthetic pressure to earn it: revisions were optional and the first valid render could be kept immediately.
- The saved results under WNE’s own `craftReview` inventory would mostly trigger “mostly stock placements,” and all stock-only worlds would be labeled “refine before saving.” But that check was never part of this study’s acceptance, and the agents were not shown it.
- The evaluation message required `decisions` and contributions, but the examples in the shared context came only from stock-form worlds. The realism note’s “use only features appropriate to your concept” made non-use acceptable and safe.
- Output limits were strict: 5M hit 65,536 output tokens and returned no body, spending a full turn. Compact primitive assembly with reusable named materials was the only reliably compact style under this budget. No quota stated where mesh programs would be penalized; the structural pressure came from output size, not documented cost.

## 4. Workflow comparison

In the normal WNE workflow, new/geometry-changing drafts get:
- `creator_guide.craft.qualityBar` explicitly instructing custom meshes for defining details,
- `creator_guide.mesh` and the `rosette` example,
- `craft.model` guidance to block out proportions and model depth at joints,
- server preflight requiring a detailPlan for high-detail saves, with custom-placed non-stock forms anchored to defining features, and an inventory flagging stock-only blockouts,
- iterative staged saves, pinned drafts, rendered/craft previews, independent review and selective restoration.

The experiment bypassed all five. The earlier WNE baseline is not comparable to a single prompt with no search, tools, examples, or iteration.

## 5. What the trial cannot establish

Whether DeepSeek V4.1 Flash can author mesh programs, whether concepts would choose them if the quality bar were explicit, whether the model uses the WNE mesh DSL at higher reasoning effort, whether program-level detail improves visual scores, or whether another model transfers better. No engine change is implied. The primary root cause is the missing `programs` capability in the creator contract; the second is poor discoverability when it was introduced; third is an output compactness incentive. Engine capability or validator blocking is not supported by the evidence.

## 6. Practical correction for the next matched pair (not launched)

1. Include the exact `creator_guide.mesh.programs` text, its `rosette` source, and slots guidance in both arms from concept 1.
2. Add at least one placed custom mesh with its defining detail to the shared standard, with a documented fallback if the specific environment genuinely doesn’t need one.
3. Treat programs as a recipe field, not an optional extra, and budget code separately from JSON size.
4. Keep accepted run rules identical across arms; do not alter engine or tests mid-run.
