import { withReviewPlayer } from "../.local/native/platform/tools/review-player.mjs";
import { fireworksFor } from "../.local/native/platform/src/behaviors.js";

// The caller has already validated the pinned recipes and resolved their variants.
export async function playerFrames({ before, after, names, study, variant }) {
  const clay = study === "clay";
  if (clay && before) throw Error("Choose a single revision for Clay.");
  const result = await withReviewPlayer("src/refinement-frames.js", (page) =>
    page.evaluate(
      async ({ before, after, names, study, clay }) => {
        const { captureRefinement } = await import("/render.js");
        const review = await captureRefinement(before, after, names, { study });
        return clay ? { capture: review.capture } : review;
      },
      { before, after, names, study: clay ? undefined : study, clay },
    ),
  );
  const { capture } = result;
  if (variant !== undefined) capture.variant = variant;
  // The canonical studies measure the scene without runtime decorations.
  if ((before && fireworksFor(before, variant)) || fireworksFor(after, variant))
    capture.fireworks = "Excluded from refinement frames and probes.";
  if (!clay) return result;

  // Reuse the exact opening, Home crop, lens, poses and clock from the study.
  // Draw both halves of each pair in the same player and WebGL context.
  const { views, time, software } = capture;
  const pair = await withReviewPlayer("src/player.js", (page) =>
    page.evaluate(renderClay, { after, variant, views, time, software }),
  );
  capture.study = "clay";
  if (capture.fireworks)
    capture.fireworks = pair.fireworks
      ? "Shown in finished frames only. Clay and probes exclude fireworks."
      : "Fireworks unavailable on this device.";
  return { frames: pair.frames, order: pair.order, capture };
}

async function renderClay({ after, variant, views, time, software }) {
  document.body.append(document.createElement("dialog"));
  const { preparePlay } = await import("/render.js");
  const { world } = await preparePlay(
    after,
    new AbortController().signal,
    undefined,
    {
      variant,
    },
  );
  try {
    if (software !== world.software)
      throw Error("Renderer changed during the Clay study. Retry the capture.");
    const { r, c } = world;
    const gl = r.getContext();
    const frames = [],
      order = [];
    for (const { name, pose, width, height, aspect, fov } of views) {
      const [x, y, z, yaw, pitch] = pose;
      r.setDrawingBufferSize(width, height, 1);
      world.film?.setFullResolution?.(width, height);
      c.position.set(x, y, z);
      c.rotation.set(pitch, yaw, 0, "YXZ");
      c.aspect = aspect;
      c.fov = fov;
      c.updateProjectionMatrix();
      for (const clay of [false, true]) {
        world.fireworks?.update(Math.max(0, time - 3.93), !clay);
        world.draw(time, false, clay);
        if (
          gl.isContextLost() ||
          gl.getError() !== gl.NO_ERROR ||
          r.info.programs.some((p) => p.diagnostics?.runnable === false)
        )
          throw Error("Invalid WebGL frame during Clay comparison.");
        const url = r.domElement.toDataURL("image/jpeg", 0.92);
        if (!url.startsWith("data:image/jpeg;base64,"))
          throw Error("Frame capture unavailable.");
        frames.push({
          type: "image",
          mimeType: "image/jpeg",
          data: url.split(",")[1],
        });
        order.push((clay ? "clay:" : "after:") + name);
      }
    }
    return { frames, order, fireworks: !!world.fireworks };
  } finally {
    world.dispose();
  }
}
