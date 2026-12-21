import { test } from "node:test";
import assert from "node:assert/strict";
import { host, hash } from "./memory.js";
import { search } from "./search.js";
import { place, check } from "./quay.js";
import atlas from "./.local/atlas.json" with { type: "json" };
import { readFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
const { lamp, worlds } = atlas,
  params = { side: "right", offset: 1.5, stations: [3, 9, 15], clearWidthM: 2 };
const concept = {
  layout: "quay",
  focus: "tower",
  approach: "shore",
  materials: "stone",
  lighting: "dusk",
  protected: ["walk"],
  questions: [],
};
const config = {
  actor: "fixture",
  runId: "test",
  branchId: "one",
  policy: "staged",
  route: "north",
  brief: "three lamps",
};
function session(h, c = config, parent) {
  const t = h.start(c, parent);
  let seq = 0;
  return {
    t,
    send: (tool, a = {}) =>
      h.call(t, tool, {
        branchId: c.branchId,
        runId: c.runId,
        idempotencyKey: String(++seq),
        ...a,
      }),
  };
}
const commit = { expectedHead: "base", concept, idempotencyKey: "commit" };
test("pinned discovery, rights, versions, no silent fallback", () => {
  assert.equal(worlds.length, atlas.expected);
  const find = (query, required) =>
    search(worlds, lamp, { query, required }).candidates;
  const [a, b] = find("Palace of Fine Arts lagoon evening");
  assert.equal(a.view, "Lagoon");
  assert.equal(a.variant, "illumination");
  assert.equal(a.remaining, 13);
  assert.equal(b.view, "lagoon");
  assert.equal(b.remaining, 13679);
  assert.equal(b.variant, undefined);
  assert.match(b.rights, /No additional license/);
  assert.equal(b.rev, "2e37afa7e486db8cdaec602325f145d40eac9506");
  assert.equal(find("Ferry Building", { coord: "1,2" })[0].versions.length, 1);
  assert.equal(find("sf/streetlight")[0].asset.digest, lamp.digest);
  assert.deepEqual(find("London streetlight"), []);
  assert.deepEqual(find("streetlight", { location: "London" }), []);
  assert.deepEqual(find("Palace", { fps: 60 }), []);
});
test("rotated footprint, inherited height, overlap, edge and replay", () => {
  const a = place("north", params, lamp);
  assert.equal(check("north", a).pass, true);
  assert.deepEqual(a[0].position, [1.5, 0.45, -3]);
  assert.equal(hash(a), hash(place("north", params, lamp)));
  assert.equal(
    check(
      "north",
      a.map((p) => ({ ...p, yaw: 0 })),
    ).tests.strip,
    false,
  );
  a[0].position[1] = 0;
  assert.equal(check("north", a).tests.contact, false);
  assert.equal(check("north", [a[1], a[1], a[2]]).tests.separated, false);
  assert.equal(
    check("north", place("north", { ...params, offset: 1.99 }, lamp)).tests
      .supported,
    false,
  );
});
test("atomic checkpoint, stale head, isolation, derived denial and replay", async () => {
  const h = host(":memory:"),
    { send, t } = session(h);
  assert.deepEqual(
    (await send("memory_search", { query: "Ferry" })).data.candidates,
    [],
  );
  assert.equal((await send("memory_recall")).code, "stage_locked");
  assert.deepEqual(
    await send("memory_inspect", { pin: lamp.id }),
    await send("memory_inspect", { pin: "missing" }),
  );
  const root = await send("commit", commit);
  assert.equal(root.data.digest, hash(concept));
  assert.deepEqual(await send("commit", commit), root);
  assert.equal(
    (await send("commit", { ...commit, concept: {} })).code,
    "key_conflict",
  );
  assert.equal(
    (await send("commit", { ...commit, idempotencyKey: "other" })).code,
    "stale_target",
  );
  const one = session(
      h,
      { ...config, branchId: "independent", policy: "independent" },
      t,
    ),
    two = session(h, { ...config, branchId: "assisted" }, t);
  for (const arm of [one, two]) {
    assert.equal(h.state(arm.t).checkpoint, root.data.checkpoint);
    await arm.send("create");
  }
  assert.equal(
    (await two.send("memory_inspect", { pin: lamp.id })).data.digest,
    lamp.digest,
  );
  const args = {
    target: "north",
    operation: "manual.v1",
    assets: place("north", params, lamp),
    expectedHead: root.data.checkpoint,
    source: lamp,
  };
  assert.equal(
    (await one.send("memory_apply", { ...args, expectedHead: "bad" })).code,
    "stale_target",
  );
  assert.equal(
    (
      await one.send("memory_apply", {
        ...args,
        source: { ...lamp, digest: "bad" },
      })
    ).code,
    "pin_mismatch",
  );
  assert.equal((await one.send("memory_apply", args)).data.checks.pass, true);
  assert.equal(h.state(one.t).pending, undefined);
  const write = { ...args, dryRun: false, idempotencyKey: "apply" },
    r = await one.send("memory_apply", write);
  assert.deepEqual(await one.send("memory_apply", write), r);
  const { candidate } = r.data;
  assert.equal(
    (await two.send("memory_inspect", { pin: candidate })).code,
    "not_available",
  );
  assert.equal(h.related(one.t, candidate).length, 2);
  const { data } = await one.send("memory_evaluate", { candidate });
  assert.ok(data.pass);
  await one.send("assess", { assessment: "self" });
  const saved = await one.send("memory_remember", {
    parameters: params,
    evidence: data.evidence,
    claim: "perfect",
  });
  assert.equal(saved.data.verification, "reported");
  assert.throws(() => session(h, { ...config, inputs: [saved.data.id] }));
  await one.send("close");
  const next = session(h, { ...config, inputs: [saved.data.id] });
  assert.equal(
    (await next.send("memory_inspect", { pin: saved.data.id })).code,
    "not_available",
  );
  await next.send("commit", commit);
  assert.equal(
    (await next.send("memory_recall", { maxContextTokens: 1 })).code,
    "budget_exceeded",
  );
  assert.equal(
    (await next.send("memory_recall")).data.candidates[0].id,
    saved.data.id,
  );
  h.revoke(h.state(one.t).key);
  assert.equal((await next.send("memory_recall")).code, "not_available");
  assert.equal((await one.send("memory_apply", write)).code, "not_available");
  h.revoke(lamp.rev);
  assert.equal((await send("commit", commit)).code, "not_available");
  h.close();
});
test("MCP stdio publishes seven tools, no host controls", () => {
  const h = host(),
    token = h.start({ ...config, policy: "immediate" });
  h.close();
  const input = [
    { id: 1, method: "tools/list" },
    {
      id: 2,
      method: "tools/call",
      params: {
        name: "memory_search",
        arguments: { ...config, query: "sf/streetlight" },
      },
    },
  ]
    .map((m) => JSON.stringify({ jsonrpc: "2.0", ...m }))
    .join("\n");
  const p = spawnSync(process.execPath, ["mcp.js"], {
    input,
    env: { ...process.env, WNE_SESSION: token },
    encoding: "utf8",
  });
  assert.equal(p.status, 0, p.stderr);
  const [list, search] = p.stdout.trim().split("\n").map(JSON.parse);
  assert.equal(list.result.tools.length, 7);
  assert.equal(
    search.result.structuredContent.data.candidates[0].asset.id,
    lamp.id,
  );
});
test(
  "paired observation cannot support a single material cost, nighttime test or portable patch",
  { skip: !process.env.STUDY },
  async () => {
    const { pairedStudy } = await import("./claims.js");
    const { observation, supports } = pairedStudy(process.env.STUDY);
    assert.ok(supports(observation));
    for (const comparison of [
      "wet asphalt only",
      "nighttime transfer",
      "portable patch",
    ])
      assert.equal(supports({ ...observation, comparison }), false);
  },
);

test("live host: only sealed, passing evidence crosses sessions after a checkpoint", async () => {
  const h = host(":memory:", { live: true });
  const cfg = { ...config, route: "street" };
  const publish = async (pass) => {
    const s = session(h, cfg);
    const attempts = [
      {
        generator: hash("test"),
        usage: null,
        recipe: hash("artifact"),
        tests: { pass, summary: { walk: pass } },
      },
    ];
    const contribution = { technique: { name: "test-only" } };
    assert.throws(() => h.recordLive(s.t, attempts, contribution));
    await s.send("commit", commit);
    await s.send("create");
    const id = h.recordLive(s.t, attempts, contribution);
    assert.throws(() => h.recordLive(s.t, attempts, contribution));
    return id;
  };
  assert.equal(await publish(false), null);
  const id = await publish(true);
  const staged = session(h, { ...cfg, inputs: [id] }),
    control = session(h, { ...cfg, policy: "independent", inputs: [id] });
  for (const arm of [staged, control]) {
    assert.equal((await arm.send("memory_recall")).code, "stage_locked");
    await arm.send("commit", commit);
  }
  assert.equal((await control.send("memory_recall")).code, "stage_locked");
  const candidate = (await staged.send("memory_recall")).data.candidates[0];
  assert.equal(candidate.id, id);
  assert.equal(candidate.payload.verification, "reported");
  h.revoke(candidate.payload.evidence);
  assert.equal((await staged.send("memory_recall")).code, "not_available");
  h.close();
});

test("court refinements fork one unexposed checkpoint with the correct task facts", async () => {
  const h = host(":memory:", { live: true });
  const cfg = { ...config, route: "court" };
  const parent = session(h, cfg);
  const root = await parent.send("commit", commit);
  for (const policy of ["independent", "staged"]) {
    const arm = session(h, { ...cfg, branchId: policy, policy }, parent.t);
    const result = await arm.send("memory_inspect", {
      pin: root.data.checkpoint,
    });
    assert.equal(result.data.payload.exposed, false);
    assert.equal(result.data.payload.digest, root.data.digest);
    assert.deepEqual(result.data.payload.facts, {
      clearWidthM: 1.2,
      minLengthM: 10,
    });
  }
  h.close();
});

test("recall ranks inherited capabilities by intent and WNE diagnostics", async () => {
  const h = host(":memory:", { live: true });
  const cfg = { ...config, route: "street" };
  const seal = async (branch, technique) => {
    const arm = session(h, { ...cfg, branchId: branch });
    await arm.send("commit", commit);
    await arm.send("create");
    return h.recordLive(
      arm.t,
      [
        {
          generator: branch,
          usage: null,
          recipe: hash(branch),
          tests: { pass: true, summary: { diagnostic: branch } },
        },
      ],
      { technique },
    );
  };
  const palm = await seal("palm", {
    name: "Palm crown",
    procedure:
      "Curve each frond around a shared axis and leave irregular windows of air.",
    conditions: "Potted indoor planting.",
  });
  const roof = await seal("roof", {
    name: "Roof truss economy",
    procedure:
      "Keep the arch silhouette and lower chord high while reducing repeated rivets.",
    conditions: "Repeated architectural truss members.",
  });
  const next = session(h, { ...cfg, branchId: "next", inputs: [palm, roof] });
  await next.send("commit", commit);
  await next.send("create");
  const byIntent = await next.send("memory_recall", {
    intent: "Build one lightweight roof truss and reduce repeated rivet cost",
  });
  assert.equal(byIntent.data.candidates[0].id, roof);
  const bySignal = await next.send("memory_recall", {
    intent: "Reduce the geometry cost",
    signals: [
      "Compare repeated triangle share with peak opaque coverage for repeated members.",
    ],
  });
  assert.equal(bySignal.data.candidates[0].id, roof);
  await next.send("memory_feedback", {
    capability: roof,
    outcome: "helpful",
    notes: "Visible arch improved with fewer repeated details.",
  });
  await next.send("memory_feedback", {
    capability: palm,
    outcome: "unhelpful",
  });
  const byHistory = await next.send("memory_recall");
  assert.equal(byHistory.data.candidates[0].id, roof);
  h.close();
});
