import { test } from "node:test";
import assert from "node:assert/strict";
import { nativeHost } from "./host.mjs";
import { sendVerified } from "./transport.mjs";
import { connect } from "./optional-memory.mjs";
import { host } from "../memory.js";
import { encodeDraftCall } from "../.local/native/platform/server/draft-transport.mjs";
import { readFileSync, rmSync } from "node:fs";
import { randomUUID } from "node:crypto";
test("opaque save and edit round-trip the real Nexus sculpture; control has identical WNE surface", async (t) => {
  const stage = randomUUID(),
    h = nativeHost(stage);
  t.after(() => rmSync(h.dir, { recursive: true, force: true }));
  const db = h.dir + "study.db",
    m = host(db, { live: true });
  process.env.WNE_MEMORY_DB = db;
  process.env.WNE_SESSION = m.start({
    actor: "test",
    runId: "test",
    branchId: "test",
    brief: "test",
    route: "court",
    policy: "staged",
  });
  const memory = connect();
  t.after(() => {
    memory.close();
    m.close();
  });
  const extended = nativeHost(stage, { memory });
  const list = async (c) =>
    (await c.rpc({ jsonrpc: "2.0", method: "tools/list", id: 1 })).result.tools;
  const native = await list(h),
    augmented = await list(extended);
  assert.equal(native.length, 18);
  assert.ok(native.some((tool) => tool.name === "render_draft"));
  assert.deepEqual(
    augmented.filter((t) => !t.name.startsWith("memory_")),
    native,
  );
  assert.equal(augmented.length, 22);
  await assert.rejects(extended.call("memory_recall", {}), /stage_locked/);
  const dir = new URL("../.local/native/smoke/", import.meta.url),
    { digest, detailPlan } = JSON.parse(
      readFileSync(new URL("head.json", dir)),
    ),
    recipe = JSON.parse(readFileSync(new URL(digest + ".json", dir)));
  const args = {
    coord: recipe.coord,
    recipe,
    authoring: { mode: "original" },
    detailPlan,
    contribution: recipe.citation.ai[0],
  };
  const encoded = await encodeDraftCall("save_draft", args);
  for (const data of [
    { ...encoded, argumentsJson: "{}" },
    { ...encoded, argumentsJson: encoded.argumentsJson.slice(0, -10) },
    { ...encoded, ...args },
    { ...args, recipe: {} },
  ])
    await assert.rejects(h.call("save_draft", data));
  assert.equal((await h.call("my_drafts")).drafts.length, 0);
  const a = await sendVerified(h, "save_draft", JSON.stringify(args), recipe);
  assert.equal(a.digest, digest);
  const { behaviors, variants } = (await h.call("creator_guide", {})).behaviors.example;
  const changes = {
    variants,
    behaviors,
    title: "Round trip • 星",
    programs: {
      ...recipe.programs,
      bloom: recipe.programs.bloom + '\n// test: \\"\\"',
    },
  };
  const args2 = {
    id: a.id,
    previous: a.digest,
    changes,
    authoring: args.authoring,
    detailPlan,
    contribution: args.contribution,
  };
  await assert.rejects(
    sendVerified(extended, "edit_draft", args2, recipe),
    /digest mismatch/,
  );
  const b = await sendVerified(extended, "edit_draft", JSON.stringify(args2), {
    ...recipe,
    ...changes,
  });
  assert.notEqual(b.digest, a.digest);
  const read = await extended.call("read_draft", {
    id: a.id, digest: b.digest, field: "behaviors",
  });
  assert.deepEqual(read.slice.value, behaviors);
  await assert.rejects(
    extended.call("edit_draft", {
      ...args2, previous: b.digest, changes: { variants: {} },
    }),
    /Unknown variant/,
  );
  await assert.rejects(h.call("edit_draft", args2), /Stale/);
  const bad = {
    ...args2,
    previous: b.digest,
    changes: {
      objects: [["box", Object.keys(recipe.materials)[0], 0, 0, 0, 1, 1, 1]],
    },
  };
  await assert.rejects(h.call("edit_draft", bad), /stock shapes/);
  assert.equal(h.draft(a.id).head, b.digest);
  console.log("canonical save/edit:", a.digest, b.digest);
});
test("optional private notes bind evidence and never mutate a WNE draft", async (t) => {
  const h = nativeHost(randomUUID()),
    database = h.dir + "memory.db";
  const m = host(database, { live: true });
  const args = { runId: "test", branchId: "one" },
    token = m.start({
      ...args,
      actor: "author",
      policy: "independent",
      route: "court",
      brief: "Private note",
    });
  const { hash } = await import("../memory.js");
  const digest = hash("pinned world"),
    measurement = { digest, walk: "pending" };
  const addon = connect({
    token,
    database,
    resolveEvidence: (d) => (d === digest ? measurement : null),
  });
  t.after(() => {
    addon.close();
    m.close();
    rmSync(h.dir, { recursive: true, force: true });
  });
  for (const [tool, a] of [
    [
      "commit",
      {
        expectedHead: "base",
        concept: {
          layout: "A",
          focus: "B",
          approach: "C",
          materials: "D",
          lighting: "E",
          protected: ["walk"],
          questions: [],
        },
      },
    ],
    ["create", {}],
  ])
    assert.equal(
      (await m.call(token, tool, { ...args, ...a, idempotencyKey: tool }))
        .status,
      "ok",
    );
  const req = {
    digest,
    evidence: hash(measurement),
    idempotencyKey: "note",
    name: "indexing",
    procedure: "Check origin",
    conditions: "one test",
  };
  await assert.rejects(
    addon.call("memory_remember", { ...req, evidence: "0".repeat(64) }),
  );
  const send = () => addon.call("memory_remember", req);
  const saved = await send();
  assert.equal(saved.structuredContent.data.verification, "reported");
  assert.deepEqual(await send(), saved);
  assert.equal((await h.call("my_drafts")).drafts.length, 0);
  assert.equal((await send()).isError, false);

  // Sealing a native-note session makes its capability selectively
  // inheritable. This is the missing bridge from render_draft to a new author.
  await m.call(token, "close", {
    ...args,
    idempotencyKey: "close",
  });
  const nextToken = m.start({
    ...args,
    actor: "author",
    branchId: "two",
    policy: "staged",
    route: "court",
    brief: "Private note",
    inputs: [saved.structuredContent.data.id],
  });
  const next = {
    expectedHead: "base",
    concept: {
      layout: "A",
      focus: "B",
      approach: "C",
      materials: "D",
      lighting: "E",
      protected: ["walk"],
      questions: [],
    },
    idempotencyKey: "next-commit",
  };
  const nextArgs = { ...args, branchId: "two" };
  await m.call(nextToken, "commit", { ...nextArgs, ...next });
  await m.call(nextToken, "create", {
    ...nextArgs,
    idempotencyKey: "next-create",
  });
  const recalled = await m.call(nextToken, "memory_recall", {
    ...nextArgs,
    intent: "Check origin",
  });
  assert.equal(recalled.data.candidates[0].id, saved.structuredContent.data.id);

  // Revoking the pinned draft digest cuts off the dependent capability.
  m.revoke(digest);
  assert.equal((await send()).isError, true);
  assert.equal(
    (await m.call(nextToken, "memory_recall", { ...nextArgs })).code,
    "not_available",
  );
});
