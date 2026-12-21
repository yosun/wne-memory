# Private WNE experiments

Use the native host for both groups in a new study. Each group gets the same WNE creator guide, geometry language, material and lighting controls, preflight, asset resolver, draft storage and player. The experimental variable is access to Memory. The early Quay and craft studies keep their original tools for replay.

## Install the pinned player

From the Memory checkout, use Node 24 and the authorized adjacent app and kit Git repositories. Stop local hosts before replacing the runtime. The [Memory setup](../README.md#local-review) provides the offline Atlas snapshot and the historical files used by optional recall. Skip the pilot for new experiments.

```sh
sh native/setup.sh
# If the matching Chromium is missing
.local/native/platform/node_modules/.bin/playwright install chromium
node native/host.mjs STAGE
```

Setup reads the two commits named in [setup.sh](setup.sh) with Git archive. It installs an independent copy of the app's locked dependencies with lifecycle scripts disabled. The first install needs a populated npm cache or network access. The resulting pins are in `.local/native/platform/stack.json`. Changed runtime directories are backed up under `.local/native/.previous.*`. Existing drafts and the app and kit checkouts stay in place. To use an installed Chromium instead, set `BROWSER_PATH` on the host. Keep the same browser and hardware in both groups.

Use a fresh private stage per author and one writer per stage. Keep `.local/` private. The host uses local storage and an offline Atlas snapshot. Refresh that snapshot and check permission before reusing published work. The trusted operator controls the stage and can access local files. Give the model only the stdio tools, with shell, network and other apps disabled. No production credentials, public submission, private links or background generation are needed.

## Author and inspect

The host exposes 16 native WNE tools plus `kit_document` and `render_draft`. Start with `creator_guide` and its `craft.qualityBar`, `craft.realism` and `craft.refinement` sections. Read the pinned examples in `MESH.md` and `MATERIALS.md` through `kit_document`. Use the guide's high-detail plan when modeling a defining feature. Preserve the requested style. Save a private revision and inspect the actual player frames before accepting it.

`render_draft` requires the exact `id` and `digest` returned by a save. It checks access through WNE, rehashes and validates each stored revision, and checks access again after rendering. It cannot take a path, URL, raw recipe or stage, change a draft head or write a Memory note. The review player receives the bundled app in memory, opens no listener and blocks external page requests.

```js
// In a trusted local client, with h from nativeHost and saved from a save or edit
const { id, digest } = saved;
const result = await h.call("render_draft", {
  id, digest, study: "lighting", names: ["Contact", "Oblique", "Destination"],
});
const { order, frames, capture, authoring, stack } = result;
```

The opening is automatic. Use up to three distinct camera names from the baseline, omit `names` for WNE's defaults or pass `[]` for the opening alone. A supplied `before` must be a different saved digest of the same draft on this stage. A named `variant` must exist on every selected revision.

| Study | Revisions | Images per view |
| --- | --- | --- |
| Omit `study` | One | Saved appearance |
| Omit `study` | Two | Earlier and candidate at the same camera and time, including geometry edits |
| `lighting` | One | Saved appearance and WNE's two alternative light rigs |
| `clay` | One | Finished and matte geometry in the player |
| `local` | Two | Earlier, global light change alone, then final local finishes and lights on fixed geometry |
| `isolate` | Two | Earlier and final global lighting applied to the candidate's geometry and finishes |

MCP returns a text report, ordered JPEG blocks and structured data. Match `order` to the image blocks. Inspect `capture` for geometry cost, actual material coverage, shadows, point-light reach, small-turn changes, fog and software fallback. Light reach measures geometry inside light ranges. It does not measure brightness. Small-turn changes can flag shimmer. They do not measure frame rate. The `authoring` counts flag stock placements and assigned plain surfaces with positive bump but no base bump map. Use the images to decide which findings matter. Runtime fireworks appear only in the finished half of a supported Clay pair. The standard refinement frames and probes exclude them.

## Save evidence as the local operator

Replace the example stage, camera names and pins with the ones from the study. Only the operator CLI can use `--latest`, which resolves the stage's last recorded save. For reproducible comparisons use explicit pins.

```sh
npm run render -- STAGE --latest --study lighting --view Contact --view Oblique --view Destination
npm run render -- STAGE --latest --study clay --variant night --view Fireworks
npm run render -- STAGE --id ID --digest NEW_DIGEST --before OLD_DIGEST --study local
```

Each run uses WNE's review writer and creates a fresh `.local/native/STAGE/review-UUID/` with JPEGs and `report.json`. The report records the draft and runtime pins in `capture.source`. Ordinary pairs and local studies also create a randomized `blind/` set and a separate `answer.json`. Give independent reviewers only the brief and the blind images. Keep the middle diagnostic frame, the answer key and all labeled reports private. Follow the [paired review and retention rules](../BASELINE.md) before accepting a change. Rendering alone grants no approval.

Use `verify` in [verify.mjs](verify.mjs) for high-detail mesh studies with a saved inspection plan. It adds preflight, craft checks, optional routes, larger finished and Clay frames and timing samples. [sync.cjs](sync.cjs) is an optional local workaround for a system Chrome parallel shader-link error. The normal workflow uses the matching Playwright browser without it.

## Optional Memory and transport

- For a control, leave `WNE_SESSION` unset. A host-bound `WNE_SESSION` with `WNE_MEMORY_DB` adds search, inspect, recall and feedback. A trusted local host may also pass `connect({token, database, resolveEvidence})` as `{memory}` to `nativeHost`. The callback must verify current operator ownership, readback and player evidence for each pin. Only eligible sessions with that callback can use `memory_remember`. Notes remain private, reported claims. Keep credentials out of the model workspace.
- `render_draft` retains its signals for the next `memory_recall`. If that call omits `signals`, the host supplies the recent player and authoring diagnostics. `intent`, `signals` and `plan` can therefore rank a note and expose overlap with the author plan; they cannot add unauthorized inputs. After using a note, record `memory_feedback` as `helpful`, `unhelpful`, `failed` or `redundant` to affect later ranking.
- For clients that lose nested arguments, use `sendVerified(host, toolName, originalJson, expectedFinalRecipe)` from [transport.mjs](transport.mjs). Pass the original JSON before coercion and the expected recipe after attribution. The client checks the arguments digest, expected final digest, stored recipe and ordered views. Use `id` and `previous` for a new full revision, or `edit_draft` for whole-field changes. Reconcile a failed verification before retrying.
- Run `npm run test:native` for transport and isolation checks. Use `WNE_RENDER_TEST=1 npm run test:native` to include Chromium comparisons. The transport tests require the private Aurora Bloom fixture at `.local/native/smoke`.

## Day and night in one recipe

Keep the base lighting and merge the `variants` and `behaviors` from `creator_guide.behaviors.example` into the same recipe. Preserve existing variants and place the burst centre in Y-up metres where it clears the roof. The player provides the **N** shortcut and the on-screen switch. Camera views are shared, so include a named view aimed at the show. A local preview script or custom button does not travel with a recipe.

For a high-detail stage, run `node native/verify.mjs STAGE 1600` and `node native/verify.mjs STAGE 1600 night`. The second command selects the named variant of the same pinned revision and writes its frames under `variant-night/`. Verify the switch and motion in the full player as well. Keep private evidence separate from any release.

## Preserve a diagnostic and its outcome

Use `clayEvidence` from `native/diagnostic.mjs` in a trusted host, after an operator has inspected the actual finished and Clay frames. This first diagnostic type covers one binary prediction about a single named camera on one pinned revision. Record the prediction before showing the reviewer the result. Keep its original record in the private evidence package. A valid image hash establishes which bytes were reviewed. The operator remains responsible for assessing what is visible.

```js
import { clayEvidence } from './native/diagnostic.mjs';
import { connect } from './native/optional-memory.mjs';
import { nativeHost } from './native/host.mjs';
import { hash } from './memory.js';

// Supply a private stage and a host-created session in creation after commit.
// Use the exact id and digest from a readback-verified save on that stage.
const h = nativeHost(stage, { catalogEnabled: false });
const render = await h.call('render_draft', {
  id, digest, study: 'clay', names: ['Contact'],
});
// `review` comes from the trusted operator. Never accept it via tool arguments.
const evidence = clayEvidence(render, 'Contact', review);
const pin = hash(evidence);
const memory = connect({
  database, token,
  resolveEvidence: async (requested, expected) => {
    if (requested !== digest || expected !== pin) return null;
    const readback = await h.call('read_draft', { id, digest });
    if (readback.digest !== digest || hash(h.draft(id, digest).recipe) !== digest)
      return null;
    return evidence;
  },
});
try {
  const writer = nativeHost(stage, { catalogEnabled: false, memory });
  const { name, procedure, conditions } = review;
  const receipt = await writer.call('memory_remember', {
    digest, evidence: pin, name, procedure, conditions, idempotencyKey: pin,
  });
  // Keep receipt.data.id for explicit selection in a future snapshot.
} finally {
  memory.close();
}
```

`review` contains `name`, `procedure`, `conditions`, a yes/no `question`, boolean `predicted`, boolean or null `observed`, `finding`, `correction` and `limits`. Use null when the evidence is inconclusive. The host derives `supported`, `refuted` or `inconclusive` from the two values. A refutation applies to the prediction. The test itself may still be useful. Describe any untested remedy explicitly in `limits`. The tool rejects caller-supplied measurements and verdicts. Existing notes without diagnostics retain `reported` status.

Keep the original frames and capture metadata private. Store the measurement and its hash with the operator's evidence. The source session's evidence includes camera pose, clock, variant, renderer pins and both frame hashes. The recipient sees a compact summary with the procedure, findings, limits and pins. No file path, raw frames or extra reviewer fields are forwarded. A trusted host must seal the producer with `close` and select the capability ID in a later staged session. Commit before recall. A control cannot retrieve it. A small explicit recall budget may return `budget_exceeded` instead of splitting a record. Revoke the source revision, evidence hash, either frame hash or capability ID through the host if the evidence is withdrawn. Offline revocation requires the operator to call `revoke`.
