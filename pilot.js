import { host, hash } from "./memory.js";
import { routes, place } from "./quay.js";
import { writeFileSync } from "node:fs";
import assert from "node:assert/strict";
const h = host(),
  { lamp, delivery, generation, gaps, visible, expected } = h.atlas;
const source = { id: lamp.id, rev: lamp.rev, digest: lamp.digest };
const parameters = {
  side: "right",
  offset: 1.5,
  stations: [3, 9, 15],
  clearWidthM: 2,
};
const brief =
  "Design a waterfront promenade at dusk with a distinctive skyline, a continuous two-metre walk and three globe lamps along one side.";
const manifest = {
  brief,
  delivery,
  generation,
  gaps,
  visible,
  expected,
  source,
  controlled: false,
  model: null,
  budget: null,
  acceptance:
    "All mandatory checks, playable preview and blind human pass on fidelity, contact and lighting",
  evaluator: "quay.v1",
  A: {
    brief: "Rainy commercial street at dusk",
    arms: ["independent", "immediate", "staged"],
    status: "pending",
  },
  B: { arms: ["independent", "staged"], status: "scripted replay only" },
};
writeFileSync(".local/manifest.json", JSON.stringify(manifest, null, 2));
const report = {
  manifest,
  lamp,
  branches: [],
  accepted: 0,
  costUsd: null,
  ledger: [],
};
function session(route, branchId, policy, inputs = [], parent) {
  const config = {
    runId: "pilot-" + route,
    branchId,
    actor: "fixture-" + branchId,
    route,
    policy,
    inputs,
    brief,
  };
  const token = h.start(config, parent);
  let n = 0;
  async function call(tool, args = {}) {
    const response = await h.call(token, tool, {
      ...args,
      runId: config.runId,
      branchId,
      idempotencyKey: String(++n),
    });
    assert.equal(response.status, "ok", tool + ": " + response.code);
    return response.data;
  }
  return { token, call, config };
}
async function commit(s) {
  const route = s.config.route,
    concept = {
      layout: "Straight basalt quay · " + route,
      focus: "Stepped lantern towers",
      approach: "Centreline from shore",
      materials: "Stone, brass, dark water",
      lighting: "Violet dusk and warm lamps",
      protected: ["Entrance camera", "Two-metre strip", "Skyline"],
      questions: ["Can all three bases fit?"],
    };
  return {
    ...(await s.call("commit", { concept, expectedHead: "base" })),
    concept,
  };
}
async function trial(s, root, method, control = false) {
  const { token, config, call } = s,
    route = config.route;
  const inherited = method
    ? (await call("memory_recall", { intent: brief })).candidates[0]
    : null;
  if (method) assert.equal(inherited.id, method);
  await call("create");
  const attempts = [];
  async function attempt(bad) {
    const args = {
      target: route,
      expectedHead: root.checkpoint,
      source,
      dryRun: false,
      summary: bad
        ? "Seeded control: inherited yaw"
        : method
          ? "Rebind elevation and heading"
          : "Scripted manual positions",
    };
    if (method && !bad)
      Object.assign(args, {
        method,
        operation: "placeAlongPath.v1",
        parameters: inherited.payload.parameters,
      });
    else
      Object.assign(args, {
        operation: "manual.v1",
        assets:
          route === "north"
            ? [3, 9, 15].map((s) => ({
                ...source,
                position: [1.5, 0.45, -s],
                yaw: bad ? 0 : Math.PI / 2,
              }))
            : place(route, parameters, lamp),
      });
    const edit = await call("memory_apply", args),
      result = await call("memory_evaluate", { candidate: edit.candidate });
    assert.equal(result.pass, !bad);
    attempts.push({ args, edit, result });
    return result;
  }
  if (control) await attempt(true);
  const result = await attempt(false);
  await call("assess", {
    assessment: "Functional checks only. Visual review pending.",
  });
  const contribution = await call("memory_remember", {
    parameters,
    evidence: result.evidence,
  });
  await call("close");
  const events = h.logs(token);
  report.ledger.push(
    ...events.map(({ branchId, tool, seq, elapsedMs, usage }) => ({
      branchId,
      tool,
      seq,
      elapsedMs,
      ...usage,
    })),
  );
  report.branches.push({
    config,
    root,
    inherited,
    attempts,
    contribution,
    events,
  });
  console.log(config.branchId, result.digest, result.walk.steps);
  return contribution.id;
}
const first = session("east", "Source", "staged"),
  method = await trial(first, await commit(first));
const parent = session("north", "Root", "staged", [method]),
  root = await commit(parent);
report.rootEvents = h.logs(parent.token);
report.ledger.push(
  ...report.rootEvents.map(({ branchId, tool, seq, elapsedMs, usage }) => ({
    branchId,
    tool,
    seq,
    elapsedMs,
    ...usage,
  })),
);
await trial(
  session("north", "B0", "independent", [method], parent.token),
  root,
);
const repair = await trial(
  session("north", "B1", "staged", [method], parent.token),
  root,
  method,
  true,
);
const last = session("west", "Reuse", "staged", [repair]);
await trial(last, await commit(last), repair);
report.ledger.push(
  ...["indexing", "storage", "human review", "authoring"].map((tool) => ({
    tool,
    costUsd: null,
    basis: "unknown",
  })),
);
writeFileSync(".local/report.json", JSON.stringify(report, null, 2));
h.close();
