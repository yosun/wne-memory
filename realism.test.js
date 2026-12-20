import test from "node:test";
import assert from "node:assert/strict";
import { featureUsage, checkEnvelope } from "./realism.mjs";
import { validate } from "./.local/validate.mjs";
import { buildForms } from "./.local/engine/node.js";
import example from "./.local/public/example.json" with { type: "json" };
test("realism v2: WNE accepts layered physical materials, focused fixtures and indexed geometry", async () => {
  const fixture = {
    position: [1, 4, 2],
    target: [0, 0, 0],
    color: "#ffeed0",
    intensity: 10,
  };
  const r = structuredClone(example);
  Object.assign(r.surfaces.stone, {
    physical: { clearcoat: 0.5, clearcoatRoughness: 0.25 },
    layer: {
      mask: "veins",
      scale: 1,
      color: "#ffefe0",
      roughness: 0.5,
      metalness: 0.2,
      relief: 0.1,
      coverage: 0.4,
      softness: 0.2,
    },
  });
  r.fixtures = [
    { ...fixture, type: "area", width: 2, height: 1 },
    { ...fixture, type: "spot", distance: 10, angle: 45, penumbra: 0.6 },
  ];
  r.programs = {
    face: "vertex(0,0,0);vertex(1,0,0);vertex(0,1,0);tri(0,1,2);",
  };
  r.objects.push(["face", "stone", 0, 2, 0, 1, 1, 1]);
  r.lighting = { preset: "golden", shadow: 85, rays: 10 };
  const body = Object.fromEntries(
    "title description materials surfaces objects lights lighting spawn floors walls views mini fixtures programs"
      .split(" ")
      .map((k) => [k, r[k]]),
  );
  checkEnvelope(body, 2);
  assert.throws(() => checkEnvelope(body, 1));
  assert.throws(() => checkEnvelope({ ...body, sources: {} }, 2));
  await validate(r);
  assert.ok(
    (await buildForms(r.sources[r.entry], r)).some((p) => p.name === "face"),
  );
  assert.deepEqual(featureUsage(r), {
    physical: 1,
    layers: 1,
    water: 0,
    area: 1,
    spot: 1,
    meshes: 1,
    atmosphere: ["shadow", "rays"],
  });
  r.surfaces.stone.kind = "water";
  await assert.rejects(validate(r));
});
