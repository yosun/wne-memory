import { test } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { rmSync } from "node:fs";
import example from "../.local/native/platform/public/example.json" with { type: "json" };
import { host } from "../memory.js";
import { nativeHost } from "./host.mjs";
import { connect } from "./optional-memory.mjs";

function stage(t) {
  const name = randomUUID();
  const h = nativeHost(name, { catalogEnabled: false });
  t.after(() => rmSync(h.dir, { recursive: true, force: true }));
  return { name, h };
}

function withMemory(t, { name, h }) {
  const database = h.dir + "test.db";
  const service = host(database, { live: true });
  const token = service.start({
    actor: "author",
    runId: "render",
    branchId: "test",
    route: "court",
    policy: "staged",
    brief: "Check the day and night views of Sun Dial.",
  });
  const memory = connect({ database, token });
  t.after(() => {
    memory.close();
    service.close();
  });
  return nativeHost(name, { catalogEnabled: false, memory });
}

const pin = ({ id, digest }) => ({ id, digest });
const authoring = { mode: "original" };

async function revisions(h) {
  const first = pin(
    await h.call("save_draft", {
      coord: example.coord,
      recipe: example,
      authoring,
    }),
  );
  const { variants, behaviors } = (await h.call("creator_guide")).behaviors
    .example;
  const second = pin(
    await h.call("edit_draft", {
      id: first.id,
      previous: first.digest,
      changes: { variants, behaviors },
      authoring,
    }),
  );
  const last = pin(
    await h.call("edit_draft", {
      id: first.id,
      previous: second.digest,
      authoring,
      changes: {
        lighting: { preset: "golden" },
        materials: { ...example.materials, clay: "#114477" },
        surfaces: {
          ...example.surfaces,
          clay: { ...example.surfaces.clay, kind: "plain" },
        },
      },
    }),
  );
  return { first, second, last };
}

async function tool(h) {
  const { result } = await h.rpc({
    jsonrpc: "2.0",
    id: 1,
    method: "tools/list",
  });
  const tools = result.tools.filter((item) => item.name === "render_draft");
  assert.equal(tools.length, 1);
  return tools[0];
}

test("render_draft is available with or without optional Memory", async (t) => {
  const s = stage(t);
  for (const reserved of [undefined, "platform", "KIT", "../other"])
    assert.throws(() => nativeHost(reserved), /Bad stage/);
  const native = await tool(s.h);
  assert.deepEqual(await tool(withMemory(t, s)), native);
  assert.equal(native.inputSchema.additionalProperties, false);
  assert.deepEqual([...native.inputSchema.required].sort(), ["digest", "id"]);
});

test("render_draft rejects foreign pins, invalid studies and extra fields before rendering", async (t) => {
  const { h } = stage(t);
  const other = stage(t);
  const { first, second, last } = await revisions(h);
  const sibling = pin(
    await h.call("save_draft", {
      coord: "2,-1",
      recipe: { ...example, coord: "2,-1" },
      authoring,
    }),
  );
  const foreign = /revision unavailable/i;
  await assert.rejects(other.h.call("render_draft", last), foreign);
  for (const [args, reason] of [
    [{ id: last.id }, /digest/i],
    [{ digest: last.digest }, /draft ID/i],
    [{ ...last, digest: "0".repeat(64) }, foreign],
    [{ ...last, digest: "../head.json" }, /digest/i],
    [{ ...last, digest: sibling.digest }, foreign],
    [{ ...last, before: sibling.digest }, foreign],
    [{ ...last, before: last.digest }, /distinct/i],
    [{ ...last, before: "invalid" }, /digest/i],
    [{ ...last, stage: other.name }, /unknown fields/i],
    [{ ...last, path: "/tmp/world.json" }, /unknown fields/i],
    [{ ...last, recipe: example }, /unknown fields/i],
    [{ ...last, names: ["reverse", "reverse"] }, /distinct/i],
    [{ ...last, names: ["missing"] }, /camera/i],
    [{ ...last, names: "reverse" }, /views/i],
    [{ ...last, study: "other" }, /lighting/i],
    [{ ...last, study: "lighting", before: second.digest }, /single digest/i],
    [{ ...last, study: "clay", before: second.digest }, /single digest/i],
    [{ ...last, study: "isolate" }, /before/i],
    [{ ...last, study: "local" }, /before/i],
    [{ ...last, variant: "unknown" }, /variant/i],
    [{ ...first, variant: "night" }, /variant/i],
    [{ ...last, variant: "night", before: first.digest }, /variant/i],
  ]) {
    await assert.rejects(h.call("render_draft", args), reason);
  }
  assert.equal(h.draft(last.id).head, last.digest);
  assert.equal(h.draft(sibling.id).head, sibling.digest);
});

async function render(h, args) {
  const { result } = await h.rpc({
    jsonrpc: "2.0",
    id: 2,
    method: "tools/call",
    params: { name: "render_draft", arguments: args },
  });
  assert.ok(!result.isError, result.content[0].text);
  const {
    structuredContent: data,
    content: [summary, ...frames],
  } = result;
  assert.equal(summary.type, "text");
  assert.ok(!JSON.stringify([data, summary]).includes(h.dir));
  assert.equal(Object.hasOwn(data, "recipe"), false);
  assert.deepEqual(pin(data), pin(args));
  assert.equal(data.variant, args.variant);
  assert.equal(data.before, args.before);
  assert.match(data.stack.app, /^[0-9a-f]{40}$/);
  assert.match(data.stack.kit, /^[0-9a-f]{40}$/);
  assert.equal(frames.length, data.order.length);
  assert.ok(frames.length > 0);
  for (const frame of frames) {
    assert.equal(frame.type, "image");
    assert.equal(frame.mimeType, "image/jpeg");
    const bytes = Buffer.from(frame.data, "base64");
    assert.equal(bytes.readUInt16BE(0), 0xffd8);
    assert.equal(bytes.readUInt16BE(bytes.length - 2), 0xffd9);
  }
  return { ...data, frames };
}

test(
  "pinned revisions render real comparison and Clay frames without moving the head",
  {
    skip: process.env.WNE_RENDER_TEST !== "1",
  },
  async (t) => {
    const s = stage(t);
    const { first, second, last } = await revisions(s.h);
    const extended = withMemory(t, s);
    const clay = await render(s.h, {
      ...first,
      names: ["reverse"],
      study: "clay",
    });
    assert.deepEqual(clay.order, [
      "after:spawn",
      "clay:spawn",
      "after:reverse",
      "clay:reverse",
    ]);
    assert.ok(clay.frames[0].data !== clay.frames[1].data);
    assert.equal(clay.authoring.stockPlacements, example.objects.length);
    assert.equal(clay.authoring.plainBump, 0);
    const night = await render(extended, {
      ...second,
      names: [],
      variant: "night",
      study: "lighting",
    });
    assert.deepEqual(night.order, [
      "after:spawn",
      "trial1:spawn",
      "trial2:spawn",
    ]);
    assert.equal(night.capture.trials.length, 2);
    assert.ok(night.capture.fireworks);
    assert.ok(
      night.capture.trials.every((trial) => trial.lighting.preset === "night"),
    );
    assert.ok(night.frames[0].data !== night.frames[1].data);
    const pair = { ...last, before: second.digest, names: ["reverse"] };
    const local = await render(s.h, { ...pair, study: "local" });
    assert.deepEqual(local.order, [
      "before:spawn",
      "global:spawn",
      "after:spawn",
      "before:reverse",
      "global:reverse",
      "after:reverse",
    ]);
    assert.ok(local.capture.changed.includes("materials"));
    assert.equal(local.authoring.plainBump, 1);
    assert.deepEqual(local.authoring.plainBumpMaterials, ["clay"]);
    assert.match(local.authoring.findings.join(" "), /plain.*bump map/i);
    // The floor kept its nonzero bump value but lost its base maps.
    // Check the renderer's sampled result independently of the recipe warning.
    const { probes, geometry, appearance, localDifferences } = local.capture;
    const { surfaces, motion } = probes.after.views[0];
    assert.ok(surfaces.opaqueSamples > 0);
    assert.ok(surfaces.mappedPct < probes.before.views[0].surfaces.mappedPct);
    assert.ok(
      appearance.after.colorBumpRoughness <
        appearance.before.colorBumpRoughness,
    );
    assert.equal(appearance.after.authoredPoints, example.lights.length);
    assert.ok(surfaces.pointReach.samples > 0);
    assert.ok(Number.isFinite(surfaces.pointReach.activePct));
    assert.ok(Number.isFinite(motion.reversalPct));
    assert.ok(localDifferences[0].changedPct > 0);
    assert.equal(geometry.after.placedTriangles, 672);
    assert.deepEqual(geometry.after, geometry.before);
    const isolated = await render(extended, { ...pair, study: "isolate" });
    assert.deepEqual(isolated.order, [
      "earlierLight:spawn",
      "after:spawn",
      "earlierLight:reverse",
      "after:reverse",
    ]);
    assert.deepEqual(isolated.capture.changed, ["lighting.preset"]);
    assert.equal(s.h.draft(last.id).head, last.digest);
    await assert.rejects(extended.call("memory_recall", {}), /stage_locked/);
  },
);
