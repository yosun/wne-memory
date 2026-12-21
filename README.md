# WNE Memory

*World Never Ends · the collective memory of generative 3D.*

**Start here → [Results, dreams and potential](REPORT.md)** — what we built, what the experiments actually showed (including the negative results), and where this could go.

WNE Memory is a research prototype: an optional memory companion for a 3D world-authoring agent. It records techniques from finished sessions, pins each one to exact revisions and player evidence, and lets a later agent search, inspect and selectively inherit them — with the host, not the agent, deciding what may be recalled. This repository holds the source and operator tools. Raw evidence, session data and the private application checkout stay outside it; see [Status and license](REPORT.md#status-and-license).

## The World Never Ends ecosystem

This repository is the main home of WNE Memory. It is one part of a larger open project:

- **[WNE Memory](https://github.com/yosun/wne-memory)** — this repository. Optional, evidence-pinned memory that lets one world teach the next.
- **[World Never Ends recipe kit · ai3d-dev/worldneverends](https://github.com/ai3d-dev/worldneverends)** — a walkable Atlas of 3D worlds rebuilt from small text recipes: schemas, examples, validation and local preview.
- **[WNE Engine · yosun/wne-engine](https://github.com/yosun/wne-engine)** — the browser geometry worker and JavaScript API that builds indexed geometry from a data-only document. WNE Memory's player studies run on WNE Engine 2.0.1.
- **[worldneverends.com](https://worldneverends.com/)** — explore the published worlds.

## Fireworks Ultra-fast Buildathon

WNE Memory is being submitted as the main project repository to the [Fireworks Ultra-fast Buildathon](https://ultra-fast-buildathon.fireworks.ai/) (December 14–20, 2026). The [public report](REPORT.md#fireworks-ultra-fast-buildathon) covers the buildathon context in full.

**How Fireworks Nexus was used.** Nexus carried the model calls behind the experimental results. All 59 calls in the five-pair craft study, the 14 priced rows in X01, the 15 usage rows in The Last Train Observatory, the 12 priced calls in Still Court and the transfer-benchmark author and blind-reviewer sessions were flagged Fireworks by Nexus and identified as `accounts/fireworks/models/deepseek-v4p1-flash-1214`. Those agents authored concepts, wrote and corrected numeric mesh programs, revised lighting and materials, and served as independent blind critics. The Memory host, native WNE adapter, player renders, diagnostics, ranking and report ran locally. Costs in the report are Nexus rate estimates, not invoices.

**What was built for the buildathon.** New in this repository: the SQLite Memory host, native WNE host adapter, `render_draft`, host-reviewed Clay diagnostics, intent/signal/feedback retrieval, external technique gate, transfer benchmark and operator review tools. Reused at pinned commits: the World Never Ends application checkout, the public [recipe kit](https://github.com/ai3d-dev/worldneverends) and [WNE Engine 2.0.1](https://github.com/yosun/wne-engine). Prior and third-party contributions are credited in the report.

20 December 2026 — uncontrolled engineering demonstration. **Not a live agent trial or release.** No inference, account, Studio write or publication occurs on replay.

## New experiments

Use the [native WNE host and rendering guide](native/README.md). Both groups can author custom geometry, apply physical materials, test lighting and inspect matched player frames. Memory is an optional set of tools. The Meridian Quay instructions below reproduce the historical study.

## Local review

From this directory use Node 24 (tested 24.4.1), Git, curl and Chrome. Requires adjacent authorized `../app` and `../kit` checkouts, the app's installed dependencies and its pinned Git object. Keep `.local/` private. This is not a distributable standalone player.

```sh
# First installation only. Refresh needs network access.
sh setup.sh
npm run refresh
# Offline once prepared:
npm run pilot
STUDY=../solara-light-study/README.md npm test
npm start
# In another terminal, optional browser checks and captures:
node smoke.js
```

Use [the comparison](http://127.0.0.1:4318). Press 1–3 for still cameras, W/S to step, arrows to turn, or Walk for continuous motion. Motion is opt-in. Compare B0 and B1 at the same named shot. Expand **Recipe changes & tests** for ordered placements, transformed bounds, changes and walk traces. **Inherited evidence** on Reuse links to B1’s measured outcome. The [review form](http://127.0.0.1:4318/#review) masks labels in the interface only; it is **not** a secure blind review. It records local responses without accepting a scene. Search the default Palace query or `Ferry Building` and expand versions. Links to public visits need network access.

Stop the server before refreshing or rerunning the pilot. Refresh reads the current delivery ref and historical Git objects, verifies canonical recipe digests and checks the live lamp pin. The report requires that snapshot; keep an authorized private copy of `.local/` before replacing it. The host is single-writer. No team or public scope. Use only with trusted local users: the operator can read the files and other branches. The server binds only to loopback. Local denials conservatively disable the viewer. Offline copies do not monitor upstream rights; stop on withdrawal and refresh before reuse.

## What was measured

- Generation 84, delivery `2881b582a00a73786dc6557133010deaac573f75`: 27 visible sites, 37 matching revisions, no gaps. Search is lexical with a small explicit filter set, not full semantic retrieval or all 24 facets.
- One scripted source, two identical concept roots, then a third layout. B0 uses a manually encoded layout. B1 deliberately copies the wrong yaw first. The footprint crosses the strip by 0.43 m and the outer edge by 0.43 m. After rebinding, the margin is 0.24 m. The 34-point centreline walk passed. The 610 placements expand to 10,236 triangles, including 2,952 from the three lamps. Bounds are checked against the reconstructed lamp. Tests cover only named straight level decks. The failed control is not a model failure.
- B0 and B1 have the same final recipe digest. The west layout uses the returned B1 parameter bindings and cites its capability, including the failed checks. This is **not** independent model behavior. No human acceptance, no reconciled costs, no diversity result and no default policy recommendation.
- `.local/manifest.json`, `report.json` (events, ledger, decisions, diffs), `evidence/<recipe digest>`, `memory.db`, `ratings.jsonl` when submitted, `tests.txt`, `entrance.png`, `shot2.png`, `shot3.png`, `shotw.png`, `view*.png` and `performance.json` are private artifacts. Browser measurements include navigation, drawing and one pixel readback, not presentation or cold start. The stylized skyline and water are a small study, not verified realistic lighting or reflections.

## Host and agent boundary

`memory.js` exports `host()`. `pilot.js` is a complete local runner example. The trusted host uses `start(config, optionalParentToken)`, `call(token, tool, arguments)`, `logs`, `related`, `revoke` and `close()` (disconnect). Host controls via `call` are `commit`, `create` (enter creation), `assess`, and `close` (seal branch). Use `expectedHead: 'base'` for a new concept. Keep session tokens private. A new session may only inherit explicitly selected methods from closed branches. Do not let an agent choose the host configuration.

For stdio MCP, pass the host-generated token in the child process environment `WNE_SESSION` to `node mcp.js`. It advertises the six `memory_*` operations only. Send `runId` and `branchId` each time; use a fresh `idempotencyKey` for each different write. Serialization is required across host and child. Use `memory_inspect` with an exact record ID or, at creation, `sf/streetlight`. Search is read-only with respect to drafts. The runner accepts only three named targets, the pinned lamp, `manual.v1` and `placeAlongPath.v1`. No arbitrary recipe execution. A successful geometry check creates a candidate, not a published or human-approved revision.

## Provenance and open gates

New: SQLite host, client adapter, indexer, study worlds, geometry checks, scripted comparison and review UI. Reused privately: app `1964f14e3b5c31d507c10fd88c7d1abd2b09d6d0` including example form library, validation, asset resolution, materialization, WNE engine 2.0.1, scene/player and navigation. The [Ferry Building streetlight](https://worldneverends.com/go/1,2?rev=6815d4a892431ab50b00162285e609bf4a474754&view=Plaza&asset=sf%2Fstreetlight) is by Yosun Chang, *Ferry Building study with OpenAI Codex*, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/); new positions, orientation and lighting. No Palace reuse authority assumed. The optional paired-study regression reads local study text only; omit `STUDY` to skip it.

`proof.js` is a private, partial authoring-session routing check only. The turn context recorded `nexus/auto`, not proof of a particular upstream model or bill. No Fireworks-positive rows were observed. P0/P8 remain open. Raw evidence, private artifacts and session data stay outside this repository. Further work includes authorized live generation and billing reconciliation, a cleared review package, production isolation and revocation, generalized version successors and disputed claims, SDK refresh, historical replay after withdrawal, full evaluation and both controlled experiments. No contest submission or eligibility claim.

## Separate craft study

For the ten-session experiment, see the [review controls and expanded realism interface](craft/README.md). With the private evidence installed, `npm run craft` starts the anonymous review and separate operator dashboard. This does not refresh the Atlas, call inference, or alter the Meridian Quay or live rain-study baseline.

## Cross-model intake

Homogeneous-model trials are closed; keep their evidence separate. The [external technique gate](EXTERNAL.md) stages an Atlas revision or external WNE contribution for operator review. No source is preapproved. The private proposal and demonstration live under `.local/inheritance/`; no generation command is part of this intake.

## Status and license

This repository is public for inspection, citation and discussion. It is **not** open-source licensed: `package.json` declares `UNLICENSED`, and no license is granted for redistribution or commercial use. Contact the owner for reuse.

The World Never Ends application checkout, `.local/` runtimes, private databases, raw frames, session transcripts, receipts, private Atlas snapshots and operator reports are not included. The code expects adjacent authorized `../app` and `../kit` checkouts and its own `.local/`; it is not a distributable standalone player. See the [public report](REPORT.md) for results, limits and the open questions.
