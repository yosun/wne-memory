import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { hash, host } from "../memory.js";
import { connect } from "./optional-memory.mjs";
import { clayEvidence, diagnosticSummary } from "./diagnostic.mjs";

const digest = hash("sample world");
const technique = {
  name: "Surface or geometry?",
  procedure: "Compare finished edges with the same camera in Clay.",
  conditions: "A visible discontinuity in the outline.",
};
const review = {
  ...technique,
  question: "Does the edge disappear?",
  predicted: true,
  observed: false,
  finding: "The step persists.",
  correction: "Inspect the modeled joint.",
  limits: "Single view.",
  privateNote: "DO NOT TRANSFER",
};
// Synthetic bytes for testing pinning and transport only.
const frame = (n) => ({
  type: "image",
  mimeType: "image/jpeg",
  data: Buffer.concat([
    Buffer.from([255, 216]),
    Buffer.alloc(64, n),
    Buffer.from([255, 217]),
  ]).toString("base64"),
});
const render = {
  digest,
  stack: { app: "a".repeat(40), kit: "b".repeat(40) },
  capture: {
    study: "clay",
    software: false,
    time: 3.93,
    views: [
      { name: "Side", pose: [0, 1, 2, 0, 0], width: 960, height: 480, fov: 65 },
    ],
  },
  order: ["after:Side", "clay:Side"],
  frames: [frame(1), frame(2)],
};
test("evidence binds the ordered pair, camera, prediction and inconclusive results", () => {
  const original = clayEvidence(render, "Side", review);
  for (const [observed, outcome] of [
    [null, "inconclusive"],
    [true, "supported"],
    [false, "refuted"],
  ]) {
    const data = clayEvidence(render, "Side", { ...review, observed });
    assert.equal(diagnosticSummary(data, technique).outcome, outcome);
    assert.equal(hash(data) === hash(original), observed === false);
  }
  assert.notEqual(
    hash(
      clayEvidence({ ...render, frames: [frame(3), frame(2)] }, "Side", review),
    ),
    hash(original),
  );
  for (const invalid of [
    { before: digest },
    { order: [...render.order].reverse() },
    { frames: [frame(2)] },
    { capture: { ...render.capture, study: "local" } },
  ])
    assert.throws(() =>
      clayEvidence({ ...render, ...invalid }, "Side", review),
    );
  for (const bad of [
    { observed: "false" },
    { correction: "" },
    { outcome: "supported" },
  ])
    assert.throws(() => clayEvidence(render, "Side", { ...review, ...bad }));
});
test("reviewed diagnosis survives sealed native handoff without privileges or private evidence", async (t) => {
  const dir = mkdtempSync(join(tmpdir(), "wne-diagnostic-")),
    database = join(dir, "study.sqlite");
  const m = host(database, { live: true });
  t.after(() => {
    m.close();
    rmSync(dir, { recursive: true, force: true });
  });
  const config = {
    actor: "tester",
    route: "court",
    runId: "review",
    brief: "Test",
    policy: "staged",
  };
  const session = (branchId, inputs = [], policy = "staged") => {
    const token = m.start({ ...config, branchId, inputs, policy });
    const call = (tool, body = {}) =>
      m.call(token, tool, {
        runId: config.runId,
        branchId,
        idempotencyKey: tool,
        ...body,
      });
    const commit = async () =>
      assert.equal(
        (
          await call("commit", {
            expectedHead: "base",
            concept: {
              layout: "space",
              focus: "joint",
              approach: "walk",
              materials: "stone",
              lighting: "day",
              protected: ["walk"],
              questions: [],
            },
          })
        ).status,
        "ok",
      );
    return { token, call, commit };
  };
  const s = session("source");
  const evidence = clayEvidence(render, "Side", review);
  const adapter = connect({
    token: s.token,
    database,
    resolveEvidence: () => evidence,
  });
  t.after(() => adapter.close());
  const request = {
    ...technique,
    digest,
    evidence: hash(evidence),
    idempotencyKey: "save",
  };
  const submit = (extra = {}) =>
    adapter.call("memory_remember", { ...request, ...extra });
  assert.equal((await submit()).structuredContent.code, "stage_locked");
  await s.commit();
  await s.call("create");
  await assert.rejects(submit({ measurement: evidence }));
  await assert.rejects(submit({ outcome: "supported" }));
  await assert.rejects(submit({ evidence: hash("other") }));
  assert.equal(
    (await submit({ procedure: "Fake procedure" })).structuredContent.code,
    "pin_mismatch",
  );
  const saved = await submit();
  assert.deepEqual(saved, await submit());
  const { id, outcome } = saved.structuredContent.data;
  assert.equal(outcome, "refuted");
  assert.throws(() => session("early", [id]));
  await s.call("close");
  assert.throws(() => session("bypass", [id], "immediate"));
  const enabled = session("enabled", [id]),
    control = session("control", [id], "independent");
  assert.equal((await enabled.call("memory_recall")).code, "stage_locked");
  assert.equal(
    (await enabled.call("memory_inspect", { pin: id })).status,
    "error",
  );
  await enabled.commit();
  await control.commit();
  assert.equal((await control.call("memory_recall")).code, "stage_locked");
  assert.equal(
    (await enabled.call("memory_recall", { maxContextTokens: 20 })).code,
    "budget_exceeded",
  );
  const reply = await enabled.call("memory_recall", {
    intent: "edge discontinuity",
  });
  const record = reply.data.candidates[0];
  assert.equal(record.payload.diagnostic.outcome, "refuted");
  assert.equal(record.payload.diagnostic.correction, review.correction);
  assert.equal(record.payload.evidenceDigest, hash(evidence));
  assert.equal(record.payload.verification, "host-reviewed");
  assert.doesNotMatch(JSON.stringify(reply), /DO NOT TRANSFER/);
  assert.equal(
    (await enabled.call("memory_inspect", { pin: record.payload.evidence }))
      .status,
    "error",
  );
  m.revoke(record.payload.diagnostic.frames.clay);
  assert.equal((await enabled.call("memory_recall")).status, "error");
  assert.equal((await submit()).isError, true);
});
