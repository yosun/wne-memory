// Operator-only X01 inspection. Never import, approve or dispatch a capability here.
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import assert from "node:assert/strict";
import { currentAtlas } from "../external.js";
import { hash } from "../memory.js";
const read = (path) => readFileSync(new URL(path, import.meta.url));
const json = (path) => JSON.parse(read(path));
const source = ["Detail", "Arcade", "Plaza"],
  target = ["Contact", "Oblique", "Entrance"];
export function inspectX01(packet, atlas, recipe, revision) {
  const { proposal, recipient, reviewDigest, design } = packet;
  assert.equal(packet.status, "pending-source-approval");
  assert.equal(packet.autoRun, false);
  assert.equal(packet.publish, false);
  assert.equal(hash(proposal), reviewDigest);
  assert(currentAtlas(proposal.pin, atlas));
  assert.equal(packet.snapshot.delivery, atlas.delivery);
  assert.equal(recipient.original, "5C/v3");
  assert.equal(hash(recipe), recipient.digest);
  assert.equal(recipient.digest, revision.recipe);
  assert.equal(recipient.title, recipe.title);
  assert.notEqual(proposal.producer.model, recipient.model.split("/").at(-1));
  assert.deepEqual(
    proposal.evidence.map((e) => e.view).sort(),
    [...source].sort(),
  );
  // X01's unrotated facade boxes face the street at x=0 on both sides.
  const sections = recipient.candidateWindowIndices.map((i) => {
    const pane = recipe.objects[i],
      bar = recipe.objects[i + 5];
    assert(
      pane.length === 8 &&
        pane[0] === "box" &&
        ["glassDark", "glassLit"].includes(pane[1]),
    );
    assert(
      bar.length === 8 &&
        bar[0] === "box" &&
        bar[1] === "iron" &&
        bar[3] === pane[3] &&
        bar[4] === pane[4],
    );
    const front = (o) => -Math.sign(pane[2]) * o[2] + o[5] / 2;
    const wall = recipe.objects.find(
      (o) =>
        o.length === 8 &&
        o[0] === "box" &&
        o[5] > 1 &&
        Math.abs(front(o) - (front(pane) - pane[5])) < 1e-6 &&
        Math.abs(o[3] - pane[3]) + pane[6] / 2 <= o[6] / 2 &&
        Math.abs(o[4] - pane[4]) + pane[7] / 2 <= o[7] / 2,
    );
    assert(wall);
    return {
      index: i,
      wall: recipe.objects.indexOf(wall),
      divider: i + 5,
      projection: Math.round(1000 * (front(pane) - front(wall))),
      offset: Math.round(1000 * (front(bar) - front(pane))),
    };
  });
  assert(
    sections.length &&
      sections.every(
        (s) =>
          s.offset === sections[0].offset &&
          s.projection === sections[0].projection,
      ),
  );
  return {
    proposal,
    reviewDigest,
    design,
    sections,
    recipient: {
      title: recipient.title,
      model: recipient.model,
      digest: recipient.digest,
    },
    target,
    source,
  };
}
export function crossReview(view, revision) {
  const record = inspectX01(
    json("../.local/inheritance/candidate.json"),
    json("../.local/atlas.json"),
    json("../.local/craft/5C/v3.recipe"),
    revision,
  );
  if (!view || view.startsWith("run/")) {
    let trial;
    try {
      trial = json("../.local/x01/results.json");
    } catch (e) {
      if (e.code !== "ENOENT" || view) throw e;
      return record;
    }
    assert.equal(trial.reviewDigest, record.reviewDigest);
    assert.equal(trial.target, record.recipient.digest);
    assert.equal(hash(json("../.local/x01/baseline.json")), trial.checkpoint);
    for (const a of ["P", "Q"])
      assert.equal(
        hash(json("../.local/x01/" + a + "/candidate.json")),
        trial.arms[a].digest,
      );
    if (!view) return { ...record, trial };
    const path = view.slice(4);
    assert(
      /^(base|[PQ]\/player)\/(Entrance|Destination|Contact|Oblique|Contact-clay|Oblique-clay|step-1|step1)\.jpg$/.test(
        path,
      ),
    );
    const bytes = read("../.local/x01/" + path);
    assert.equal(
      createHash("sha256").update(bytes).digest("hex"),
      trial.images[path],
    );
    return bytes;
  }
  assert(source.includes(view) || target.includes(view));
  const donor = source.includes(view);
  const bytes = read(
    donor
      ? `../../aaa-realism-2026-12-19/frames/ferry-${view.toLowerCase()}.jpg`
      : `../.local/craft/5C/v3.${view}.jpg`,
  );
  const pin = donor
    ? record.proposal.evidence.find((e) => e.view === view)
    : revision.frames[view];
  assert.equal(createHash("sha256").update(bytes).digest("hex"), pin.sha256);
  return bytes;
}
