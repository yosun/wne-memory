import { createHash } from "node:crypto";

const valid = (ok) => {
  if (!ok) throw Error("invalid_parameters");
};
const text = (value, max) => {
  valid(
    typeof value === "string" &&
      value.trim() &&
      value.length <= max &&
      !/[\u0000-\u001f]/.test(value),
  );
  return value;
};
const pin = (value) =>
  valid(typeof value === "string" && /^[a-f0-9]{64}$/.test(value));
const sha = (bytes) => createHash("sha256").update(bytes).digest("hex");

// Operator-side only. Use the response from one authorized native Clay study.
// The operator is responsible for the observation. Image hashes establish
// provenance, not truth. Never take a verdict or image paths from a model.
export function clayEvidence(render, view, review) {
  const { digest, stack, capture, order, frames } = render;
  valid(
    capture?.study === "clay" &&
      !render.before &&
      frames.length === order.length,
  );
  const index = capture.views.findIndex((v) => v.name === view);
  valid(
    index >= 0 &&
      order[2 * index] === "after:" + view &&
      order[2 * index + 1] === "clay:" + view,
  );
  const frameHash = (i) => {
    const f = frames[i];
    valid(
      f?.type === "image" &&
        f.mimeType === "image/jpeg" &&
        typeof f.data === "string",
    );
    const bytes = Buffer.from(f.data, "base64");
    valid(
      bytes.length > 32 &&
        bytes.toString("base64") === f.data &&
        bytes.readUInt16BE() === 0xffd8 &&
        bytes.readUInt16BE(bytes.length - 2) === 0xffd9,
    );
    return sha(bytes);
  };
  const measurement = {
    digest,
    diagnostic: {
      kind: "clay.v1",
      view: capture.views[index],
      time: capture.time,
      variant: render.variant ?? null,
      stack,
      software: capture.software,
      finished: frameHash(2 * index),
      clay: frameHash(2 * index + 1),
      review,
    },
  };
  diagnosticSummary(measurement, review);
  return measurement;
}

// Whitelist the portable fields. Raw evidence, reviewer metadata and filesystem
// locations stay with the source session. An unknown result is never a pass.
export function diagnosticSummary({ digest, diagnostic: d }, technique) {
  pin(digest);
  valid(d?.kind === "clay.v1" && d.review && d.view);
  const { view, review, stack } = d;
  valid(
    [stack?.app, stack?.kit].every(
      (v) => typeof v === "string" && /^[a-f0-9]{40}$/.test(v),
    ),
  );
  valid(
    Number.isFinite(d.time) &&
      typeof d.software === "boolean" &&
      Array.isArray(view.pose) &&
      view.pose.length === 5 &&
      view.pose.every(Number.isFinite),
  );
  valid(
    [view.width, view.height].every((n) => Number.isSafeInteger(n) && n > 0) &&
      Number.isFinite(view.fov) &&
      view.fov > 0 &&
      view.fov < 180,
  );
  pin(d.finished);
  pin(d.clay);
  for (const field of ["name", "procedure", "conditions"]) {
    text(review[field], field === "name" ? 120 : 700);
    if (review[field] !== technique[field]) throw Error("pin_mismatch");
  }
  const { predicted, observed } = review;
  valid(
    typeof predicted === "boolean" &&
      (typeof observed === "boolean" || observed === null),
  );
  valid(
    !Object.hasOwn(review, "outcome") && !Object.hasOwn(review, "verification"),
  );
  return {
    kind: d.kind,
    digest,
    view: text(view.name, 64),
    variant: d.variant === null ? null : text(d.variant, 64),
    question: text(review.question, 360),
    predicted,
    observed,
    outcome:
      observed === null
        ? "inconclusive"
        : predicted === observed
          ? "supported"
          : "refuted",
    finding: text(review.finding, 480),
    correction: text(review.correction, 480),
    limits: text(review.limits, 360),
    frames: { finished: d.finished, clay: d.clay },
  };
}
