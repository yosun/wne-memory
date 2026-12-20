import { readFileSync } from "node:fs";
// Trusted operator boundary. No renderer, fetch, subprocess, model, or recipe execution.
import { createHash } from "node:crypto";
import { canonical } from "./.local/src/publication-files.js";
const sha = (b) => createHash("sha256").update(b).digest("hex");
const digest = (x) => sha(canonical(x));
const requireThat = (ok, why) => {
  if (!ok) throw Error(why);
};
function text(s, max = 500) {
  requireThat(
    typeof s === "string" &&
      s.trim() &&
      s.length <= max &&
      !/[\x00-\x1f]/.test(s),
    "invalid field",
  );
  return s;
}
function sum(s) {
  requireThat(/^[0-9a-f]{64}$/.test(s), "invalid digest");
  return s;
}
// The recipe's own assertion is not a grant. The host separately supplies a
// trusted review receipt after checking the frames and authority for this pin.
export function stageExternal(
  {
    recipe,
    origin,
    revision,
    expectedDigest,
    contributor,
    frames,
    anchors,
    technique,
  },
  atlas,
) {
  requireThat(["atlas", "external"].includes(origin), "unsupported source");
  const pin = {
    origin,
    coord: text(recipe.coord),
    revision: text(revision, 128),
    digest: sum(expectedDigest),
    rights: text(recipe.rights),
    credit: text(recipe.credit),
  };
  requireThat(digest(recipe) === pin.digest, "recipe mismatch");
  if (origin === "atlas")
    requireThat(currentAtlas(pin, atlas), "not in snapshot");
  const by = recipe.citation?.ai?.[contributor];
  requireThat(Number.isSafeInteger(contributor) && by, "missing contribution");
  const producer = {
    agent: text(by.name),
    model: text(by.model),
    role: text(by.role),
    index: contributor,
    attribution: "source citation; not inference telemetry",
  };
  const authors = (recipe.citation.authors ?? []).map((s) => text(s));
  requireThat(
    Array.isArray(anchors) && anchors.length > 0 && anchors.length <= 16,
    "missing anchors",
  );
  const bindings = anchors.map(({ index, shape }) => {
    const obj = recipe.objects[index];
    requireThat(
      Number.isSafeInteger(index) && obj && obj[0] === shape,
      "placement mismatch",
    );
    const program = recipe.programs?.[shape];
    return {
      index,
      shape: text(shape),
      objectDigest: digest(obj),
      programDigest: typeof program === "string" ? sha(program) : null,
      slotsDigest: digest(recipe.slots?.[shape] ?? []),
    };
  });
  requireThat(
    Array.isArray(frames) && frames.length >= 2 && frames.length <= 8,
    "two views required",
  );
  const evidence = frames.map(
    ({ view, pose, revision: rev, bytes, observation }) => {
      requireThat(
        rev === revision &&
          Object.hasOwn(recipe.views, view) &&
          Array.isArray(pose) &&
          pose.length === 5 &&
          pose.every(Number.isFinite) &&
          digest(pose) === digest(recipe.views[view]),
        "view mismatch",
      );
      requireThat(
        Buffer.isBuffer(bytes) && bytes.length > 32 && bytes.length <= 20e6,
        "missing frame",
      );
      return {
        view: text(view),
        pose: [...pose],
        sha256: sha(bytes),
        observation: text(observation),
      };
    },
  );
  for (const k of ["pose", "sha256"])
    requireThat(
      new Set(evidence.map((e) => digest(e[k]))).size === frames.length,
      "duplicate evidence",
    );
  const proposal = {
    schemaVersion: 1,
    pin,
    authors,
    producer,
    bindings,
    evidence,
    technique: {
      name: text(technique.name, 100),
      procedure: text(technique.procedure, 1000),
      conditions: text(technique.conditions),
      exclusions: text(technique.exclusions),
    },
  };
  return {
    proposal,
    reviewDigest: digest(proposal),
    status: "pending-source-approval",
  };
}
export function currentAtlas(pin, atlas) {
  return atlas.worlds.some(
    (w) =>
      w.coord === pin.coord &&
      w.rev === pin.revision &&
      w.digest === pin.digest &&
      w.credit === pin.credit &&
      w.rights === pin.rights,
  );
}
export function approvedExternal(bundle, atlas, authorize) {
  const { proposal, reviewDigest } = stageExternal(bundle, atlas);
  requireThat(typeof authorize === "function", "operator approval required");
  const receipt = authorize(reviewDigest);
  requireThat(
    receipt?.digest === reviewDigest &&
      receipt.approved === true &&
      receipt.sourceReviewed === true &&
      receipt.rightsChecked === true &&
      receipt.scope === "private-technique-only",
    "review not cleared",
  );
  return {
    proposal,
    reviewDigest,
    receipt: {
      reviewer: text(receipt.reviewer),
      basis: text(receipt.basis),
      scope: receipt.scope,
    },
  };
}

// The receipt is provisioned out of band by the operator. Re-read it on each
// delivery so removal, replacement or withdrawal immediately fails closed.
export function authorityFromFile(file) {
  return (key) => {
    try {
      const receipts = JSON.parse(readFileSync(file, "utf8"));
      return Object.hasOwn(receipts, key) ? receipts[key] : null;
    } catch {
      return null;
    }
  };
}
