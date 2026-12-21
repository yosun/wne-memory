# WNE Memory · results, dreams and potential

*World Never Ends · the collective memory of generative 3D.*

20 December 2026 · Public summary of a private research prototype. The experiments ran locally on one Apple Silicon Mac against pinned WNE builds. Raw frames, session transcripts, databases and receipts stay private; this report and the source in this repository are public. **The source is visible for inspection, not open-source licensed** — see [Status and license](#status-and-license).

**Part of the World Never Ends ecosystem:** this is the main repository for WNE Memory. The [World Never Ends recipe kit](https://github.com/ai3d-dev/worldneverends) holds the walkable Atlas, schemas, examples and validation; [WNE Engine](https://github.com/yosun/wne-engine) is the browser geometry worker and JavaScript API underneath the player. Explore published worlds at [worldneverends.com](https://worldneverends.com/).

## The short version

WNE Memory is an optional memory companion for a 3D world-authoring agent. It records techniques from finished sessions, pins each one to exact revisions and player evidence, and lets a later agent search, inspect and selectively inherit them. The host — not the agent — decides what may be recalled, and a creator commits an independent concept before anything is delivered.

We built it, then tried to break it. Across nine studies, **delivery, citation and adaptation happened**. A floor-edge repair was reused in a snowbound railway and a hillside festival; a staged lighting correction was cited and applied; a roof-truss and a glazing technique were retrieved and preferred by both blind judges in a two-task pilot; a reviewer's Clay prediction was recorded, tested, **refuted by the player**, and carried forward as a counterexample.

We also learned what is not yet true. We have **not** shown that memory reliably makes worlds better-looking, cheaper or faster. In the corrected matched pair the AI critics disagreed; memory used more inference in most measured comparisons; and the largest early study produced zero custom mesh programs because the harness never properly offered them. Those negative results changed the product more than the wins did. The current code is the native-hosted version that fixes those harness failures. The clean, adequately powered test is still ahead.

## Fireworks Ultra-fast Buildathon

WNE Memory is being submitted as the main project repository to the [Fireworks Ultra-fast Buildathon](https://ultra-fast-buildathon.fireworks.ai/) (December 14–20, 2026).

**How Fireworks Nexus was used.** Nexus carried the model calls behind the results in this report. In the five-pair craft study, all 59 calls including preflight were priced and flagged Fireworks by Nexus CLI 0.12.10 on `accounts/fireworks/models/deepseek-v4p1-flash-1214`. X01 added 14 priced rows and The Last Train Observatory added 15 usage rows, all on the same Fireworks model; Still Court added 12 priced Fireworks calls; the fair-to-baths transfer trials used Fireworks DeepSeek author pairs and blind reviewers. Those calls authored concepts, wrote and corrected numeric mesh programs, revised lighting and materials, and served as independent blind critics. The Memory host, native WNE adapter, player renders, diagnostics, ranking and this report ran locally. Costs are Nexus rate estimates, not provider invoices. The partial routing check in `proof.js` recorded `nexus/auto` and is not used as billing proof; the figures in this report come from the priced study rows.

**What was built for the buildathon.** New in this repository: the SQLite Memory host, native WNE host adapter, `render_draft`, host-reviewed Clay diagnostics, intent/signal/feedback retrieval, external technique gate, the 12-case transfer benchmark and operator review tools. Reused at pinned commits: the World Never Ends application checkout, the public [recipe kit](https://github.com/ai3d-dev/worldneverends) and [WNE Engine 2.0.1](https://github.com/yosun/wne-engine).

**Prior work and credits.** The Ferry Building streetlight study is by Yosun Chang, *Ferry Building study with OpenAI Codex*, CC BY 4.0; its architectural role is credited to GPT-6.3 Astra. The Glass Tide was a collaboration between a Fireworks DeepSeek concept author and OpenAI Codex. The public recipe kit and WNE Engine predate this repository and are pinned in the setup scripts. No uncredited third-party assets, code or datasets are included. Raw evidence, private prompts, session data and billing details stay out of the public repository.

## What we built

- **A SQLite-backed Memory host** (`memory.js`) with immutable records, canonical digests, idempotent writes, branch and session isolation, `independent` / `staged` / `immediate` exposure policies, explicit inheritance only from closed branches, and revocation that propagates to descendants.
- **Checkpoint before recall.** A staged agent records a concept and protected features before any prior solution can be delivered. Delivery, citation, application, retention and rejection are separate events.
- **Evidence-pinned capabilities.** Notes can be reported claims or host-reviewed diagnostics. The first diagnostic type, `clay.v1`, binds a yes/no prediction to one named camera, one pinned revision and ordered finished/Clay frame hashes; the host derives `supported`, `refuted` or `inconclusive` from the operator's recorded observation.
- **A native WNE host** (`native/`) that exposes WNE's own 16 authoring tools plus `kit_document`, `render_draft` and optional Memory tools over stdio MCP. Both arms of a new study get the same creator guide, schema, mesh documentation, asset resolver, validation, draft storage and player. Memory is the only optional variable.
- **`render_draft`.** A pinned read-only player study for matched finished frames, two alternative light rigs, Clay-versus-finished pairs, fixed-geometry local finish/light comparisons and geometry-isolated lighting comparisons. It returns ordered player images plus diagnostics for geometry cost, material coverage, shadows, point-light reach, small-turn change, fog and software fallback. It cannot take a path, URL or raw recipe or move the draft head.
- **Retrieval that can say "not this one".** Recall ranks already-authorized capabilities by requested intent, recent WNE render diagnostics, overlap with the author's plan, and recorded `helpful` / `unhelpful` / `failed` / `redundant` feedback. Signals can rank a record but never widen authorization.
- **An external technique gate** (`EXTERNAL.md`) that stages a contribution from another author or model for operator approval, checks attribution and rights, imports only an abstract technique — no donor code, images or verdicts — and supports withdrawal and revocation.
- **Operator review tools**: a matched comparison viewer, a craft review dashboard with an operator-only cross-model source review, a render CLI that writes randomized blind sets separately from answer keys, and a reusable transfer benchmark of held-back component repairs.

## What the experiments showed

All figures below are operator estimates from private runs. Model costs are CLI or Nexus rate estimates, not provider invoices. No human ratings were collected; "blind judge" means an independent AI critic that saw only the brief and anonymous frames.

| Study | Question | Headline |
| --- | --- | --- |
| Meridian Quay replay | Can a technique be captured, rebound and cited? | A deliberate 0.43 m placement error was repaired to a 0.24 m margin; the walk passed; both branches ended on one recipe digest. Scripted, not a model result. |
| Rain at closing time | Does staged recall work in a live authoring loop? | A staged agent cited a lighting correction and passed immediately; a third generation cited and adapted. No causal or cost advantage established. |
| Can craft accumulate? | Do five pairs of agents learn from earlier worlds? | A floor-layout practice travelled and was cited. Zero custom mesh programs appeared. No aesthetic trend, no human ratings. |
| Still Court | One corrected matched refinement | Both authors fixed the same defect. AI critics contradicted each other. Memory benefit not established. |
| The Glass Tide | What can the full native workflow produce? | 14 placed custom mesh types, 5,341 placements, 745,566 triangles. A collaboration, not a memory trial. |
| X01 · Can a technique outlive its model? | Can a technique from a different model's world transfer? | Delivery and exact citation succeeded. Blind verdict split 2–2. No unique attribution, overall preference or savings. |
| The Last Train Observatory | Can inherited criticism and diagnostics travel? | Authors did not request recall. A reviewer adapted two records and had its Clay prediction refuted by the player; the refutation was then handed to a new staged client. |
| From the fair to the baths · pilot 01 | Six held-back component repairs with hand-matched notes | The roof truss was a clear Memory win. Two control wins, one split, one unresolved, one Memory compile failure. No consistent overall gain. |
| From the fair to the baths · trial 02 | Real host retrieval on two repairs | Both blind judges preferred the Memory-assisted truss and glazing. Memory cost more inference in both and used 2.4× the triangles on glazing. |

### Meridian Quay · scripted placement replay

The historical study indexed generation 84, delivery `2881b582a00a73786dc6557133010deaac573f75`: 27 visible sites and 37 matching revisions with no gaps. Search was lexical with a small explicit filter set, not full semantic retrieval.

One scripted source produced two identical concept roots and a third layout. The control branch used a manually encoded layout. The memory branch deliberately copied the wrong yaw first: the footprint crossed the strip and outer edge by 0.43 m. After rebinding to the returned parameters the margin was 0.24 m and the 34-point centreline walk passed. The 610 placements expanded to 10,236 triangles, including 2,952 from three lamps; bounds were checked against the reconstructed lamp.

Both branches ended with the same final recipe digest, and the west layout cites the memory branch's capability, including its failed checks. That is a demonstration of capture, rebinding and citation — **not independent model behaviour**, aesthetic preference or a default policy recommendation.

### Rain at closing time · the first live staged study

Four fresh agent threads worked on an original rainy commercial street at dusk. The host relayed only the common contract, each agent's own feedback and Memory responses the agent asked for.

- The source and independent first attempts both nested colour fields under `lighting.colors` and failed. The assisted agent requested recall, cited the source's lighting correction, kept the three top-level colour fields and passed immediately.
- A third-generation session committed its concept, chose recall, cited the staged wet-street contribution and the lighting correction, and rejected the preset-only fallback. Its actual edit reduced gateway lantern size and light output and re-aimed a camera while preserving the route, floors and walls. Its own claim that objects were unchanged was contradicted by the recipe diff.
- 19 priced calls, 815,446 input tokens including cache and 256,952 output tokens, estimated at **$0.206232**. The matched staged arm cost about $0.01206 more than the independent arm despite avoiding a validation failure.

This is evidence of delivery, exact citation and a compatible action. It is not proof that recall caused the change: concepts were independent, there was one observation per condition, and the staged arm was more expensive. Route checks passed at 25.01 m, 42.07 m and 47.20 m for the source, independent and third-generation worlds. No visual acceptance or value was established.

### Can craft accumulate? · five pairs, ten isolated sessions

Ten fresh sessions worked in five matched briefs: desert observatory, industrial conservatory, snowbound railway, flooded archive and hillside festival. Each pair shared a brief, model and allowance; only the enabled arm could request recall. All 59 calls were priced and marked Fireworks `accounts/fireworks/models/deepseek-v4p1-flash-1214`.

- **10/10 selected builds passed** validation, reconstruction, rendering, a walk of at least 24 m and sampled two-metre clearance. Independent: 7 failed builds, $0.2922. Enabled: 7 failed builds, $0.3119. Total study: **$0.606302** of a $2 cap, 3,984,716 tokens, about 22.9 minutes from preflight to final response.
- **The floor-layout practice travelled.** In the desert observatory the flat approach was moved to share the z = 10 m edge; flagged mesh samples fell from 168 to zero. In the snowbound railway the enabled agent cited both earlier records and aligned main floors at z = 10.9 and 0; near-white entrance pixels fell from 40.1% to 10.7% after lighting and material changes that were *not* in the recalled notes. The hillside festival agent cited the desert record exactly and used shared floor edges at z = 4, 16, 20 and 30 m.
- **It was a small, narrow channel.** The five enabled worlds retrieved notes in three worlds, and seven notes reached authors across three requests, counting repeats. The early pool contained only route and floor advice. The audit replayed the five reported techniques: asking about glass and lighting returned the same five notes in the same order as asking about ramps.
- **Zero custom mesh programs appeared in all ten worlds.** Selected recipes contained 8,006 of 8,006 stock placements (independent) and 9,557 of 9,557 (enabled). Boxes were 41.2% versus 32.5% of placements. This was a harness failure, not an engine failure: pairs 1–2 had no `programs` or `slots` field in the creator contract; pairs 3–5 exposed them only as one long bullet with no example or guide; and strict output limits made compact primitive assembly the rational choice. The full [root-cause analysis](ROOT-CAUSE.md) is in this repository.
- **No consistent visual gain.** Repeated forms, flat silhouettes and clipped highlights meant AAA quality was not demonstrated. There was no aesthetic score, no savings per accepted creation and no human rating. A chronological gain would be confounded by the realism controls added at pair 3.

The audit also found three reproducible issues at the audited commit: order-only recall, a 1,600-byte default recall budget that returned `budget_exceeded` on multi-record payloads, and a native-note handoff gap that returned `not_available` after the originating session closed. The current code addresses all three: ranking by intent/signals/plan/feedback, a larger default budget when a diagnostic must travel as one unit, and inheritance of sealed native notes.

### Still Court · one corrected matched refinement

Both arms received the same unfinished court recipe, the same cinematographer report, lighting trials, Clay details, guide, capabilities, cameras and limits. Neither requested a record during initial planning. Both selected the same global lighting trial in a fresh lighting sub-session — a symmetric routing deviation. Both later independently asked for prior experience on other scenes; only the memory arm received the five frozen records.

- Both authors repaired the same visible enclosure defect. Memory was not necessary for the edit: the memory author cited a flooded-archive backdrop technique, while the control added its own wall at nearly the same depth.
- **Player evidence:** original 349,248 triangles → control 447,240, memory 403,092. Placements 3,753 → 3,781 and 3,772. Both candidates passed reconstruction, a 10.5 m walk and a blocked bench approach; neither missed shadow footprint. Median synchronized draw was 5.8 ms control and 5.35 ms memory (not presented FPS or a controlled speed comparison).
- **Critics disagreed and we preserved it.** The fresh control critic preferred the control to the original. The fresh memory critic preferred the original to the memory version because of angular foliage despite better paving and enclosure. A third fresh critic preferred the memory version in all four direct views, including foliage. Native `compareRefinement` returned `inspect` for the control and `retain` for the memory version. No model verdict is a human rating.
- **Cost:** 12 priced calls, 376,850 tokens including cache, **$0.062825** estimated. Author inference was $0.02108 control and $0.02094 memory. The earlier ten-world run and routing probe are separate.
- **What the images support:** this engine can produce more credible architectural studies than generic stock-form scenes; the images do not demonstrate contemporary photorealism. Authored close-object profiles, repeated branch cards, contact proxies and opaque construction beyond the principal view remain visible.

A single corrected pair measures feasibility under this workflow. It does not establish a memory benefit, photographic certification or a trend.

### The Glass Tide · what the full native workflow can do

The Glass Tide conservatory began as a Fireworks `deepseek-v4p1-flash-1214` concept: water-lily and leaf numeric programs, art direction, physical finishes, lighting, named cameras and basin. OpenAI Codex authored the surrounding conservatory, plant and architectural programs, joins, sightline and final geometry corrections. It is a collaboration, not a matched memory experiment.

- A fresh cinematographer saw only four pinned initial frames and flagged a blocked pool and flat petal surfaces. On fixed geometry, lighting and local finishes were compared separately. Geometry revisions cleared near plants, moved intersecting outside rocks, replaced stale patch indices with per-pad offsets and conformed metalwork to one parametric surface. A too-dense intermediate program hit runtime fuel and was revised before save.
- A separate randomized A/B critic chose the revision, with clear visibility and no reported lost view. The WNE rubric returned **keep for the art-directed design**, not a certification of photographic realism.
- The player reconstructed **14 placed custom mesh types, 5,341 placements and 745,566 expanded triangles**. At 3200 × 1800 the capture measured median 46.25 ms and p95 47.6 ms for 30 synchronized draws after five warmups — not presentation FPS. Some distant trees remain stylized and fine iron members can shimmer in motion. Navigation verified a loop and a blocked approach, not every possible collision.
- A later private V4 draft added a night variant with built-in player fireworks and a Fireworks camera, with day and night each checked by 16 color and 16 Clay captures at 1280 × 720. Median synchronized draws were 18.3 ms by day and 19.1 ms at night on the same machine. Browser checks covered keyboard and emulated touch switching, camera retention, reduced motion, direct links and network isolation.

This study demonstrates what the full WNE workflow supports. Because the authors worked together and no matched pair was run, it does not measure a recall advantage.

### X01 · can a technique outlive its model?

The source was the public Ferry Building streetlight study by Yosun Chang, *Ferry Building study with OpenAI Codex*, CC BY 4.0, with architectural role credited to GPT-6.3 Astra as a citation rather than backend telemetry. Following creator approval, the operator checked the delivery ref, source digest, credit, frames and usage scope, then imported only the private abstract technique — no source code or source images reached the creators.

- Target: the stock-only Lantern Watershed 5C/v3, which failed native preflight. Both arms received the same camera-adjusted working recipe, guide, schema, MESH.md, saved lighting plus two trials, scout and four actual views, with fresh isolated threads. Plans were recorded before delivery. Both arms had two equal correction opportunities through offline sandboxed recipe transformations, native validation and digest-verified private saves.
- The memory author requested and cited the imported record; the control did not. Both had already planned recessed frames and divided glazing, so the unassisted result is strong counterevidence to necessity. The control's first build placed 21 pot meshes but no shop meshes despite its notes; it corrected that after real diagnostic feedback. The memory author revised projections and finish.
- Both passed native save and readback on both edits, a 50.7 m route, a deliberate barrier and **7,497 sampled clearance/support checks per final revision**. Both built depth outward from solid walls with visible changing overlap; the memory author's inner frame sat behind its divider, unlike the donor's 110/60 mm hierarchy.
- Both baseline critics preferred their candidate over the original. In the direct blind comparison, the memory version won the close and oblique views and the control won the opening and destination: **split 2–2, no overall preference**. Native `compareRefinement` returned `inspect` for each; neither met an independently verified photographic standard.
- 13 CLI turns including four per author, one shared cinematographer and three independent blind AI assessments. 1,714,436 tokens including 1,145,798 cache reads and 107,818 output. CLI estimate **$0.137251**, 510.73 s from probe to last response. Author estimates: $0.072896 memory versus $0.046642 independent — not a cost trend.

**Verdict:** cross-model delivery and exact citation succeeded. A new idea caused by recall, superior overall visual quality and savings were not established. No unique transfer attribution and no promotion.

### The Last Train Observatory · inherited criticism and a refuted prediction

A fresh Fireworks-backed Nexus creator started from a new mountain observatory brief. Its first request hit the 65,536 output-token limit and cost an estimated $0.04391; the same thread then produced a compact playable draft. Two fresh author threads committed plans from the same four frames and inspected matching Clay and lateral views before receiving an identical independent cinematographer review. Neither author requested recall. Both exhausted their two correction opportunities on reserved-identifier and API-shape errors; only the control's save survived, so no author-level conclusion about inherited criticism is possible.

- The surviving revision expanded to **5,664 triangles with five custom mesh placements**, passed a 10.6 m walk and blocked-path test, and showed no flagged gaps or intrusions across **1,053 sampled vertical rays**. Median synchronized draw was 3.4 ms and p95 4.4 ms for 30 samples at 960 × 480. A fresh blind AI critic preferred the revision; native `compareRefinement` returned **revise** because the skyline still had sharp spikes and the instrument read like a pipe.
- **Exploratory reviewer test.** A separate reviewer first called the telescope a flue. It committed that diagnosis and its query *before* receiving two operator-summary records from The Glass Tide. It adapted a Clay diagnostic, rejected a foreground-clearing suggestion, cited both records correctly and kept its original priority. It predicted that copper sawteeth would disappear in Clay. Held-back Clay showed persistent steps; reconstructed geometry contained **912 triangles on raised strips and 48 slit-return triangles**. The texture-only explanation was refuted.
- **Diagnostic record.** A separate private database held a sealed native observation from a fresh matched Clay study. The operator extracted one yes/no prediction, inspected the new camera pair and repeated the geometry check. Memory classified the prediction **refuted**. A new staged client received the procedure and result together only after commit; control and pre-commit requests were denied. This was a transport and integrity test with no model inference, draft change or new artistic rating.
- Cost for the 15 usage rows, including probe, failed first attempt and supplementary reviewer: 293,361 uncached input, 364,434 cached input and 184,137 output tokens; CLI estimate **$0.155580**, about 15m 17s.

### From the fair to the baths · a reusable transfer benchmark

Can an author apply a construction technique from one scene to one missing part? The benchmark keeps the scene, lighting, material slots, placement transforms and collision paths fixed; the author supplies one bounded numeric mesh program that the host instantiates at every missing placement. This separates component design from whole-world planning, navigation and material authoring.

The 12-case set pairs six techniques from the 1915 Panama–Pacific International Exposition with six missing parts at Sutro Baths, 1896: uprights, roof trusses, glazing, palms, bridge rails and a clock pavilion. Each case has an omitted state, a deliberately bad box control and the original Astra-authored component, across three cameras and two finishes (color and Clay) — **216 pinned frames** in WNE at 960 × 600. All 12 omissions and 12 boxes validated and passed existing navigation checks; the 12 correct reinsertions matched the pinned source digests. Collision boundaries are independent of visible geometry, so navigation alone says little about physical fit.

**Pilot 01 — six hand-matched notes, one fresh author pair per task.** Authors committed plans before random assignment, made a first submission and had one correction opportunity. Judges saw only unseen cameras in color and Clay, in reverse order. Both judges had to prefer the same usable repair.

| Repair | Judges | Result | Control triangles | Memory triangles |
| --- | --- | --- | ---: | ---: |
| S1 Uprights | Control / Memory | Split | 4,244 | 2,876 |
| S2 Roof trusses | Memory / Memory | **Memory** | 1,980 | 10,868 |
| S3 Glazing | Tie / Memory | Unresolved | 4,680 | 2,172 |
| S4 Palms | Control / Control | Control | 22,474 | 24,074 |
| S5 Bridge rails | Control / Control | Control | 15,272 | 12,660 |
| S6 Clock pavilion | Control alone usable | Memory failed | 10,148 | — |

- **The clearest success was the roof.** Both authors had planned paired curved members and used common sample positions along curves. The memory note changed the proportion: its lower chord was held 15.62 m above the local origin at midspan versus 9.70 m in control. Both designs had similar open fractions in front projection (89.2% and 88.9%); the blind preference came from legibility, which a coverage score alone would miss.
- **Compile failures were mostly reserved identifiers.** Each group compiled 3 of 6 first try; all six initial failures involved reserved names, and one correction recovered five. The remaining memory failure moved from `nx` to `px`. The pavilion memory author never produced a compiling repair; the control's compiled version duplicated a clock and hung planters without a balcony, so both judges still rated it usable in the distance. The missing-part view already showed the original clock and planters surviving removal — a dependency check that should have been required.
- **Memory cost and budget.** Total new inference was **$0.421999**: control authors $0.185077, memory authors $0.184053, twelve reviews $0.052869. Memory used 332,880 triangles for truss bolts alone across 57 copies, while Astra used 168,264 for the entire truss family, and spent another 364,800 triangles on palm fronds across 19 pots. The five-repair memory assembly reached 1,766,165 placed primitives, **98.1%** of the then-current 1.8 million limit, versus 1,377,869 (76.5%) for control and 848,335 (47.1%) for the original. Matching Astra's triangle counts for those two slots would save 591,660 triangles; visual quality at that size is untested.
- **No consistent overall gain.** The same approach lost twice, left one case unresolved and failed to compile once. The six cases are development examples, not evidence that a hand-selected technique generally improves quality.

**Trial 02 — real host retrieval on two tasks.** Both blind judges preferred the Memory-assisted repair for both tasks.

| Task | Retrieved source | Judges | Control triangles | Memory triangles | Control cost | Memory cost |
| --- | --- | --- | ---: | ---: | ---: | ---: |
| S2 Roof trusses | World's Fair · Shared arch stations | Memory 2–0 | 7,388 | 6,064 | $0.030838 | $0.044778 |
| S3 Glazing | Ferry Building · Window depth hierarchy | Memory 2–0 | 4,256 | 10,060 | $0.030624 | $0.037055 |

The live Memory host returned `Shared arch stations` first for S2 and `Window depth hierarchy` first for S3; control sessions returned no candidates. Three first submissions compiled; the memory roof author used reserved `px`, failed, then corrected to compile at 6,064 triangles. Both roof authors had already planned curved arch trusses and both glazing authors had already planned recessed framed glazing before recall, so the incremental causal effect of the source procedure is not isolated. Memory cost more inference in both pairs, and its glazing repair used 2.4× the control's triangles. After judging, `memory_feedback` recorded both retrieved techniques as helpful. Memory cost **$0.143295** for both authors, blind judging **$0.019237**, total new inference **$0.162532**. One pair per task, one target world, no human review.

## What we learned

1. **The harness is part of the treatment.** The first ten-world study measured a cut-down workflow, not the limit of the models or the engine. Missing tool descriptions, missing mesh examples and strict output budgets made primitive-only construction rational. Any future comparison must hold the full native toolkit, guide and review process constant across arms.
2. **Retrieval must be targeted and evidence-bearing.** Returning the same five notes for every question is a log, not memory. Ranking by intent, live render diagnostics, plan overlap and feedback — and returning nothing when nothing fits — is the minimum credible behaviour.
3. **Negative knowledge is first-class knowledge.** A refuted Clay prediction, a rejected foreground-clearing suggestion, a too-dense program that hits runtime fuel, a 98.1%-of-budget assembly: these are the records that stop the next agent repeating a costly mistake. Memory should store them with the same care as successes.
4. **Quality, cost and delivery move separately.** A technique can be delivered, cited and structurally used without improving preference, and it can improve preference while costing more tokens or triangles. Report delivery, citation, structural use, generalization, blind preference and cost as separate outcomes.
5. **Critics disagree, and that is data.** In Still Court one fresh critic preferred the memory version in every direct view while another preferred the original; in X01 the direct blind comparison split 2–2. Collapsing those judgements into one score would have manufactured a result. Preserve disagreement and keep human review as the missing gate.
6. **Workflow fidelity unlocks detail.** The native host plus full guide and player studies produced 14 custom mesh types and 745,566 triangles in a collaboration, and a 5,664-triangle observatory with a real telescope in a single fresh session. Agents can author geometry when they are actually given the tools, examples and feedback the workflow promises.
7. **Evidence pins are cheap; trust is not.** Hashes establish which bytes were reviewed, not whether they are beautiful, genuine or authorized. The operator remains responsible for observation, rights and approval; the code keeps those decisions outside the model's reach.

## What we dream next

**A collective craft memory for generative 3D.** Today's generative worlds are amnesiac: every new scene starts from zero, and hard-won lessons die with the context window. A model can spend an entire session discovering that a ramp should share an edge with the floor, that a wet street reads better with lamp reflections, or that a glazing hierarchy must sit in front of its wall — and the next session learns none of it. WNE Memory imagines the opposite: a world teaches the next world. Not by copying its geometry or cloning its style, but by handing forward what was learned, with the conditions under which it worked and the evidence that it did.

**Memory that remembers how it failed.** Most knowledge bases are highlight reels. We want a memory where a refuted prediction is as easy to find as a confirmed one, where a failed build, a budget overrun and a rejected edit are searchable, and where the next agent is warned before it spends the same 332,880 triangles on bolts.

**Techniques that travel across models, authors and worlds.** X01 was a first sketch: an abstract technique, with attribution and limits, imported from one model's world into another's and adapted with no source code or images exchanged. The dream is a craft lineage where a human, OpenAI Codex, Fireworks DeepSeek, GPT-6.3 Astra or a future model can each contribute a reusable technique and receive credit, and where the technique can outlive the model that discovered it.

**Retrieval that understands the moment.** Memory should know what the player just showed: the render diagnostics, the author's plan, the recurring failure, the remaining budget. It should offer one relevant, bounded note — or decline. Feedback should tune what comes next without ever widening what a session is allowed to read.

**Creator control by construction.** A creator commits an independent concept first, chooses what to inherit, and can see which earlier decision influenced the result. A source can be withdrawn and every descendant read is denied. A world can be public to visit while its techniques stay private, licensed for a named use, or revoked.

**A reviewer that can challenge any inherited claim.** Matched cameras, blind sets, finished-versus-Clay pairs, lighting isolated from geometry and geometry isolated from lighting — all pinned and replayable. If a technique claims to improve a surface, the reviewer should be able to see whether the change is in the material, the mesh, the light or the camera.

## Potential

- **Near-term research.** Repeat matched pairs with the native host and full toolkit fixed for both arms, multiple seeds per brief, human blind review, and pre-registered outcomes. Measure quality per dollar, retrieval precision, structural reuse and retention separately. The [paired creation standard](BASELINE.md) is the protocol.
- **Counterexample-first memory.** Make refutations, failed edits and budget warnings first-class records that rank highly when the current diagnostics match. The diagnostic pipeline already carries one refuted Clay prediction end-to-end; the next step is to collect them systematically.
- **A shared benchmark for 3D craft transfer.** The fair-to-baths case set is a reusable pattern: held-back components, unseen cameras, color and Clay, bad procedural controls, blind preference and cost. Expanding it across worlds, techniques and models would let the community compare memory systems on transfer rather than on demos.
- **Rights-aware technique licensing.** The external technique gate already separates viewing a world from permission to reuse a technique. It could become a practical way for creators to contribute a named technique under clear terms while retaining their geometry and style.
- **Studio and Atlas integration.** Opt-in team memory, a lineage view for reviewers, evidence cards attached to techniques, cost accounting and feedback — kept off by default until experiments support a default. The current host, viewer and review dashboards are the prototype of that surface.
- **Cross-model apprenticeship.** If techniques can outlive their model, a strong model's craft can be inherited by a cheaper or newer one without retraining. X01 did not prove a quality gain; it proved the plumbing can carry a cross-model technique with exact attribution. Multi-model, multi-seed studies are the obvious next test.
- **A learning flywheel.** Every accepted world contributes verified techniques; every failed attempt contributes warnings; every recall records whether it helped. Over time the Atlas becomes more than a gallery of worlds — it becomes a living record of how to build them, and a place where a creator can ask *what have we already learned about this problem?*

### What success would look like

From the product specification and the studies so far:

1. An agent finds an exact view inside a world that a title search misses.
2. A staged agent commits a concept before receiving any inherited solution; two isolated continuations can start from those exact bytes.
3. An agent adapts an approved technique to a different scene; tests can reject a plausible-looking result; both the failure and the repair remain inspectable.
4. A new session retrieves the repair after the trial closes.
5. The report distinguishes a demonstrated transfer from a claim about cost or creativity across many tasks.

### What is still open

Authorized live generation and billing reconciliation; a cleared review package; production isolation and revocation; generalized version successors and disputed claims; SDK refresh; historical replay after withdrawal; full evaluation; and both controlled experiments. P0/P8 remain open. No contest submission or eligibility claim is made.

## Status and license

- **Status:** research preview and uncontrolled engineering demonstration, not a live agent trial or production release. The Meridian Quay replay and all studies above are historical; the current code is the native-hosted continuation.
- **Source availability:** this repository is public so the work can be inspected, cited and discussed. It is **not** open-source licensed: `package.json` declares `UNLICENSED`, and no license is granted for redistribution or commercial use. Contact the owner for reuse.
- **What is not here:** the World Never Ends application checkout and pinned local kit checkout, `.local/` runtimes, private databases, raw frames, session transcripts, receipts, private Atlas snapshots and operator reports. The code expects adjacent authorized `../app` and `../kit` checkouts and its own `.local/`; it is not a distributable standalone player.
- **Reuse and attribution:** the Ferry Building streetlight study is by Yosun Chang, *Ferry Building study with OpenAI Codex*, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Other cited worlds, assets and model contributions retain their own attribution and terms. A public visit is not permission to reuse.
- **Engineering checks on 20 December 2026:** `npm test` — 11 passed, 1 expected skip; `npm run test:native` — 6 passed, 1 expected skip; `WNE_RENDER_TEST=1 npm run test:native` — 7 passed, including a real Chromium player render. These check the code, not the scientific claims above.

## Further reading

**World Never Ends ecosystem**

- [World Never Ends recipe kit · ai3d-dev/worldneverends](https://github.com/ai3d-dev/worldneverends) — build a place from a small text recipe; the public Atlas, schemas, examples and validation.
- [WNE Engine · yosun/wne-engine](https://github.com/yosun/wne-engine) — the browser geometry worker and JavaScript API used by the player.
- [worldneverends.com](https://worldneverends.com/) — explore the published worlds.

**In this repository**

- [README](README.md) — setup, local review and the Meridian Quay replay.
- [BASELINE](BASELINE.md) — paired WNE creation and review standard.
- [ROOT-CAUSE](ROOT-CAUSE.md) — why ten early worlds contained zero custom mesh programs.
- [EXTERNAL](EXTERNAL.md) — rights-gated external technique intake.
- [Native host and rendering guide](native/README.md) — author tools, `render_draft`, diagnostics and optional Memory.
- [Craft review controls](craft/README.md) — realism controls, operator dashboards and the X01 source review.
