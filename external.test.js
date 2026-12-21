import test from "node:test";
import assert from "node:assert/strict";
import { hash, host } from "./memory.js";
import { stageExternal } from "./external.js";
// Invented metadata and placeholder bytes exercise the gate, not visual evidence.
function fixture() {
  const recipe = {
    coord: "9,8",
    credit: "Studio",
    rights: "private",
    citation: {
      authors: ["Example"],
      ai: [
        {
          name: "External Studio",
          model: "model-version-9",
          role: "Fenestration",
        },
      ],
    },
    views: { Front: [0, 1, 2, 3, 4], Side: [4, 2, 1, 3, 0] },
    objects: [["window", "metal", 0, 1, 2, 1, 1, 1]],
    programs: { window: "DATA NEVER SENT TO THE MODEL" },
  };
  return {
    origin: "external",
    recipe,
    contributor: 0,
    revision: "rev-12",
    expectedDigest: hash(recipe),
    anchors: [{ index: 0, shape: "window" }],
    frames: Object.entries(recipe.views).map(([view, pose], i) => ({
      revision: "rev-12",
      view,
      pose,
      bytes: Buffer.alloc(48, i),
      observation: "Test observation.",
    })),
    technique: {
      name: "Test detail",
      procedure: "Measure the reveal.",
      conditions: "Test only",
      exclusions: "No transfer.",
    },
  };
}
function receipt(x) {
  return {
    digest: stageExternal(x).reviewDigest,
    reviewer: "Test operator",
    basis: "Unit test",
    scope: "private-technique-only",
    sourceReviewed: true,
    approved: true,
    rightsChecked: true,
  };
}
test("outside data is not a grant and changes invalidate approval", () => {
  const x = fixture();
  const record = receipt(x);
  const h = host(":memory:", { live: true, externalAuthority: () => record });
  const reject = (change) => {
    const f = fixture();
    change(f);
    assert.throws(() => h.importExternal(f));
  };
  reject((f) => (f.recipe.credit = "new"));
  reject((f) => (f.frames[0].revision = "new"));
  reject((f) => (f.frames[0].pose = [0, 0, 0, 0, 0]));
  reject((f) => (f.frames[0].bytes = f.frames[1].bytes));
  reject((f) => (f.frames[0].bytes[0] = 8));
  reject((f) => (f.technique.procedure = "replacement"));
  reject((f) => (f.origin = "atlas"));
  reject((f) => (f.anchors[0].shape = "other"));
  record.approved = false;
  assert.throws(() => h.importExternal(x));
  record.approved = true;
  record.rightsChecked = false;
  assert.throws(() => h.importExternal(x));
  h.close();
  const closed = host(":memory:", { live: true });
  assert.throws(() => closed.importExternal({ ...x, approved: true }));
  closed.close();
});
test("external import is private, selective, idempotent, gated and revocable", async () => {
  const x = fixture(),
    approval = receipt(x),
    h = host(":memory:", { live: true, externalAuthority: () => approval });
  const id = h.importExternal(x);
  assert.equal(h.importExternal(x), id);
  const base = {
    runId: "test",
    branchId: "root",
    actor: "user",
    brief: "Study",
    policy: "staged",
    route: "street",
    inputs: [id],
  };
  const root = h.start(base);
  const call = (t, tool, args = {}) =>
    h.call(t, tool, { runId: "test", branchId: h.state(t).branchId, ...args });
  assert.throws(() => h.start({ ...base, policy: "immediate" }));
  assert.equal((await call(root, "memory_recall")).code, "stage_locked");
  assert.equal(
    (await call(root, "memory_inspect", { pin: id })).code,
    "not_available",
  );
  const write = {
    expectedHead: "base",
    concept: {
      layout: "a",
      focus: "b",
      approach: "c",
      materials: "d",
      lighting: "e",
      protected: ["a"],
      questions: [],
    },
    idempotencyKey: "commit",
  };
  await call(root, "commit", write);
  const control = h.start(
      { ...base, policy: "independent", branchId: "C" },
      root,
    ),
    enabled = h.start({ ...base, branchId: "M" }, root);
  assert.equal((await call(control, "memory_recall")).code, "stage_locked");
  assert.equal(
    (await call(control, "memory_inspect", { pin: id })).code,
    "not_available",
  );
  assert.deepEqual(
    (await call(enabled, "memory_search", { query: "Ferry" })).data.candidates,
    [],
  );
  assert.deepEqual(
    (await call(enabled, "memory_recall", { pins: [] })).data.candidates,
    [],
  );
  const data = (
    await call(enabled, "memory_recall", { pins: [id], maxContextTokens: 3000 })
  ).data;
  assert.equal(data.candidates[0].payload.producer.model, "model-version-9");
  assert.equal(data.candidates[0].id, id);
  assert.doesNotMatch(JSON.stringify(data), /DATA NEVER/);
  assert.equal(
    (
      await call(enabled, "memory_inspect", {
        pin: data.candidates[0].payload.evidence,
      })
    ).code,
    "not_available",
  );
  approval.approved = false;
  assert.equal((await call(enabled, "memory_recall")).code, "not_available");
  assert.equal((await call(root, "commit", write)).code, "not_available");
  approval.approved = true;
  h.revoke("rev-12");
  assert.equal(
    (await call(enabled, "memory_inspect", { pin: id })).code,
    "not_available",
  );
  assert.throws(() => h.importExternal(x));
  h.close();
});

import { existsSync, readFileSync } from "node:fs";
import { inspectX01, crossReview } from "./craft/cross.mjs";
test(
  "private X01 review verifies image and recipe pins and rejects altered evidence",
  { skip: !existsSync(".local/inheritance/candidate.json") },
  () => {
    const read = (f) => JSON.parse(readFileSync(".local/" + f));
    const revision = read("craft/audit.json").agents["5C"].revisions[2];
    const record = crossReview("", revision);
    for (const view of [...record.source, ...record.target])
      assert(crossReview(view, revision).length > 0);
    assert.throws(() => crossReview("../recipe", revision));
    const packet = read("inheritance/candidate.json"),
      atlas = read("atlas.json"),
      recipe = read("craft/5C/v3.recipe");
    const check = () => inspectX01(packet, atlas, recipe, revision);
    assert(check().sections.length > 0);
    assert.throws(() =>
      inspectX01(packet, { ...atlas, worlds: [] }, recipe, revision),
    );
    assert.throws(() =>
      inspectX01(packet, atlas, { ...recipe, title: "different" }, revision),
    );
    packet.proposal.technique.name += " altered";
    assert.throws(check);
    revision.frames.Contact.sha256 = "0".repeat(64);
    assert.throws(() => crossReview("Contact", revision));
  },
);
